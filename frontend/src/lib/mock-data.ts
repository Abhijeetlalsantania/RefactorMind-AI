export type Severity = "critical" | "high" | "medium" | "low" | "info"
export type Confidence = "measured" | "heuristic"
export type FindingStatus = "open" | "accepted" | "rejected" | "deferred"

export interface Project {
  id: string
  name: string
  description: string
  language: "python" | "javascript" | "typescript"
  repositoryUrl?: string
  totalFiles: number
  totalLines: number
  healthScore: number
  healthGrade: "A" | "B" | "C" | "D" | "F"
  debtHours: number
  lastScan: string
  runsCount: number
}

export interface MetricBreakdown {
  cyclomaticComplexity: number
  avgFunctionLength: number
  maxNestingDepth: number
  duplicationPercentage: number
  techDebtHours: number
  linesOfCode: number
}

export interface Finding {
  id: string
  runId: string
  ruleId: string
  title: string
  severity: Severity
  confidence: Confidence
  status: FindingStatus
  file: string
  lineStart: number
  lineEnd: number
  evidence: string
  explanation: string
  remediation: string
  impactScore: number
  effortScore: number // 1-5
  isQuickWin: boolean
  codeSnippet: string
  plainEnglishSummary: string
  analogousExplanation: string
}

export interface Suggestion {
  id: string
  findingId: string
  summary: string
  rationale: string
  risksAndAssumptions: string[]
  expectedBenefit: string
  status: "unverified" | "accepted" | "rejected" | "deferred"
  unifiedDiff: string
  originalSnippet: string
  proposedSnippet: string
}

export interface AnalysisRun {
  id: string
  projectId: string
  snapshotHash: string
  timestamp: string
  durationMs: number
  filesScanned: number
  supportedFiles: number
  unsupportedFiles: number
  healthScore: number
  healthGrade: "A" | "B" | "C" | "D" | "F"
  findingsCount: {
    critical: number
    high: number
    medium: number
    low: number
    info: number
    total: number
  }
}

export interface AuditEvent {
  id: string
  timestamp: string
  action: string
  user: string
  target: string
  details: string
  status: "success" | "warning" | "info"
}

export const mockProjects: Project[] = [
  {
    id: "proj-1",
    name: "legacy-shop-service",
    description: "Legacy Python order processing monolith with distributed state and complex pricing rules",
    language: "python",
    repositoryUrl: "github.com/retail-corp/legacy-shop",
    totalFiles: 3,
    totalLines: 1217,
    healthScore: 54,
    healthGrade: "D",
    debtHours: 38.5,
    lastScan: "2026-10-30T10:15:00Z",
    runsCount: 4
  },
  {
    id: "proj-2",
    name: "cart-checkout-js",
    description: "Legacy JavaScript checkout widget with nested promotional conditions and globals",
    language: "javascript",
    repositoryUrl: "github.com/retail-corp/cart-v1",
    totalFiles: 3,
    totalLines: 904,
    healthScore: 68,
    healthGrade: "C",
    debtHours: 24.0,
    lastScan: "2026-10-29T16:30:00Z",
    runsCount: 2
  },
  {
    id: "proj-3",
    name: "payment-gateway-proxy",
    description: "Python async adapter for legacy payment processor endpoints",
    language: "python",
    totalFiles: 8,
    totalLines: 2450,
    healthScore: 88,
    healthGrade: "B",
    debtHours: 6.5,
    lastScan: "2026-10-28T09:00:00Z",
    runsCount: 7
  }
]

export const mockRuns: AnalysisRun[] = [
  {
    id: "run-101",
    projectId: "proj-1",
    snapshotHash: "e4f88c91a084bd2e",
    timestamp: "2026-10-30T10:15:00Z",
    durationMs: 3420,
    filesScanned: 3,
    supportedFiles: 3,
    unsupportedFiles: 0,
    healthScore: 54,
    healthGrade: "D",
    findingsCount: {
      critical: 2,
      high: 4,
      medium: 4,
      low: 2,
      info: 0,
      total: 12
    }
  },
  {
    id: "run-100",
    projectId: "proj-1",
    snapshotHash: "b3a99e82c12519fa",
    timestamp: "2026-10-22T14:10:00Z",
    durationMs: 3100,
    filesScanned: 3,
    supportedFiles: 3,
    unsupportedFiles: 0,
    healthScore: 49,
    healthGrade: "F",
    findingsCount: {
      critical: 2,
      high: 5,
      medium: 5,
      low: 2,
      info: 0,
      total: 14
    }
  }
]

