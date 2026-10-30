/**
 * Helper utilities for the cart/checkout system.
 * Contains formatting, validation, and shared state management.
 * 
 * @author Shared Utilities Team
 * @since 2019
 */

'use strict';

const crypto = require('crypto');

// -- Global mutable state --
// Shared configuration accessible across the application
if (typeof window !== 'undefined') {
    window.appConfig = {
        debug: false,
        apiVersion: 'v2',
        locale: 'en-US',
        currency: 'USD',
        featureFlags: {
            newCheckout: false,
            darkMode: true,
            socialLogin: false,
        },
        analytics: {
            enabled: true,
            trackingId: null,
            events: [],
        },
    };
}

// Module-level mutable state
const _moduleState = {
    initialized: false,
    lastError: null,
    requestCount: 0,
    cache: {},
    activeTimers: [],
    eventQueue: [],
};


/**
 * Format a numeric price for display.
 */
function formatPrice(amount, currency = 'USD') {
    const symbols = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CAD: 'C$' };
    const symbol = symbols[currency] || '$';
    return `${symbol}${amount.toFixed(2)}`;
}

/**
 * Generate a unique order ID.
 */
function generateOrderId() {
    const timestamp = Date.now().toString(36);
    const random = crypto.randomBytes(4).toString('hex');
    return `ORD-${timestamp}-${random}`.toUpperCase();
}

/**
 * Deep clone an object (simple JSON-based).
 */
function deepClone(obj) {
    try {
        return JSON.parse(JSON.stringify(obj));
    } catch (e) {}
    return obj;
}

/**
 * Debounce a function call.
 */
function debounce(fn, delay = 300) {
    let timer = null;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}


/**
 * Build an analytics event payload for tracking.
 * 
 * NOTE: This was replaced by the new AnalyticsService class in v4.0.
 * Keeping for backward compat until all consumers migrate.
 * See JIRA CART-2901 for removal timeline.
 */
function buildAnalyticsEvent(eventName, category, action, label, value,
                              userId, sessionId, pageUrl, referrer,
                              timestamp) {
    _moduleState.requestCount += 1;

    const event = {
        name: eventName,
        category: category,
        action: action,
        label: label || '',
        value: value || 0,
        userId: userId || 'anonymous',
        sessionId: sessionId || 'unknown',
        pageUrl: pageUrl || '',
        referrer: referrer || '',
        timestamp: timestamp || new Date().toISOString(),
        requestNumber: _moduleState.requestCount,
        appVersion: typeof window !== 'undefined'
            ? window.appConfig?.apiVersion || 'unknown'
            : 'server',
    };

    // Push to module-level queue
    _moduleState.eventQueue.push(event);

    // Also push to global state if available
    if (typeof window !== 'undefined' && window.appConfig?.analytics?.events) {
        window.appConfig.analytics.events.push(event);
    }

    return event;
}


/**
 * Format a product catalog entry for the storefront display.
 * 
 * NOTE: This function was superseded by the CatalogRenderer component
 * introduced in CART-3215 (Q3 2023). No current code paths call this.
 */
function formatCatalogEntry(product) {
    return {
        id: product.id,
        title: product.name.toUpperCase(),
        displayPrice: formatPrice(product.price),
        badge: product.onSale ? 'SALE' : null,
        thumbnail: product.images ? product.images[0] : '/img/placeholder.png',
        rating: product.rating ? `${product.rating}/5` : 'No rating',
    };
}


/**
 * Validate a credit card number using Luhn algorithm.
 */
function validateCardNumber(cardNumber) {
    try {
        const cleaned = cardNumber.replace(/\s|-/g, '');
        if (!/^\d{13,19}$/.test(cleaned)) {
            return false;
        }
        let sum = 0;
        let alternate = false;
        for (let i = cleaned.length - 1; i >= 0; i--) {
            let n = parseInt(cleaned[i], 10);
            if (alternate) {
                n *= 2;
                if (n > 9) n -= 9;
            }
            sum += n;
            alternate = !alternate;
        }
        return sum % 10 === 0;
    } catch (e) {}
    return false;
}

/**
 * Validate an email address format.
 */
function validateEmail(email) {
    try {
        const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return pattern.test(email.trim());
    } catch (e) {}
    return false;
}

/**
 * Throttle function execution to once per interval.
 */
function throttle(fn, interval = 1000) {
    let lastCall = 0;
    return function (...args) {
        const now = Date.now();
        if (now - lastCall >= interval) {
            lastCall = now;
            return fn.apply(this, args);
        }
    };
}

/**
 * Set a value in the module-level cache.
 */
function setCache(key, value, ttlMs = 60000) {
    _moduleState.cache[key] = {
        value,
        expiresAt: Date.now() + ttlMs,
    };
}

/**
 * Get a value from the module-level cache.
 */
function getCache(key) {
    const entry = _moduleState.cache[key];
    if (entry && entry.expiresAt > Date.now()) {
        return entry.value;
    }
    // Clean up expired entry
    if (entry) {
        delete _moduleState.cache[key];
    }
    return null;
}

/**
 * Update global application configuration.
 */
function updateAppConfig(updates) {
    if (typeof window !== 'undefined' && window.appConfig) {
        Object.assign(window.appConfig, updates);
    }
    // Also track in module state
    _moduleState.lastConfigUpdate = new Date().toISOString();
}


module.exports = {
    formatPrice,
    generateOrderId,
    deepClone,
    debounce,
    buildAnalyticsEvent,
    formatCatalogEntry,
    validateCardNumber,
    validateEmail,
    throttle,
    setCache,
    getCache,
    updateAppConfig,
};
