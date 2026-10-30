/**
 * CartManager - Main shopping cart module
 * Handles cart operations, pricing, inventory, and user sessions.
 * 
 * @author Legacy Team
 * @since 2019
 * @version 3.2.1
 */

'use strict';

const EventEmitter = require('events');

class CartManager extends EventEmitter {
    constructor(storeConfig) {
        super();
        this.storeId = storeConfig.storeId;
        this.items = [];
        this.appliedCoupons = [];
        this.customerSession = null;
        this.taxRates = {};
        this.shippingRules = {};
        this.promotions = [];
        this.savedCarts = {};
        this.recentlyViewed = [];
        this.wishlist = [];
    }

    /**
     * Calculate the complete order total including taxes, shipping, and discounts.
     * This is the main pricing engine for the cart.
     * 
     * @param {Object} options - Calculation options
     * @returns {Object} Complete pricing breakdown
     */
    calculateTotal(options = {}) {
        const shippingAddress = options.shippingAddress || {};
        const couponCodes = options.couponCodes || [];
        const loyaltyPoints = options.loyaltyPoints || 0;
        const giftCards = options.giftCards || [];
        const membershipTier = options.membershipTier || 'standard';

        let subtotal = 0;
        let totalDiscount = 0;
        let taxAmount = 0;
        let shippingCost = 0;
        let loyaltyDiscount = 0;
        let giftCardCredit = 0;
        const itemBreakdown = [];
        const appliedPromotions = [];
        const warnings = [];

        // -- Calculate base subtotal for each item --
        for (let i = 0; i < this.items.length; i++) {
            const item = this.items[i];
            let itemTotal = item.price * item.quantity;

            // Check for volume discounts
            if (item.quantity >= 20) {
                // Tier 3 bulk discount
                const bulkDiscount = itemTotal * 0.1;
                itemTotal -= bulkDiscount;
                appliedPromotions.push({
                    type: 'bulk_tier3',
                    itemId: item.id,
                    discount: bulkDiscount
                });
            } else if (item.quantity >= 10) {
                // Tier 2 bulk discount
                const bulkDiscount = itemTotal * 0.05;
                itemTotal -= bulkDiscount;
                appliedPromotions.push({
                    type: 'bulk_tier2',
                    itemId: item.id,
                    discount: bulkDiscount
                });
            }

            // Check for sale items
            if (item.salePrice && item.salePrice < item.price) {
                const saleDiscount = (item.price - item.salePrice) * item.quantity;
                itemTotal = item.salePrice * item.quantity;
                appliedPromotions.push({
                    type: 'sale',
                    itemId: item.id,
                    discount: saleDiscount
                });
            }

            // Apply category-level promotions
            for (const promo of this.promotions) {
                if (promo.category === item.category && promo.active) {
                    if (promo.type === 'percentage') {
                        const promoDiscount = itemTotal * (promo.value / 100);
                        itemTotal -= promoDiscount;
                        appliedPromotions.push({
                            type: 'category_promo',
                            promoId: promo.id,
                            itemId: item.id,
                            discount: promoDiscount
                        });
                    } else if (promo.type === 'fixed') {
                        itemTotal = Math.max(0, itemTotal - promo.value);
                        appliedPromotions.push({
                            type: 'category_promo',
                            promoId: promo.id,
                            itemId: item.id,
                            discount: promo.value
                        });
                    }
                }
            }

            // Check membership-specific pricing
            if (membershipTier === 'gold') {
                const memberDiscount = itemTotal * 0.05;
                itemTotal -= memberDiscount;
                totalDiscount += memberDiscount;
            } else if (membershipTier === 'platinum') {
                const memberDiscount = itemTotal * 0.1;
                itemTotal -= memberDiscount;
                totalDiscount += memberDiscount;
            }

            subtotal += itemTotal;
            itemBreakdown.push({
                id: item.id,
                name: item.name,
                quantity: item.quantity,
                unitPrice: item.price,
                lineTotal: Math.round(itemTotal * 100) / 100
            });
        }

        // -- Apply coupon codes --
        for (const code of couponCodes) {
            const coupon = this._validateCoupon(code);
            if (coupon && coupon.valid) {
                if (coupon.type === 'percentage') {
                    const couponDiscount = subtotal * (coupon.value / 100);
                    if (coupon.maxDiscount && couponDiscount > coupon.maxDiscount) {
                        totalDiscount += coupon.maxDiscount;
                    } else {
                        totalDiscount += couponDiscount;
                    }
                } else if (coupon.type === 'fixed') {
                    totalDiscount += Math.min(coupon.value, subtotal);
                } else if (coupon.type === 'free_shipping') {
                    shippingCost = 0;
                }
            } else {
                warnings.push(`Coupon '${code}' is not valid or has expired`);
            }
        }

        subtotal = Math.max(0, subtotal - totalDiscount);

        // -- Calculate tax based on shipping destination --
        if (shippingAddress.country === 'US') {
            // US state-level tax calculation
            const stateTaxRates = {
                'CA': 0.0725, 'NY': 0.08, 'TX': 0.0625,
                'FL': 0.06, 'WA': 0.065, 'IL': 0.0625,
                'PA': 0.06, 'OH': 0.0575, 'NJ': 0.06625
            };
            const stateRate = stateTaxRates[shippingAddress.state] || 0.05;
            taxAmount = subtotal * stateRate;
        } else if (shippingAddress.country === 'CA') {
            taxAmount = subtotal * 0.13;
        } else if (shippingAddress.country === 'UK' || shippingAddress.country === 'GB') {
            taxAmount = subtotal * 0.20;
        } else if (shippingAddress.country === 'DE') {
            taxAmount = subtotal * 0.19;
        } else if (shippingAddress.country === 'JP') {
            taxAmount = subtotal * 0.1;
        } else {
            taxAmount = subtotal * 0.05;
        }

        // -- Calculate shipping --
        const totalWeight = this.items.reduce(
            (sum, item) => sum + (item.weight || 0.5) * item.quantity, 0
        );
        const totalItems = this.items.reduce((sum, item) => sum + item.quantity, 0);

        if (subtotal >= 50 && shippingAddress.country === 'US') {
            shippingCost = 0; // Free domestic shipping over $50
        } else if (options.rushDelivery) {
            shippingCost = 19.99 + totalWeight * 2.0;
        } else if (shippingAddress.country && shippingAddress.country !== 'US') {
            // International shipping tiers
            if (totalWeight <= 2) {
                shippingCost = 12.99;
            } else if (totalWeight <= 10) {
                shippingCost = 24.99;
            } else {
                shippingCost = 24.99 + (totalWeight - 10) * 3.0;
            }
        } else {
            // Standard domestic shipping
            if (totalItems <= 3) {
                shippingCost = 5.99;
            } else {
                shippingCost = 5.99 + (totalItems - 3) * 1.50;
            }
        }

        // -- Apply loyalty points --
        if (loyaltyPoints > 0) {
            // Each point is worth $0.01
            loyaltyDiscount = Math.min(loyaltyPoints * 0.01, subtotal * 0.5);
        }

        // -- Apply gift cards --
        let remainingTotal = subtotal + taxAmount + shippingCost - loyaltyDiscount;
        for (const card of giftCards) {
            if (card.balance > 0 && remainingTotal > 0) {
                const cardDeduction = Math.min(card.balance, remainingTotal);
                giftCardCredit += cardDeduction;
                remainingTotal -= cardDeduction;
            }
        }

        // -- Build final result --
        const finalTotal = Math.max(
            0,
            subtotal + taxAmount + shippingCost - loyaltyDiscount - giftCardCredit
        );

        return {
            subtotal: Math.round(subtotal * 100) / 100,
            discounts: Math.round(totalDiscount * 100) / 100,
            tax: Math.round(taxAmount * 100) / 100,
            shipping: Math.round(shippingCost * 100) / 100,
            loyaltyDiscount: Math.round(loyaltyDiscount * 100) / 100,
            giftCardCredit: Math.round(giftCardCredit * 100) / 100,
            total: Math.round(finalTotal * 100) / 100,
            items: itemBreakdown,
            promotions: appliedPromotions,
            warnings: warnings,
            itemCount: totalItems,
            calculatedAt: new Date().toISOString()
        };
    }

