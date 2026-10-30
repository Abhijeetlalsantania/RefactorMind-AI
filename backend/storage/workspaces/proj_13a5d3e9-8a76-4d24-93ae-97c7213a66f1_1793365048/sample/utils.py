"""
Utility functions for the shop application.
Contains validation helpers, formatters, and configuration management.
"""

import re
import json
import os
import datetime
import logging

logger = logging.getLogger(__name__)

# -- Global configuration (shared across the application) --
APP_CONFIG = {
    "debug": False,
    "log_level": "INFO",
    "max_retries": 3,
    "timeout": 30,
    "cache_enabled": True,
    "feature_flags": {
        "new_checkout": False,
        "beta_search": False,
        "dark_mode": True,
    },
    "rate_limits": {
        "api": 100,
        "email": 50,
        "search": 200,
    },
}

# Module-level state that gets modified by various callers
_event_log = []
_validation_cache = {}


def get_config(key=None):
    """Get configuration value or the entire config dict."""
    if key:
        return APP_CONFIG.get(key)
    return APP_CONFIG


def set_config(key, value):
    """Set a configuration value at runtime."""
    APP_CONFIG[key] = value
    _event_log.append({
        "type": "config_change",
        "key": key,
        "value": str(value),
        "timestamp": datetime.datetime.now().isoformat()
    })


def enable_feature(feature_name):
    """Enable a feature flag."""
    APP_CONFIG["feature_flags"][feature_name] = True
    log_event("feature_enabled", {"feature": feature_name})


def disable_feature(feature_name):
    """Disable a feature flag."""
    APP_CONFIG["feature_flags"][feature_name] = False
    log_event("feature_disabled", {"feature": feature_name})


def update_rate_limit(service, new_limit):
    """Update rate limit for a service."""
    APP_CONFIG["rate_limits"][service] = new_limit
    log_event("rate_limit_updated", {"service": service, "limit": new_limit})


# -- Validation functions (note the repetitive structure) --

def validate_email(email):
    """Validate an email address format.
    
    Returns True if the email matches the expected pattern.
    Logs validation attempts for audit purposes.
    """
    if not email:
        logger.warning("Empty email provided for validation")
        return False

    try:
        email = email.strip()
    except:
        pass

    # Check basic format
    if not isinstance(email, str):
        logger.warning(f"Email is not a string: {type(email)}")
        return False

    # Check length constraints
    if len(email) < 5 or len(email) > 254:
        logger.warning(f"Email length out of range: {len(email)}")
        return False

    # Apply regex pattern
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    is_valid = bool(re.match(pattern, email))

    # Cache the result
    _validation_cache[f"email:{email}"] = is_valid

    # Log the validation attempt
    _event_log.append({
        "type": "validation",
        "field": "email",
        "value": email[:3] + "***",
        "result": is_valid,
        "timestamp": datetime.datetime.now().isoformat()
    })

    return is_valid


def validate_phone(phone):
    """Validate a phone number format.
    
    Returns True if the phone matches the expected pattern.
    Logs validation attempts for audit purposes.
    """
    if not phone:
        logger.warning("Empty phone provided for validation")
        return False

    try:
        phone = phone.strip()
    except:
        pass

    # Check basic format
    if not isinstance(phone, str):
        logger.warning(f"Phone is not a string: {type(phone)}")
        return False

    # Check length constraints
    if len(phone) < 7 or len(phone) > 20:
        logger.warning(f"Phone length out of range: {len(phone)}")
        return False

    # Apply regex pattern
    pattern = r'^[\+]?[0-9\s\-\(\)]{7,20}$'
    is_valid = bool(re.match(pattern, phone))

    # Cache the result
    _validation_cache[f"phone:{phone}"] = is_valid

    # Log the validation attempt
    _event_log.append({
        "type": "validation",
        "field": "phone",
        "value": phone[:3] + "***",
        "result": is_valid,
        "timestamp": datetime.datetime.now().isoformat()
    })

    return is_valid