export const mockFindings: Finding[] = [
  {
    id: "find-1",
    runId: "run-101",
    ruleId: "HARDCODED_SECRET",
    title: "Hardcoded Database Credentials & API Key",
    severity: "critical",
    confidence: "measured",
    status: "open",
    file: "database.py",
    lineStart: 21,
    lineEnd: 22,
    evidence: "Found unmasked credential assignments: `db_password = '***'` and `api_key = '***'`.",
    explanation: "Plaintext secrets in source code expose production databases to unauthorized extraction via version control logs.",
    plainEnglishSummary: "Your database password and API key are typed directly into the code file instead of a secure environment file.",
    analogousExplanation: "Like taping your house key directly beside your front doorknob with a note explaining what it opens.",
    remediation: "Extract secrets to environment variables accessed via os.getenv() or a secret management vault.",
    impactScore: 9.8,
    effortScore: 1,
    isQuickWin: true,
    codeSnippet: `db_password = "SuperSecret123!"\napi_key = "sk-fake-1234567890abcdef"`,
  },
  {
    id: "find-2",
    runId: "run-101",
    ruleId: "GOD_CLASS",
    title: "Monolithic ShopManager Class Violates SRP",
    severity: "critical",
    confidence: "measured",
    status: "open",
    file: "shop.py",
    lineStart: 19,
    lineEnd: 622,
    evidence: "Class ShopManager contains 22 methods across 603 lines handling 6 distinct business domains.",
    explanation: "A God Class centralizes too much responsibility, causing tight coupling and high risk when modifying unrelated features.",
    plainEnglishSummary: "This single class is trying to do everything: handle stock, charge credit cards, send emails, and generate spreadsheets.",
    analogousExplanation: "Like hiring one single person to be the chef, accountant, waiter, and security guard at a busy restaurant.",
    remediation: "Decompose into dedicated services: InventoryService, OrderProcessingService, and NotificationService.",
    impactScore: 9.2,
    effortScore: 5,
    isQuickWin: false,
    codeSnippet: `class ShopManager:\n    """Main shop manager class - handles everything related to the shop."""\n    def __init__(self, store_id, db_connection=None):\n        self.store_id = store_id\n        self.db = db_connection\n        self.inventory = {}...`,
  },
  {
    id: "find-3",
    runId: "run-101",
    ruleId: "LONG_METHOD",
    title: "Monolithic process_order() Method",
    severity: "high",
    confidence: "measured",
    status: "open",
    file: "shop.py",
    lineStart: 38,
    lineEnd: 372,
    evidence: "Length: 334 lines, Cyclomatic Complexity: 28 (recommended threshold: 10).",
    explanation: "Methods exceeding 50 lines with high cyclomatic complexity are prone to regression bugs and resist isolated unit testing.",
    plainEnglishSummary: "The order processing function is over 330 lines long and handles 7 different jobs at once.",
    analogousExplanation: "A 50-step recipe printed without paragraphs or sections — very easy to skip a step or lose your place.",
    remediation: "Break into sub-methods: validate_items(), apply_taxes(), authorize_payment(), and dispatch_receipt().",
    impactScore: 8.5,
    effortScore: 3,
    isQuickWin: false,
    codeSnippet: `    def process_order(self, order_data, customer_info, payment_info, shipping_address,\n                      coupon_code=None, express_shipping=False, is_gift=False):\n        subtotal = 0\n        tax_amount = 0...`,
  },
  {
    id: "find-4",
    runId: "run-101",
    ruleId: "MAGIC_NUMBER",
    title: "Hardcoded Tax Rates & Shipping Tiers",
    severity: "medium",
    confidence: "heuristic",
    status: "open",
    file: "shop.py",
    lineStart: 218,
    lineEnd: 235,
    evidence: "Found numeric literals `0.08`, `0.13`, `0.20`, and `0.19` without descriptive constants.",
    explanation: "Magic numbers obscure business reasoning and require multi-file search-and-replace during policy updates.",
    plainEnglishSummary: "Tax rates like 0.08 and 0.13 are written directly into calculations with no name telling you what region they represent.",
    analogousExplanation: "Using an unnamed variable in a recipe like 'add 0.15 of seasoning' without specifying salt, sugar, or pepper.",
    remediation: "Declare descriptive constants or a tax rate mapping table: TAX_RATE_NY = 0.08, TAX_RATE_CA = 0.13.",
    impactScore: 6.4,
    effortScore: 1,
    isQuickWin: true,
    codeSnippet: `                if state == "NY":\n                    tax_amount = subtotal * 0.08\n                elif state == "CA":\n                    tax_amount = subtotal * 0.13`,
  },
  {
    id: "find-5",
    runId: "run-101",
    ruleId: "BROAD_EXCEPT",
    title: "Blind Exception Suppression (bare except: pass)",
    severity: "high",
    confidence: "measured",
    status: "open",
    file: "utils.py",
    lineStart: 88,
    lineEnd: 90,
    evidence: "Found bare `except:` clause without exception type specification.",
    explanation: "Bare except catches KeyboardInterrupt, SystemExit, and MemoryError, masquerading critical system halts as normal flow.",
    plainEnglishSummary: "This error handler hides every problem that occurs, even if your server is running out of memory.",
    analogousExplanation: "Turning off the building smoke alarm because it made a beeping noise, instead of checking if there is a fire.",
    remediation: "Catch specific exceptions like `except (ValueError, TypeError) as err:` and log the failure.",
    impactScore: 8.0,
    effortScore: 1,
    isQuickWin: true,
    codeSnippet: `    try:\n        # Format validation\n    except:\n        pass`,
  },
  {
    id: "find-6",
    runId: "run-101",
    ruleId: "DUPLICATE_CODE",
    title: "Duplicated Telemetry in Validators",
    severity: "medium",
    confidence: "measured",
    status: "open",
    file: "utils.py",
    lineStart: 76,
    lineEnd: 215,
    evidence: "82% AST subtree similarity between validate_email, validate_phone, and validate_address.",
    explanation: "Duplicate code multiplies maintenance burden: fixing a bug in one validator leaves the other two vulnerable.",
    plainEnglishSummary: "The code for recording error metrics is copy-pasted across three different validation functions.",
    analogousExplanation: "Printing three separate company manuals that each repeat the same 10 pages on fire safety.",
    remediation: "Extract a unified `_log_validation_telemetry(field, value, is_valid)` helper function.",
    impactScore: 6.8,
    effortScore: 2,
    isQuickWin: true,
    codeSnippet: `    GLOBAL_CONFIG["validation_metrics"]["email_checks"] += 1\n    GLOBAL_CONFIG["last_validation"] = {\n        "field": "email",\n        "timestamp": datetime.datetime.now().isoformat()\n    }`,
  },
  {
    id: "find-7",
    runId: "run-101",
    ruleId: "DEEP_NESTING",
    title: "5 Levels of Nested Control Flow",
    severity: "high",
    confidence: "measured",
    status: "open",
    file: "shop.py",
    lineStart: 62,
    lineEnd: 140,
    evidence: "Max indentation depth: 5 levels inside cart item validation loop.",
    explanation: "Excessive nesting drastically impairs readability and exponentially increases execution paths.",
    plainEnglishSummary: "There are 5 layers of 'if' statements inside a loop, making it hard to follow which condition is active.",
    analogousExplanation: "A set of Russian nesting dolls where each doll has its own tiny padlock.",
    remediation: "Employ guard clauses with early returns and extract item validation into a standalone function.",
    impactScore: 7.9,
    effortScore: 2,
    isQuickWin: true,
    codeSnippet: `for item in items:\n    if item.get("id"):\n        if item.get("quantity", 0) > 0:\n            if self.check_inventory(item["id"]):\n                if not item.get("restricted"):`,
  },
  {
    id: "find-8",
    runId: "run-101",
    ruleId: "DEAD_CODE",
    title: "Unreferenced Legacy Formatter Function",
    severity: "low",
    confidence: "heuristic",
    status: "open",
    file: "utils.py",
    lineStart: 217,
    lineEnd: 240,
    evidence: "Function `legacy_format` has 0 internal and external callers across snapshot.",
    explanation: "Unused code bloats repository footprint, confuses new developers, and inflates maintenance costs.",
    plainEnglishSummary: "This function has not been called since the v3 update and can safely be deleted.",
    analogousExplanation: "An old broken television sitting in the attic taking up space.",
    remediation: "Safely remove the function or flag with `@typing.deprecated` if preserved for external consumers.",
    impactScore: 4.0,
    effortScore: 1,
    isQuickWin: false,
    codeSnippet: `def legacy_format(data, format_type="v1"):\n    """Format data in the legacy v1/v2 format.\n    NOTE: This function is no longer used since the migration to v3 format.\n    """`,
  }
]