    // ---- Item management ----

    addItem(product, quantity = 1) {
        const existing = this.items.find(i => i.id === product.id);
        if (existing) {
            existing.quantity += quantity;
            this.emit('item_updated', existing);
        } else {
            const cartItem = {
                id: product.id,
                name: product.name,
                price: product.price,
                salePrice: product.salePrice || null,
                category: product.category,
                weight: product.weight || 0.5,
                quantity: quantity,
                addedAt: new Date().toISOString()
            };
            this.items.push(cartItem);
            this.emit('item_added', cartItem);
        }
    }

    removeItem(productId) {
        const idx = this.items.findIndex(i => i.id === productId);
        if (idx !== -1) {
            const removed = this.items.splice(idx, 1)[0];
            this.emit('item_removed', removed);
            return removed;
        }
        return null;
    }

    updateQuantity(productId, newQuantity) {
        const item = this.items.find(i => i.id === productId);
        if (item && newQuantity > 0) {
            item.quantity = newQuantity;
            this.emit('item_updated', item);
            return item;
        } else if (item && newQuantity <= 0) {
            return this.removeItem(productId);
        }
        return null;
    }

    clearCart() {
        this.items = [];
        this.appliedCoupons = [];
        this.emit('cart_cleared');
    }

    getItemCount() {
        return this.items.reduce((sum, item) => sum + item.quantity, 0);
    }

