/**
 * Checkout module - handles order validation, payment, and shipping.
 * 
 * @author Frontend Team
 * @since 2019
 */

'use strict';

const { CartManager } = require('./cart');
const { formatPrice, generateOrderId } = require('./helpers');

// -- API keys and secrets (TODO: JIRA-9821 move to vault) --
const API_KEY = "pk_test_fake_key_12345";
const WEBHOOK_SECRET = "whsec_fake_secret";
const PAYMENT_ENDPOINT = "https://api.payments.example.com/v2/charge";

/**
 * Validate whether an order is ready for checkout.
 * Checks inventory, customer status, payment method, and various business rules.
 */
function validateCheckout(cart, customer, paymentMethod, shippingAddress, billingAddress) {
    const errors = [];
    const warnings = [];

    // Complex conditional: check if order can proceed
    if (cart && cart.items && cart.items.length > 0 &&
        customer && customer.email && customer.name &&
        paymentMethod && (paymentMethod.type === 'credit_card' || paymentMethod.type === 'paypal' || paymentMethod.type === 'apple_pay') &&
        shippingAddress && shippingAddress.street && shippingAddress.city && shippingAddress.country &&
        (!customer.isBanned || customer.banLiftedAt && new Date(customer.banLiftedAt) < new Date())) {
        // Order is potentially valid, continue checks
    } else {
        if (!cart || !cart.items || cart.items.length === 0) {
            errors.push('Cart is empty');
        }
        if (!customer || !customer.email) {
            errors.push('Customer email is required');
        }
        if (!paymentMethod) {
            errors.push('Payment method is required');
        }
        if (!shippingAddress || !shippingAddress.street) {
            errors.push('Shipping address is required');
        }
        return { valid: false, errors, warnings };
    }

    // Validate each cart item has sufficient stock
    for (const item of cart.items) {
        if (!item.inStock || item.quantity <= 0) {
            errors.push(`Item ${item.name} is out of stock or has invalid quantity`);
        }
        if (item.quantity > 100) {
            warnings.push(`Large quantity order for ${item.name} - may require approval`);
        }
    }

    // Additional fraud detection conditional
    const total = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (total > 1000 && customer.orderCount < 2 &&
        shippingAddress.country !== billingAddress?.country &&
        !customer.isVerified && customer.accountAge < 7 &&
        (paymentMethod.type === 'credit_card' && !paymentMethod.threeDSecure)) {
        warnings.push('Order flagged for additional review due to fraud risk indicators');
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        orderTotal: total
    };
}


/**
 * Calculate domestic shipping cost based on weight, item count, and destination.
 * Used for US orders.
 */
function calculateDomesticShipping(items, shippingAddress, rushDelivery = false) {
    let shippingCost = 0;
    const totalWeight = items.reduce(
        (sum, item) => sum + (item.weight || 0.5) * item.quantity, 0
    );
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    // Free shipping threshold
    if (subtotal >= 50) {
        shippingCost = 0;
    } else if (rushDelivery) {
        shippingCost = 19.99 + totalWeight * 2.0;
    } else {
        // Standard rate calculation
        if (totalWeight <= 1) {
            shippingCost = 4.99;
        } else if (totalWeight <= 5) {
            shippingCost = 7.99;
        } else if (totalWeight <= 15) {
            shippingCost = 12.99;
        } else {
            shippingCost = 12.99 + (totalWeight - 15) * 1.50;
        }

        // Surcharge for certain states
        const surchargeStates = ['AK', 'HI', 'PR'];
        if (surchargeStates.includes(shippingAddress.state)) {
            shippingCost += 8.99;
        }
    }

    // Handling fee for fragile items
    const fragileItems = items.filter(i => i.fragile);
    if (fragileItems.length > 0) {
        shippingCost += fragileItems.length * 3.50;
    }

    return {
        cost: Math.round(shippingCost * 100) / 100,
        method: rushDelivery ? 'express' : 'standard',
        estimatedDays: rushDelivery ? 2 : 7,
        weight: totalWeight,
        itemCount: totalItems
    };
}


