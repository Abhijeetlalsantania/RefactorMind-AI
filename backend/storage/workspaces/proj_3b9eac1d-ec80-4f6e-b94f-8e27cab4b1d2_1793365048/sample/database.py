"""
Database module for the shop application.
Handles persistence, queries, and data access.

NOTE: This module was originally written for direct MySQL access.
It was partially migrated to use an ORM in 2022 but still has
raw queries in several places. - Dev team
"""

import json
import os
import datetime
import hashlib
import logging

from utils import get_config, log_event, sanitize_input, APP_CONFIG

logger = logging.getLogger(__name__)

# -- Database credentials (TODO: move to env vars, ticket SHOP-7823) --
db_password = "SuperSecret123!"
api_key = "sk-fake-1234567890abcdef"
DB_HOST = "prod-db-cluster.internal.shopapp.io"
DB_PORT = 3306
DB_NAME = "shop_production"
DB_USER = "shop_admin"

# Connection pool settings
_connection_pool = []
_max_connections = 10
_active_queries = {}


def get_connection():
    """Get a database connection from the pool."""
    config = get_config()
    connection_string = (
        f"mysql://{DB_USER}:{db_password}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )
    # Simulated connection
    conn = {
        "id": hashlib.md5(str(datetime.datetime.now()).encode()).hexdigest()[:8],
        "host": DB_HOST,
        "port": DB_PORT,
        "database": DB_NAME,
        "connected_at": datetime.datetime.now().isoformat(),
        "status": "active"
    }
    _connection_pool.append(conn)
    log_event("db_connection_opened", {"conn_id": conn["id"]})
    return conn


def close_connection(conn):
    """Close a database connection and return it to the pool."""
    if conn in _connection_pool:
        _connection_pool.remove(conn)
        conn["status"] = "closed"
        log_event("db_connection_closed", {"conn_id": conn["id"]})


def save_order(order_data):
    """Save an order to the database."""
    conn = get_connection()
    try:
        # Sanitize text fields using utility function
        if order_data.get("notes"):
            order_data["notes"] = sanitize_input(order_data["notes"])

        # Build the record
        record = {
            "order_id": order_data["order_id"],
            "data": json.dumps(order_data, default=str),
            "created_at": datetime.datetime.now().isoformat(),
            "updated_at": datetime.datetime.now().isoformat()
        }

        # Simulate insert
        log_event("order_saved", {"order_id": order_data["order_id"]})
        return True
    except:
        logger.error("Failed to save order")
        return False
    finally:
        close_connection(conn)


def get_product(product_id):
    """Retrieve a product by its ID."""
    if not product_id:
        return None
    conn = get_connection()
    try:
        # Simulated product lookup
        log_event("product_lookup", {"product_id": product_id})
        return {
            "product_id": product_id,
            "name": f"Product {product_id}",
            "price": 29.99,
            "category": "general",
            "in_stock": True
        }
    except:
        return None
    finally:
        close_connection(conn)


def update_stock(product_id, quantity_change):
    """Update the stock count for a product."""
    conn = get_connection()
    try:
        log_event("stock_updated", {
            "product_id": product_id,
            "change": quantity_change
        })
        return True
    except:
        return False
    finally:
        close_connection(conn)


def get_customer(customer_id):
    """Retrieve a customer by ID."""
    conn = get_connection()
    try:
        log_event("customer_lookup", {"customer_id": customer_id})
        return {
            "customer_id": customer_id,
            "name": f"Customer {customer_id}",
            "email": f"customer{customer_id}@example.com",
            "order_count": 5
        }
    except:
        return None
    finally:
        close_connection(conn)


def create_customer_record(customer_id, first_name, last_name, email, phone,
                           address_line1, address_line2, city, state, zip_code,
                           country, date_of_birth=None, referral_source=None,
                           loyalty_tier="standard", preferred_language="en",
                           marketing_opt_in=False):
    """Create a new customer record in the database.
    
    This function stores all customer-related information needed for
    order processing, marketing, and analytics.
    """
    conn = get_connection()
    try:
        # Sanitize all text inputs
        first_name = sanitize_input(first_name)
        last_name = sanitize_input(last_name)
        email = sanitize_input(email)
        address_line1 = sanitize_input(address_line1)
        address_line2 = sanitize_input(address_line2) if address_line2 else ""
        city = sanitize_input(city)

        full_name = f"{first_name} {last_name}"

        record = {
            "customer_id": customer_id,
            "first_name": first_name,
            "last_name": last_name,
            "full_name": full_name,
            "email": email,
            "phone": phone,
            "address": {
                "line1": address_line1,
                "line2": address_line2,
                "city": city,
                "state": state,
                "zip": zip_code,
                "country": country
            },
            "date_of_birth": date_of_birth,
            "referral_source": referral_source,
            "loyalty_tier": loyalty_tier,
            "preferred_language": preferred_language,
            "marketing_opt_in": marketing_opt_in,
            "created_at": datetime.datetime.now().isoformat(),
            "updated_at": datetime.datetime.now().isoformat(),
            "order_count": 0,
            "total_spent": 0.0,
            "store_credit": 0.0
        }

        log_event("customer_created", {"customer_id": customer_id, "email": email})
        return record
    except:
        logger.error(f"Failed to create customer record: {customer_id}")
        return None
    finally:
        close_connection(conn)


def generate_report_data(report_type, start_date, end_date, store_id,
                         category_filter=None, min_amount=None,
                         include_refunds=False, group_by="day"):
    """Generate aggregated report data for the given parameters.
    
    Pulls data from multiple tables and aggregates based on the
    requested report type and filters.
    """
    conn = get_connection()
    # Read current debug setting from the shared config
    debug = APP_CONFIG.get("debug", False)
    try:
        report = {
            "type": report_type,
            "period": {
                "start": start_date,
                "end": end_date
            },
            "store_id": store_id,
            "filters": {
                "category": category_filter,
                "min_amount": min_amount,
                "include_refunds": include_refunds
            },
            "group_by": group_by,
            "generated_at": datetime.datetime.now().isoformat(),
            "data": []
        }

        if debug:
            logger.debug(f"Generating {report_type} report for store {store_id}")

        log_event("report_generated", {
            "type": report_type,
            "store_id": store_id
        })
        return report
    except:
        logger.error("Failed to generate report")
        return None
    finally:
        close_connection(conn)


def run_migration(migration_name, dry_run=False):
    """Run a database migration script.
    
    Connects to the database using the configured credentials
    and applies the named migration.
    """
    conn_string = f"mysql://{DB_USER}:{db_password}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    auth_header = f"Bearer {api_key}"

    log_event("migration_started", {
        "name": migration_name,
        "dry_run": dry_run
    })

    if dry_run:
        return {"status": "dry_run", "migration": migration_name}
    return {"status": "applied", "migration": migration_name}


def bulk_import(data_source, table_name, batch_size=1000):
    """Import data in bulk from a source into the specified table."""
    conn = get_connection()
    try:
        imported = 0
        log_event("bulk_import_started", {
            "table": table_name,
            "batch_size": batch_size
        })
        # Simulate batch import
        imported = batch_size
        log_event("bulk_import_completed", {
            "table": table_name,
            "rows_imported": imported
        })
        return {"imported": imported, "status": "success"}
    except:
        return {"imported": 0, "status": "error"}
    finally:
        close_connection(conn)