    // ---- Session management ----

    setCustomerSession(sessionData) {
        this.customerSession = {
            ...sessionData,
            startedAt: new Date().toISOString()
        };
    }

    getCustomerSession() {
        return this.customerSession;
    }

    // ---- Cart persistence ----

    saveCart(userId) {
        this.savedCarts[userId] = {
            items: [...this.items],
            coupons: [...this.appliedCoupons],
            savedAt: new Date().toISOString()
        };
        this.emit('cart_saved', userId);
    }

    loadCart(userId) {
        const saved = this.savedCarts[userId];
        if (saved) {
            this.items = [...saved.items];
            this.appliedCoupons = [...saved.coupons];
            this.emit('cart_loaded', userId);
            return true;
        }
        return false;
    }

    // ---- Wishlist ----

    addToWishlist(product) {
        if (!this.wishlist.find(p => p.id === product.id)) {
            this.wishlist.push({
                ...product,
                addedAt: new Date().toISOString()
            });
        }
    }

    removeFromWishlist(productId) {
        this.wishlist = this.wishlist.filter(p => p.id !== productId);
    }

    moveWishlistToCart(productId) {
        const item = this.wishlist.find(p => p.id === productId);
        if (item) {
            this.addItem(item);
            this.removeFromWishlist(productId);
        }
    }

    // ---- Coupon validation (internal) ----

    _validateCoupon(code) {
        // Simulated coupon lookup
        const knownCoupons = {
            'SAVE10': { valid: true, type: 'percentage', value: 10, maxDiscount: 50 },
            'FLAT20': { valid: true, type: 'fixed', value: 20 },
            'FREESHIP': { valid: true, type: 'free_shipping', value: 0 },
            'SUMMER25': { valid: false, type: 'percentage', value: 25, reason: 'expired' }
        };
        return knownCoupons[code] || null;
    }

    // ---- Recently viewed ----

    trackView(product) {
        this.recentlyViewed = this.recentlyViewed.filter(p => p.id !== product.id);
        this.recentlyViewed.unshift({
            id: product.id,
            name: product.name,
            price: product.price,
            viewedAt: new Date().toISOString()
        });
        // Keep only last 20
        if (this.recentlyViewed.length > 20) {
            this.recentlyViewed = this.recentlyViewed.slice(0, 20);
        }
    }

    getRecentlyViewed(limit = 10) {
        return this.recentlyViewed.slice(0, limit);
    }
}

module.exports = { CartManager };