def validate_address(address):
    """Validate a shipping/billing address.
    
    Returns True if all required address fields are present and valid.
    Logs validation attempts for audit purposes.
    """
    if not address:
        logger.warning("Empty address provided for validation")
        return False

    try:
        address = dict(address)
    except:
        pass

    # Check basic format
    if not isinstance(address, dict):
        logger.warning(f"Address is not a dict: {type(address)}")
        return False

    # Check required fields
    required_fields = ["street", "city", "country"]
    missing = [f for f in required_fields if not address.get(f)]
    if missing:
        logger.warning(f"Address missing required fields: {missing}")
        is_valid = False
    else:
        is_valid = True

    # Additional validation for specific countries
    if address.get("country") == "US" and not address.get("zip"):
        is_valid = False
    if address.get("country") == "CA" and not address.get("postal_code"):
        is_valid = False

    # Cache the result
    cache_key = f"address:{address.get('street', '')[:10]}:{address.get('zip', '')}"
    _validation_cache[cache_key] = is_valid

    # Log the validation attempt
    _event_log.append({
        "type": "validation",
        "field": "address",
        "value": address.get("city", "unknown"),
        "result": is_valid,
        "timestamp": datetime.datetime.now().isoformat()
    })

    return is_valid


# -- Dead code section --

def legacy_format(data, format_type="v1"):
    """Format data in the legacy v1/v2 format.
    
    NOTE: This function is no longer used since the migration to v3 format
    in ticket SHOP-4521 (June 2021). Keeping for reference.
    """
    if format_type == "v1":
        return {
            "version": "1.0",
            "payload": json.dumps(data),
            "checksum": hash(json.dumps(data)) % 10000
        }
    elif format_type == "v2":
        return {
            "version": "2.0",
            "data": data,
            "meta": {
                "formatted_at": datetime.datetime.now().isoformat(),
                "source": "legacy_formatter"
            }
        }
    return data


def format_currency(amount, currency="USD"):
    """Format a number as currency string."""
    symbols = {"USD": "$", "EUR": "€", "GBP": "£", "JPY": "¥", "CAD": "C$"}
    symbol = symbols.get(currency, "$")

    # This block is unreachable because the function always returns above or below
    formatted = f"{symbol}{amount:,.2f}"

    if amount < 0:
        return f"-{symbol}{abs(amount):,.2f}"

    return formatted

    # Unreachable: old debug logging that was left in after a merge
    logger.debug(f"Formatted {amount} as {formatted}")
    if APP_CONFIG.get("debug"):
        print(f"[DEBUG] format_currency: {amount} -> {formatted}")
    return formatted


# -- Logging and events --

def log_event(event_type, details=None):
    """Log an application event to the module-level event log."""
    entry = {
        "type": event_type,
        "details": details or {},
        "timestamp": datetime.datetime.now().isoformat()
    }
    _event_log.append(entry)

    # Also modify global config to track last event
    APP_CONFIG["last_event"] = event_type
    APP_CONFIG["last_event_time"] = entry["timestamp"]

    if APP_CONFIG.get("debug"):
        print(f"[EVENT] {event_type}: {details}")


def get_event_log(event_type=None, limit=100):
    """Retrieve logged events, optionally filtered by type."""
    if event_type:
        filtered = [e for e in _event_log if e["type"] == event_type]
        return filtered[-limit:]
    return _event_log[-limit:]


def clear_event_log():
    """Clear the event log."""
    global _event_log
    _event_log = []


def sanitize_input(text):
    """Basic input sanitization for strings."""
    if not isinstance(text, str):
        return str(text)
    # Remove potential script tags
    text = re.sub(r'<script[^>]*>.*?</script>', '', text, flags=re.DOTALL | re.IGNORECASE)
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    # Trim whitespace
    text = text.strip()
    return text


def generate_id(prefix=""):
    """Generate a simple unique identifier."""
    import hashlib
    timestamp = datetime.datetime.now().isoformat()
    hash_val = hashlib.md5(timestamp.encode()).hexdigest()[:8]
    if prefix:
        return f"{prefix}_{hash_val}"
    return hash_val