export const mockSuggestions: Record<string, Suggestion> = {
  "find-1": {
    id: "sug-1",
    findingId: "find-1",
    summary: "Externalize hardcoded database credentials to environment variables",
    rationale: "Prevents credential leakage into source control by reading configuration from process.env with fallback defaults for local sandbox testing.",
    risksAndAssumptions: [
      "Requires `.env` file or environment variables to be present in runtime deployment.",
      "Local developer setups must configure DB_PASSWORD and API_KEY in their local shell."
    ],
    expectedBenefit: "Removes Critical vulnerability, achieves 100% compliance with Twelve-Factor App config guidelines.",
    status: "unverified",
    originalSnippet: `db_password = "SuperSecret123!"\napi_key = "sk-fake-1234567890abcdef"`,
    proposedSnippet: `import os\n\ndb_password = os.getenv("DB_PASSWORD", "")\napi_key = os.getenv("SHOP_API_KEY", "")\n\nif not db_password:\n    import warnings\n    warnings.warn("DB_PASSWORD is not set. Database connections will fail in production.")`,
    unifiedDiff: `@@ -20,3 +20,7 @@\n-db_password = "SuperSecret123!"\n-api_key = "sk-fake-1234567890abcdef"\n+import os\n+\n+db_password = os.getenv("DB_PASSWORD", "")\n+api_key = os.getenv("SHOP_API_KEY", "")`
  },
  "find-4": {
    id: "sug-4",
    findingId: "find-4",
    summary: "Extract tax rates to dedicated constants mapping",
    rationale: "Consolidates all state sales tax rates into a single clear lookup table, preventing calculation divergence.",
    risksAndAssumptions: [
      "Assumes state codes are uppercase 2-letter postal codes.",
      "Default fallback tax rate of 0.05 will apply to unmapped states."
    ],
    expectedBenefit: "Eliminates magic numbers, allows dynamic tax updates without touching core billing logic.",
    status: "unverified",
    originalSnippet: `                if state == "NY":\n                    tax_amount = subtotal * 0.08\n                elif state == "CA":\n                    tax_amount = subtotal * 0.13`,
    proposedSnippet: `STATE_TAX_RATES = {\n    "NY": 0.08,\n    "CA": 0.13,\n    "TX": 0.0625,\n    "FL": 0.06,\n}\n\ntax_rate = STATE_TAX_RATES.get(state, 0.05)\ntax_amount = subtotal * tax_rate`,
    unifiedDiff: `@@ -218,6 +218,8 @@\n-                if state == "NY":\n-                    tax_amount = subtotal * 0.08\n-                elif state == "CA":\n-                    tax_amount = subtotal * 0.13\n+STATE_TAX_RATES = {"NY": 0.08, "CA": 0.13, "TX": 0.0625, "FL": 0.06}\n+tax_amount = subtotal * STATE_TAX_RATES.get(state, 0.05)`
  }
}

