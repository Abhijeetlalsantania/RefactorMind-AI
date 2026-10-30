"""
ShopManager module - handles all e-commerce operations.
Originally written in 2018, maintained by various developers since.
TODO: Refactor this into separate services (added 2020-03-15)
"""

import json
import datetime
import hashlib
import smtplib
import os
from email.mime.text import MIMEText
from collections import defaultdict

from utils import validate_email, validate_phone, validate_address, get_config, log_event
from database import save_order, get_product, update_stock, get_customer


class ShopManager:
    """Main shop manager class - handles everything related to the shop."""

    def __init__(self, store_id, db_connection=None):
        self.store_id = store_id
        self.db = db_connection
        self.inventory = {}
        self.orders = []
        self.customers = {}
        self.pending_emails = []
        self.reports = []
        self.coupons = {}
        self.payment_processor = None
        self.shipping_rates = {}
        self.tax_cache = {}
        self.notification_queue = []
        self.audit_log = []
        self.active_promotions = []

    def process_order(self, order_data, customer_info, payment_info, shipping_address,
                      billing_address=None, coupon_code=None, gift_wrap=False,
                      rush_delivery=False, notes=None):
        """Process a complete order from start to finish.
        
        This handles validation, inventory checks, pricing, discounts,
        tax calculation, payment processing, inventory updates, confirmation
        emails, and audit logging.
        """
        # -- Section 1: Initialize order tracking --
        order_id = hashlib.md5(
            f"{datetime.datetime.now().timestamp()}-{customer_info.get('email', '')}".encode()
        ).hexdigest()[:12]
        order_timestamp = datetime.datetime.now()
        order_status = "pending"
        error_messages = []
        warnings = []
        applied_discounts = []
        subtotal = 0
        tax_amount = 0
        shipping_cost = 0
        total = 0
        items_processed = []

        # -- Section 2: Validate customer information --
        if customer_info:
            if customer_info.get("email"):
                if validate_email(customer_info["email"]):
                    customer_email = customer_info["email"]
                else:
                    error_messages.append("Invalid email address provided")
                    order_status = "validation_failed"
            else:
                error_messages.append("Email is required")
                order_status = "validation_failed"

            if customer_info.get("phone"):
                if validate_phone(customer_info["phone"]):
                    customer_phone = customer_info["phone"]
                else:
                    warnings.append("Phone number format may be incorrect")
                    customer_phone = customer_info["phone"]
            else:
                customer_phone = None

            if customer_info.get("name"):
                customer_name = customer_info["name"]
            else:
                error_messages.append("Customer name is required")
                order_status = "validation_failed"
        else:
            error_messages.append("Customer information is required")
            order_status = "validation_failed"

        # -- Section 3: Validate shipping address with deep nesting --
        if shipping_address:
            if shipping_address.get("country"):
                if shipping_address["country"] in ["US", "CA", "UK", "AU", "DE", "FR", "JP"]:
                    if shipping_address.get("state") or shipping_address.get("province"):
                        if shipping_address.get("city"):
                            if shipping_address.get("zip") or shipping_address.get("postal_code"):
                                if shipping_address.get("street"):
                                    if validate_address(shipping_address):
                                        validated_address = shipping_address
                                    else:
                                        error_messages.append("Address validation failed")
                                        order_status = "validation_failed"
                                else:
                                    error_messages.append("Street address is required")
                                    order_status = "validation_failed"
                            else:
                                error_messages.append("ZIP/postal code is required")
                                order_status = "validation_failed"
                        else:
                            error_messages.append("City is required")
                            order_status = "validation_failed"
                    else:
                        error_messages.append("State/province is required")
                        order_status = "validation_failed"
                else:
                    error_messages.append(f"Shipping to {shipping_address['country']} is not supported")
                    order_status = "validation_failed"
            else:
                error_messages.append("Country is required in shipping address")
                order_status = "validation_failed"
        else:
            error_messages.append("Shipping address is required")
            order_status = "validation_failed"

        # -- Section 4: Check and process each order item --
        if order_status != "validation_failed" and order_data.get("items"):
            for item in order_data["items"]:
                product = get_product(item.get("product_id"))
                if product:
                    requested_qty = item.get("quantity", 1)
                    if requested_qty > 0:
                        available = self.inventory.get(item["product_id"], {}).get("stock", 0)
                        if available >= requested_qty:
                            item_price = product["price"] * requested_qty
                            # Apply bulk discount for large orders
                            if requested_qty >= 10 and item_price > 500:
                                bulk_discount = item_price * 0.15
                                item_price -= bulk_discount
                                applied_discounts.append({
                                    "type": "bulk",
                                    "product_id": item["product_id"],
                                    "amount": bulk_discount
                                })
                            # Check for category-specific promotions
                            for promo in self.active_promotions:
                                if promo.get("category") == product.get("category"):
                                    if promo.get("min_qty", 0) <= requested_qty:
                                        if promo.get("active", False):
                                            promo_discount = item_price * promo.get("discount_pct", 0)
                                            item_price -= promo_discount
                                            applied_discounts.append({
                                                "type": "promotion",
                                                "promo_id": promo.get("id"),
                                                "amount": promo_discount
                                            })
                            subtotal += item_price
                            items_processed.append({
                                "product_id": item["product_id"],
                                "name": product["name"],
                                "quantity": requested_qty,
                                "unit_price": product["price"],
                                "line_total": item_price
                            })
                        else:
                            error_messages.append(
                                f"Insufficient stock for {product['name']}: "
                                f"requested {requested_qty}, available {available}"
                            )
                            order_status = "insufficient_stock"
                    else:
                        error_messages.append("Quantity must be positive")
                else:
                    error_messages.append(f"Product {item.get('product_id')} not found")

        # -- Section 5: Apply coupon code if provided --
        coupon_discount = 0
        if coupon_code and order_status not in ["validation_failed", "insufficient_stock"]:
            coupon = self.coupons.get(coupon_code)
            if coupon:
                if coupon.get("expires_at"):
                    expiry = datetime.datetime.fromisoformat(coupon["expires_at"])
                    if expiry > datetime.datetime.now():
                        if coupon.get("min_order", 0) <= subtotal:
                            if coupon.get("type") == "percentage":
                                coupon_discount = subtotal * (coupon["value"] / 100)
                            elif coupon.get("type") == "fixed":
                                coupon_discount = min(coupon["value"], subtotal)
                            applied_discounts.append({
                                "type": "coupon",
                                "code": coupon_code,
                                "amount": coupon_discount
                            })
                        else:
                            warnings.append(
                                f"Coupon requires minimum order of ${coupon['min_order']}"
                            )
                    else:
                        warnings.append("Coupon has expired")
                else:
                    if coupon.get("type") == "percentage":
                        coupon_discount = subtotal * (coupon["value"] / 100)
                    elif coupon.get("type") == "fixed":
                        coupon_discount = min(coupon["value"], subtotal)
                    applied_discounts.append({
                        "type": "coupon",
                        "code": coupon_code,
                        "amount": coupon_discount
                    })
            else:
                warnings.append(f"Coupon code '{coupon_code}' is not valid")

        subtotal -= coupon_discount

        # -- Section 6: Calculate tax --
        if order_status not in ["validation_failed", "insufficient_stock"]:
            if shipping_address and shipping_address.get("country") == "US":
                tax_amount = subtotal * 0.08
            elif shipping_address and shipping_address.get("country") == "CA":
                tax_amount = subtotal * 0.13
            elif shipping_address and shipping_address.get("country") == "UK":
                tax_amount = subtotal * 0.20
            elif shipping_address and shipping_address.get("country") == "DE":
                tax_amount = subtotal * 0.19
            elif shipping_address and shipping_address.get("country") == "AU":
                tax_amount = subtotal * 0.10
            elif shipping_address and shipping_address.get("country") == "JP":
                tax_amount = subtotal * 0.10
            else:
                tax_amount = subtotal * 0.08

        # -- Section 7: Calculate shipping --
        if order_status not in ["validation_failed", "insufficient_stock"]:
            total_weight = sum(
                self.inventory.get(i["product_id"], {}).get("weight", 0.5) * i["quantity"]
                for i in items_processed
            )
            if subtotal >= 100:
                shipping_cost = 0  # Free shipping over $100
            elif rush_delivery:
                shipping_cost = 25.99 + (total_weight * 2.5)
            elif shipping_address.get("country") != "US":
                shipping_cost = 15.99 + (total_weight * 3.0)
            else:
                shipping_cost = 5.99 + (total_weight * 1.0)

            if gift_wrap:
                shipping_cost += 4.99

        # -- Section 8: Calculate final total --
        total = subtotal + tax_amount + shipping_cost

        # -- Section 9: Process payment --
        payment_result = None
        if order_status not in ["validation_failed", "insufficient_stock"]:
            if payment_info and payment_info.get("method"):
                if payment_info["method"] == "credit_card":
                    if payment_info.get("card_number") and payment_info.get("expiry") and payment_info.get("cvv"):
                        # Complex conditional for fraud detection
                        if (total > 1000 and customer_info.get("order_count", 0) < 3 and
                                shipping_address.get("country") != billing_address.get("country", shipping_address.get("country")) and
                                not customer_info.get("verified", False) and
                                (datetime.datetime.now().hour < 6 or datetime.datetime.now().hour > 22)):
                            order_status = "fraud_review"
                            warnings.append("Order flagged for manual review")
                        else:
                            payment_result = self._charge_card(
                                payment_info["card_number"],
                                payment_info["expiry"],
                                payment_info["cvv"],
                                total
                            )
                    else:
                        error_messages.append("Incomplete credit card information")
                        order_status = "payment_failed"
                elif payment_info["method"] == "paypal":
                    if payment_info.get("paypal_email"):
                        payment_result = self._charge_paypal(
                            payment_info["paypal_email"], total
                        )
                    else:
                        error_messages.append("PayPal email is required")
                        order_status = "payment_failed"
                elif payment_info["method"] == "store_credit":
                    credit_balance = self.customers.get(
                        customer_info.get("id"), {}
                    ).get("store_credit", 0)
                    if credit_balance >= total:
                        payment_result = {"status": "success", "method": "store_credit"}
                    else:
                        error_messages.append("Insufficient store credit")
                        order_status = "payment_failed"
                else:
                    error_messages.append(f"Unsupported payment method: {payment_info['method']}")
                    order_status = "payment_failed"
            else:
                error_messages.append("Payment information is required")
                order_status = "payment_failed"

        # -- Section 10: Update inventory and finalize --
        if payment_result and payment_result.get("status") == "success":
            for item in items_processed:
                current_stock = self.inventory.get(item["product_id"], {}).get("stock", 0)
                self.inventory.setdefault(item["product_id"], {})["stock"] = (
                    current_stock - item["quantity"]
                )
                update_stock(item["product_id"], -item["quantity"])

            order_status = "completed"

            # Build the final order record
            order_record = {
                "order_id": order_id,
                "timestamp": order_timestamp.isoformat(),
                "status": order_status,
                "customer": {
                    "name": customer_name,
                    "email": customer_email,
                    "phone": customer_phone
                },
                "items": items_processed,
                "subtotal": round(subtotal, 2),
                "tax": round(tax_amount, 2),
                "shipping": round(shipping_cost, 2),
                "total": round(total, 2),
                "discounts": applied_discounts,
                "shipping_address": shipping_address,
                "billing_address": billing_address or shipping_address,
                "gift_wrap": gift_wrap,
                "rush_delivery": rush_delivery,
                "notes": notes,
                "payment": {
                    "method": payment_info["method"],
                    "transaction_id": payment_result.get("transaction_id")
                },
                "warnings": warnings
            }
            self.orders.append(order_record)
            save_order(order_record)

            # Send confirmation email
            self._send_order_confirmation(customer_email, order_record)

            # Log the successful order
            self.audit_log.append({
                "event": "order_completed",
                "order_id": order_id,
                "total": total,
                "timestamp": order_timestamp.isoformat()
            })

        else:
            order_record = {
                "order_id": order_id,
                "timestamp": order_timestamp.isoformat(),
                "status": order_status,
                "errors": error_messages,
                "warnings": warnings
            }
            self.audit_log.append({
                "event": "order_failed",
                "order_id": order_id,
                "reason": order_status,
                "errors": error_messages,
                "timestamp": order_timestamp.isoformat()
            })

        return order_record

    # ---- Inventory management ----

    def add_product(self, product_id, name, price, stock, category="general", weight=0.5):
        """Add a new product to the inventory."""
        self.inventory[product_id] = {
            "name": name,
            "price": price,
            "stock": stock,
            "category": category,
            "weight": weight,
            "added_at": datetime.datetime.now().isoformat()
        }
        log_event("product_added", {"product_id": product_id, "name": name})

    def remove_product(self, product_id):
        """Remove a product from the inventory."""
        if product_id in self.inventory:
            del self.inventory[product_id]
            log_event("product_removed", {"product_id": product_id})
            return True
        return False

    def update_inventory(self, product_id, quantity_change):
        """Update stock quantity for a product."""
        if product_id in self.inventory:
            self.inventory[product_id]["stock"] += quantity_change
            if self.inventory[product_id]["stock"] < 0:
                self.inventory[product_id]["stock"] = 0
            update_stock(product_id, quantity_change)
            return self.inventory[product_id]["stock"]
        return None

    def check_inventory(self, product_id):
        """Check available stock for a product."""
        return self.inventory.get(product_id, {}).get("stock", 0)

    def get_low_stock_items(self, threshold=5):
        """Get products below stock threshold."""
        return {
            pid: info for pid, info in self.inventory.items()
            if info.get("stock", 0) < threshold
        }

    # ---- Pricing ----

    def calculate_total(self, items):
        """Calculate total for a list of items."""
        total = 0
        for item in items:
            product = self.inventory.get(item["product_id"])
            if product:
                total += product["price"] * item.get("quantity", 1)
        return round(total, 2)

    def apply_discount(self, total, discount_type, value):
        """Apply a discount to a total."""
        if discount_type == "percentage":
            return round(total * (1 - value / 100), 2)
        elif discount_type == "fixed":
            return round(max(0, total - value), 2)
        return total

    # ---- Payment processing ----

    def process_payment(self, payment_info, amount):
        """Process a payment through the configured processor."""
        if payment_info.get("method") == "credit_card":
            return self._charge_card(
                payment_info["card_number"],
                payment_info["expiry"],
                payment_info["cvv"],
                amount
            )
        elif payment_info.get("method") == "paypal":
            return self._charge_paypal(payment_info["paypal_email"], amount)
        return {"status": "error", "message": "Unknown payment method"}

    def process_refund(self, order_id, reason="customer_request"):
        """Process a refund for an order."""
        order = next((o for o in self.orders if o["order_id"] == order_id), None)
        if order:
            order["status"] = "refunded"
            order["refund_reason"] = reason
            order["refunded_at"] = datetime.datetime.now().isoformat()
            self.audit_log.append({
                "event": "refund_processed",
                "order_id": order_id,
                "amount": order["total"],
                "reason": reason,
                "timestamp": datetime.datetime.now().isoformat()
            })
            return True
        return False

    def _charge_card(self, card_number, expiry, cvv, amount):
        """Internal: charge a credit card (stub)."""
        # In production this would call a payment gateway
        return {
            "status": "success",
            "transaction_id": hashlib.md5(
                f"{card_number}-{amount}-{datetime.datetime.now()}".encode()
            ).hexdigest()[:16],
            "amount": amount
        }

    def _charge_paypal(self, email, amount):
        """Internal: charge via PayPal (stub)."""
        return {
            "status": "success",
            "transaction_id": f"PP-{hashlib.md5(email.encode()).hexdigest()[:12]}",
            "amount": amount
        }

    # ---- Communications ----

    def _send_order_confirmation(self, email, order):
        """Send an order confirmation email."""
        subject = f"Order Confirmation - #{order['order_id']}"
        body = f"Thank you for your order!\n\nOrder ID: {order['order_id']}\n"
        body += f"Total: ${order['total']:.2f}\n"
        body += f"Items: {len(order['items'])}\n"
        self.pending_emails.append({
            "to": email,
            "subject": subject,
            "body": body,
            "type": "order_confirmation"
        })

    def send_shipping_notification(self, order_id, tracking_number):
        """Send a shipping notification email."""
        order = next((o for o in self.orders if o["order_id"] == order_id), None)
        if order:
            email = order["customer"]["email"]
            subject = f"Your Order #{order_id} Has Shipped!"
            body = f"Your order is on its way.\nTracking: {tracking_number}"
            self.pending_emails.append({
                "to": email,
                "subject": subject,
                "body": body,
                "type": "shipping_notification"
            })
            order["tracking_number"] = tracking_number
            order["status"] = "shipped"

    def send_promotional_email(self, customer_email, promo_name, discount_pct):
        """Send a promotional email to a customer."""
        subject = f"Special Offer: {promo_name}"
        body = f"Get {discount_pct}% off your next order with code {promo_name.upper()}!"
        self.pending_emails.append({
            "to": customer_email,
            "subject": subject,
            "body": body,
            "type": "promotional"
        })

    # ---- Reports ----

    def generate_daily_report(self):
        """Generate a daily sales report."""
        today = datetime.datetime.now().date()
        todays_orders = [
            o for o in self.orders
            if datetime.datetime.fromisoformat(o["timestamp"]).date() == today
        ]
        return {
            "date": today.isoformat(),
            "total_orders": len(todays_orders),
            "total_revenue": sum(o["total"] for o in todays_orders),
            "items_sold": sum(
                sum(i["quantity"] for i in o["items"]) for o in todays_orders
            ),
            "average_order_value": (
                sum(o["total"] for o in todays_orders) / len(todays_orders)
                if todays_orders else 0
            )
        }

    def generate_monthly_report(self, year, month):
        """Generate a monthly sales report."""
        monthly_orders = [
            o for o in self.orders
            if (datetime.datetime.fromisoformat(o["timestamp"]).year == year and
                datetime.datetime.fromisoformat(o["timestamp"]).month == month)
        ]
        return {
            "year": year,
            "month": month,
            "total_orders": len(monthly_orders),
            "total_revenue": sum(o["total"] for o in monthly_orders),
            "top_products": self._get_top_products(monthly_orders),
            "average_order_value": (
                sum(o["total"] for o in monthly_orders) / len(monthly_orders)
                if monthly_orders else 0
            )
        }

    def _get_top_products(self, orders):
        """Get top selling products from a list of orders."""
        product_sales = defaultdict(int)
        for order in orders:
            for item in order.get("items", []):
                product_sales[item["product_id"]] += item["quantity"]
        sorted_products = sorted(product_sales.items(), key=lambda x: x[1], reverse=True)
        return sorted_products[:10]

    # ---- Coupons and promotions ----

    def validate_coupon(self, code, order_total=0):
        """Validate a coupon code."""
        coupon = self.coupons.get(code)
        if not coupon:
            return {"valid": False, "reason": "Invalid coupon code"}
        if coupon.get("expires_at"):
            if datetime.datetime.fromisoformat(coupon["expires_at"]) < datetime.datetime.now():
                return {"valid": False, "reason": "Coupon has expired"}
        if coupon.get("min_order", 0) > order_total:
            return {"valid": False, "reason": f"Minimum order amount: ${coupon['min_order']}"}
        return {"valid": True, "discount": coupon}

    # ---- Customer management ----

    def get_order_history(self, customer_email):
        """Get order history for a customer."""
        return [
            o for o in self.orders
            if o.get("customer", {}).get("email") == customer_email
        ]

    def export_data(self, data_type="orders", format="json"):
        """Export shop data in the specified format."""
        if data_type == "orders":
            data = self.orders
        elif data_type == "inventory":
            data = self.inventory
        elif data_type == "customers":
            data = self.customers
        else:
            return None

        if format == "json":
            return json.dumps(data, indent=2, default=str)
        elif format == "csv":
            # Basic CSV conversion
            if not data:
                return ""
            if isinstance(data, list) and data:
                headers = list(data[0].keys())
                lines = [",".join(headers)]
                for item in data:
                    lines.append(",".join(str(item.get(h, "")) for h in headers))
                return "\n".join(lines)
        return None