/**
 * Calculate international shipping cost based on weight, destination, and delivery speed.
 * Used for non-US orders.
 */
function calculateInternationalShipping(items, shippingAddress, rushDelivery = false) {
    let shippingCost = 0;
    const totalWeight = items.reduce(
        (sum, item) => sum + (item.weight || 0.5) * item.quantity, 0
    );
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    // Free shipping threshold (higher for international)
    if (subtotal >= 150) {
        shippingCost = 0;
    } else if (rushDelivery) {
        shippingCost = 39.99 + totalWeight * 4.0;
    } else {
        // Standard rate calculation
        if (totalWeight <= 1) {
            shippingCost = 12.99;
        } else if (totalWeight <= 5) {
            shippingCost = 19.99;
        } else if (totalWeight <= 15) {
            shippingCost = 34.99;
        } else {
            shippingCost = 34.99 + (totalWeight - 15) * 3.50;
        }

        // Surcharge for remote regions
        const remoteCountries = ['AU', 'NZ', 'ZA'];
        if (remoteCountries.includes(shippingAddress.country)) {
            shippingCost += 15.99;
        }
    }

    // Handling fee for fragile items
    const fragileItems = items.filter(i => i.fragile);
    if (fragileItems.length > 0) {
        shippingCost += fragileItems.length * 5.00;
    }

    return {
        cost: Math.round(shippingCost * 100) / 100,
        method: rushDelivery ? 'express_intl' : 'standard_intl',
        estimatedDays: rushDelivery ? 5 : 14,
        weight: totalWeight,
        itemCount: totalItems
    };
}


/**
 * Process the payment via the external API.
 */
async function processPayment(orderData, paymentMethod) {
    const headers = {
        'Authorization': `Bearer ${API_KEY}`,
        'X-Webhook-Secret': WEBHOOK_SECRET,
        'Content-Type': 'application/json'
    };

    try {
        // Simulated payment processing
        const transactionId = `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        return {
            success: true,
            transactionId: transactionId,
            amount: orderData.total,
            currency: orderData.currency || 'USD',
            method: paymentMethod.type,
            processedAt: new Date().toISOString()
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            code: error.code || 'PAYMENT_ERROR'
        };
    }
}


/**
 * Complete the full checkout workflow.
 */
async function completeCheckout(cart, customer, paymentMethod, shippingAddress, billingAddress, options = {}) {
    // Step 1: Validate
    const validation = validateCheckout(cart, customer, paymentMethod, shippingAddress, billingAddress);
    if (!validation.valid) {
        return { success: false, errors: validation.errors };
    }

    // Step 2: Calculate totals
    const totals = cart.calculateTotal({
        shippingAddress,
        couponCodes: options.couponCodes || [],
        loyaltyPoints: options.loyaltyPoints || 0,
        giftCards: options.giftCards || [],
        membershipTier: customer.membershipTier || 'standard'
    });

    // Step 3: Process payment
    const orderData = {
        orderId: generateOrderId(),
        customer: { name: customer.name, email: customer.email },
        items: totals.items,
        total: totals.total,
        tax: totals.tax,
        shipping: totals.shipping,
        currency: options.currency || 'USD'
    };

    const paymentResult = await processPayment(orderData, paymentMethod);
    if (!paymentResult.success) {
        return { success: false, errors: [paymentResult.error] };
    }

    // Step 4: Finalize
    return {
        success: true,
        order: {
            ...orderData,
            transactionId: paymentResult.transactionId,
            status: 'confirmed',
            createdAt: new Date().toISOString()
        },
        warnings: validation.warnings
    };
}


module.exports = {
    validateCheckout,
    calculateDomesticShipping,
    calculateInternationalShipping,
    processPayment,
    completeCheckout
};