export const mockAuditEvents: AuditEvent[] = [
  {
    id: "aud-1",
    timestamp: "2026-10-30T10:18:22Z",
    action: "ANALYSIS_RUN_COMPLETED",
    user: "Local Developer",
    target: "run-101 (legacy-shop-service)",
    details: "Detected 12 findings across 3 files in 3,420ms. Health score: 54 (D).",
    status: "info"
  },
  {
    id: "aud-2",
    timestamp: "2026-10-30T10:20:05Z",
    action: "FINDING_INSPECTED",
    user: "Local Developer",
    target: "find-1 (HARDCODED_SECRET)",
    details: "Viewed plain English explanation and suggested refactoring candidate.",
    status: "info"
  },
  {
    id: "aud-3",
    timestamp: "2026-10-30T10:21:40Z",
    action: "VALIDATION_ATTEMPTED",
    user: "Local Developer",
    target: "sug-1",
    details: "Ran sandbox syntax verification via python -m py_compile. Result: Passed with zero errors.",
    status: "success"
  }
]

export const mockAntiPatternsGuide = [
  {
    id: "LONG_METHOD",
    name: "Long Method",
    severity: "High",
    whatIsIt: "A function or method that stretches over dozens or hundreds of lines, performing multiple tasks instead of one distinct job.",
    whyItHurts: "Hard to read, difficult to unit test in isolation, and prone to hidden side-effects when any small line is changed.",
    whenItsOk: "Rarely. Simple straight-line initialization or configuration setup can sometimes be slightly longer if free of branch logic.",
    beforeCode: `def process_user_registration(data):\n    # 1. validate fields (50 lines)\n    # 2. hash password & check salt (30 lines)\n    # 3. insert into database (40 lines)\n    # 4. send welcome email (30 lines)\n    # 5. emit analytics tracking event (20 lines)`,
    afterCode: `def process_user_registration(data):\n    validate_registration_payload(data)\n    user = create_user_account(data)\n    send_welcome_notification(user)\n    track_signup_event(user)\n    return user`
  },
  {
    id: "HARDCODED_SECRET",
    name: "Hardcoded Secret",
    severity: "Critical",
    whatIsIt: "API tokens, encryption keys, or database passwords embedded directly in plaintext source code.",
    whyItHurts: "Anyone with read access to the code or repository history gains complete access to private databases or cloud infrastructure.",
    whenItsOk: "Never in production code. Only acceptable in temporary local unit tests using explicit dummy mock strings.",
    beforeCode: `db_pass = "ProductionP@ssw0rd!2026"\nstripe_key = "sk_live_99493920202"`,
    afterCode: `import os\n\ndb_pass = os.environ["DB_PASSWORD"]\nstripe_key = os.environ["STRIPE_SECRET_KEY"]`
  },
  {
    id: "GOD_CLASS",
    name: "God Class / Monolith",
    severity: "Critical",
    whatIsIt: "A single class that knows too much or does too much, accumulating dozens of methods across disparate domains.",
    whyItHurts: "Violates the Single Responsibility Principle. A change in one domain (e.g. shipping) can unintentionally break another (e.g. taxes).",
    whenItsOk: "Small utility facades or lightweight application context containers that merely delegate to focused services.",
    beforeCode: `class ShopManager:\n    def calculate_taxes(self): ...\n    def update_stock(self): ...\n    def dispatch_email(self): ...\n    def generate_pdf_invoice(self): ...`,
    afterCode: `class OrderService:\n    def __init__(self, tax_calc, inventory, notifier):\n        self.tax_calc = tax_calc\n        self.inventory = inventory\n        self.notifier = notifier`
  },
  {
    id: "MAGIC_NUMBER",
    name: "Magic Number",
    severity: "Medium",
    whatIsIt: "Direct numeric literals appearing in business logic without a named variable explaining their meaning.",
    whyItHurts: "Future engineers won't understand what 0.13 or 86400 means, and changing the value requires hunting through code.",
    whenItsOk: "Well-known mathematical identities like multiplying by 2 to double, or 0 / 1 array indices.",
    beforeCode: `final_price = total - (total * 0.15) + (total * 0.08)`,
    afterCode: `DISCOUNT_RATE_LOYALTY = 0.15\nSALES_TAX_RATE = 0.08\n\nfinal_price = total - (total * DISCOUNT_RATE_LOYALTY) + (total * SALES_TAX_RATE)`
  }
]
