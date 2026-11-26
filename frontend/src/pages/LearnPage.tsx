import { useState } from "react"
import {
  BookOpen,
  Check,
  AlertOctagon,
  HelpCircle,
  Code2,
  Sparkles,
  Info,
  Search,
  ExternalLink,
  ShieldCheck,
  Layers
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { SimpleTooltip } from "@/components/ui/Tooltip"

interface AntiPattern {
  id: string
  name: string
  category: "complexity" | "coupling" | "security" | "style" | "architecture"
  severity: "critical" | "high" | "medium" | "low"
  confidence: "Measured" | "Heuristic"
  whatIsIt: string
  beginnerAnalogy: string
  whyItHurts: string
  whenItsOk: string
  metricRule: string
  beforeCode: string
  afterCode: string
}

const GLOSSARY_TERMS: Record<string, string> = {
  "Cyclomatic Complexity": "Graph-theoretic metric by Thomas McCabe measuring linearly independent execution paths (decision points like if, for, while). Recommended threshold ≤ 10.",
  "Cognitive Complexity": "SonarSource metric evaluating how difficult a function is for humans to intuitively read and understand, penalizing nested control structures heavily.",
  "Guard Clause": "An early conditional check and immediate return statement at the start of a routine that eliminates nested indentation blocks.",
  "Single Responsibility (SRP)": "First SOLID principle stating a module, class, or function should have only one reason to change, isolating business responsibilities.",
  "Rabin-Karp Rolling Hash": "String searching algorithm used in RefactorMind's token window detector to detect duplicate code fragments across multiple files in O(n) time.",
  "Code Health Score": "RefactorMind's normalized metric (0-100) subtracting severity-weighted anti-pattern penalties scaled per thousand lines of code.",
  "Truthful Validation": "Core safety guarantee: if a project lacks automated tests, status is reported honestly as 'Validation limited', never fabricated as 'Passed'.",
}

const ALL_ANTI_PATTERNS: AntiPattern[] = [
  {
    id: "LONG_METHOD",
    name: "Long Method",
    category: "complexity",
    severity: "high",
    confidence: "Measured",
    whatIsIt: "A function or subroutine containing excessive lines of executable code (default threshold: > 50 lines).",
    beginnerAnalogy: "Like a 50-step recipe written in a single run-on sentence without paragraph breaks. Breaking it down into 'Step 1: Prep', 'Step 2: Cook', and 'Step 3: Serve' prevents burning the food.",
    whyItHurts: "Combines multiple responsibilities, increases mental cognitive load, makes unit testing difficult, and hides subtle bugs.",
    whenItsOk: "Pure declarative configuration tables, simple state-machine dispatchers, or builder sequences where no complex branching occurs.",
    metricRule: "AST line span count between function header and end token > 50 LOC.",
    beforeCode: `def process_order(order_id, user_id, items, discount_code):
    # 65 lines doing validation, coupon lookup,
    # tax calculation, inventory checks,
    # payment gateway calls, and email sending
    ...`,
    afterCode: `def process_order(order_id, user_id, items, discount_code):
    validate_order(user_id, items)
    discount = calculate_discount(discount_code, items)
    charge_payment(user_id, items, discount)
    send_confirmation_email(user_id, order_id)`,
  },
  {
    id: "DEEP_NESTING",
    name: "Deep Control Flow Nesting",
    category: "complexity",
    severity: "high",
    confidence: "Measured",
    whatIsIt: "Nested conditional branches (if / for / while / try) exceeding 4 levels of indentation.",
    beginnerAnalogy: "Opening a box inside another box, inside another box just to find your car keys. Guard clauses let you exit immediately if you're holding the wrong box.",
    whyItHurts: "Creates the dreaded 'Arrow Anti-Pattern', drastically spikes cognitive complexity, and requires keeping multiple mental states in memory.",
    whenItsOk: "Multi-dimensional matrix traversals (e.g., 3D graphics coordinates x, y, z) where spatial nested loops are mathematically required.",
    metricRule: "AST block depth counter > 4 nested control statements.",
    beforeCode: `def verify_user(user):
    if user is not None:
        if user.is_active:
            if user.profile is not None:
                if user.profile.is_verified:
                    return allow_access()`,
    afterCode: `def verify_user(user):
    if not user or not user.is_active:
        return deny_access()
    if not user.profile or not user.profile.is_verified:
        return deny_access()
    return allow_access()`,
  },
  {
    id: "DUPLICATE_CODE",
    name: "Duplicate Code Blocks",
    category: "style",
    severity: "medium",
    confidence: "Measured",
    whatIsIt: "Identical or near-identical sequences of code repeated across multiple functions or files.",
    beginnerAnalogy: "Writing down your home address on 10 different sticky notes. When you move to a new apartment, you'll forget to update 3 of them and mail will get lost.",
    whyItHurts: "Violates DRY (Don't Repeat Yourself). Bug fixes applied to one copy are frequently forgotten in the other copies, causing regressions.",
    whenItsOk: "Test fixtures and test setup code where clarity and test independence outweigh deduplication abstraction.",
    metricRule: "Rabin-Karp token window match of length ≥ 6 tokens with 100% token sequence similarity.",
    beforeCode: `# File: cart.py
total = sum(i.price for i in items)
tax = total * 0.0825
shipping = 5.99 if total < 50 else 0

# File: invoice.py
subtotal = sum(i.price for i in items)
tax = subtotal * 0.0825
shipping = 5.99 if subtotal < 50 else 0`,
    afterCode: `# Shared helper in billing.py
def calculate_order_totals(items):
    subtotal = sum(i.price for i in items)
    tax = subtotal * 0.0825
    shipping = 5.99 if subtotal < 50 else 0
    return subtotal, tax, shipping`,
  },
  {
    id: "GOD_CLASS",
    name: "God Class / Blob",
    category: "architecture",
    severity: "critical",
    confidence: "Heuristic",
    whatIsIt: "A monolithic class that knows too much or does too much, accumulating dozens of fields and methods.",
    beginnerAnalogy: "A single employee in a company who cooks, manages payroll, repairs the plumbing, handles legal suits, and drives the delivery van. When they get sick, the entire company ceases to function.",
    whyItHurts: "Centralizes coupling, makes parallel development prone to merge conflicts, and violates the Single Responsibility Principle.",
    whenItsOk: "Certain facade classes or application coordinators that strictly delegate to underlying cohesive subsystems without business logic.",
    metricRule: "Class with > 20 methods and > 10 internal fields or > 300 total lines of code.",
    beforeCode: `class StoreManager:
    # 500 lines handling users, inventory,
    # payment gateways, database migrations,
    # and PDF invoice generation`,
    afterCode: `class StoreManager:
    def __init__(self, auth_svc, inv_svc, pay_svc):
        self.auth = auth_svc
        self.inventory = inv_svc
        self.payment = pay_svc`,
  },
  {
    id: "COMPLEX_CONDITIONAL",
    name: "Complex Boolean Conditional",
    category: "complexity",
    severity: "medium",
    confidence: "Measured",
    whatIsIt: "A single boolean expression chaining 3 or more logical operators (and, or, not).",
    beginnerAnalogy: "A store rule that says 'Discounts only apply if it's Tuesday, you wear green, your cart has 5 apples, but not if you pay cash or your name starts with B'. Nobody can remember it.",
    whyItHurts: "Very high chance of operator precedence misunderstanding (and vs or) and impossible to unit test all branch combinations easily.",
    whenItsOk: "Input validation schemas where each condition is a direct field existence check.",
    metricRule: "Count of logical operators in boolean expression AST > 2.",
    beforeCode: `if (user.age >= 18 and not user.is_suspended and (user.has_subscription or user.has_trial_token) and not user.country == 'XX'):
    grant_feature()`,
    afterCode: `def is_eligible_for_feature(user):
    is_adult = user.age >= 18
    is_in_good_standing = not user.is_suspended and user.country != 'XX'
    has_active_access = user.has_subscription or user.has_trial_token
    return is_adult and is_in_good_standing and has_active_access

if is_eligible_for_feature(user):
    grant_feature()`,
  },
  {
    id: "MAGIC_NUMBER",
    name: "Magic Number / Literal",
    category: "style",
    severity: "low",
    confidence: "Measured",
    whatIsIt: "Unexplained numeric literals directly embedded in expressions without symbolic constants.",
    beginnerAnalogy: "A recipe that says 'Bake for 86400'. You have no idea if that's seconds, minutes, or grams! Replacing it with SECONDS_IN_A_DAY = 86400 makes it crystal clear.",
    whyItHurts: "Obscures business intent, causes copy-paste discrepancies across files, and makes threshold updates risky.",
    whenItsOk: "Universal mathematical constants like 0, 1, -1, or 2 (in division / midpoint equations).",
    metricRule: "Numeric literal > 2 not assigned to an uppercase named constant.",
    beforeCode: `price = raw_amount * 1.18
if elapsed_seconds > 86400:
    archive_session()`,
    afterCode: `TAX_RATE_VAT = 0.18
SECONDS_PER_DAY = 86400

price = raw_amount * (1 + TAX_RATE_VAT)
if elapsed_seconds > SECONDS_PER_DAY:
    archive_session()`,
  },
  {
    id: "EXCESSIVE_COUPLING",
    name: "Excessive Module Coupling",
    category: "coupling",
    severity: "high",
    confidence: "Heuristic",
    whatIsIt: "A module importing or depending on too many other modules, or circular cross-dependencies.",
    beginnerAnalogy: "Plugging every appliance in your house into tangled daisy-chained power strips. Unplugging a toaster turns off the television in the bedroom.",
    whyItHurts: "Renders modules impossible to reuse independently; modifying one file triggers cascade changes across unrelated files.",
    whenItsOk: "Top-level application entrypoints (e.g. main.py) whose explicit job is to wire dependencies together.",
    metricRule: "Module import fan-out count > 8 distinct application modules or circular import detected.",
    beforeCode: `# In database.py
import models
import api_routes
import serializers
import email_sender
import auth_token`,
    afterCode: `# In database.py (Decoupled with interfaces)
from database.connection import get_session
# Pure persistence logic with zero domain or presentation imports`,
  },
  {
    id: "DEAD_CODE",
    name: "Dead / Unreachable Code",
    category: "style",
    severity: "low",
    confidence: "Measured",
    whatIsIt: "Code statements that can never be executed or functions that are never called anywhere in the project.",
    beginnerAnalogy: "Carrying expired coupons from 1999 inside your wallet. They take up space and clutter your mind every time you look for your card.",
    whyItHurts: "Misleads developers reading the code into thinking the behavior is active, wastes test execution time, and increases maintenance surface.",
    whenItsOk: "Debugging utilities or upcoming feature hooks explicitly gated behind runtime feature flags.",
    metricRule: "AST statements located after return, break, continue, or raise.",
    beforeCode: `def calculate_fee(amount):
    return amount * 0.05
    print("Fee calculated!")  # Unreachable!
    log_fee_metric(amount)    # Unreachable!`,
    afterCode: `def calculate_fee(amount):
    log_fee_metric(amount)
    return amount * 0.05`,
  },
  {
    id: "LONG_PARAMETER_LIST",
    name: "Long Parameter List",
    category: "complexity",
    severity: "medium",
    confidence: "Measured",
    whatIsIt: "A function signature accepting more than 5 positional arguments.",
    beginnerAnalogy: "Carrying 8 loose apples, 4 oranges, and 3 milk jugs in your bare hands instead of putting them into a grocery bag.",
    whyItHurts: "Callers easily mix up parameter order (especially with adjacent strings or numbers), and signatures become brittle when requirements change.",
    whenItsOk: "Internal machine-learning model estimators or mathematical formulas with standard scientific variable inputs.",
    metricRule: "Function parameter count > 5 arguments.",
    beforeCode: `def create_user(first_name, last_name, email, age, street, city, state, zip_code, phone):
    ...`,
    afterCode: `from dataclasses import dataclass

@dataclass
class UserProfile:
    first_name: str
    last_name: str
    email: str
    address: Address

def create_user(profile: UserProfile):
    ...`,
  },
  {
    id: "BROAD_EXCEPT",
    name: "Broad Exception Catch",
    category: "security",
    severity: "high",
    confidence: "Measured",
    whatIsIt: "Catching base Exception or using a bare except clause without filtering specific error types.",
    beginnerAnalogy: "Hearing a smoke detector in your house and removing the 9V battery to stop the beeping instead of checking if the kitchen is on fire.",
    whyItHurts: "Accidentally suppresses critical system signals like KeyboardInterrupt, SystemExit, MemoryError, and NameError, hiding bugs.",
    whenItsOk: "Top-level background worker supervisor loop that must log unhandled crashes and restart the thread without dying.",
    metricRule: "AST ExceptHandler catching base Exception or having no specified type.",
    beforeCode: `try:
    process_payment(token)
except:
    pass  # Silently ignores syntax errors, network failures, etc.`,
    afterCode: `try:
    process_payment(token)
except PaymentGatewayError as err:
    logger.error("Payment failed gracefully: %s", err)
    notify_user("Payment could not be completed.")`,
  },
  {
    id: "GLOBAL_STATE",
    name: "Mutable Global State",
    category: "architecture",
    severity: "high",
    confidence: "Measured",
    whatIsIt: "Module-level mutable variables modified across functions via the global keyword.",
    beginnerAnalogy: "A public whiteboard in a busy hallway where anyone can erase and rewrite notes without telling anyone else. Nobody knows who wrote what.",
    whyItHurts: "Causes race conditions in multi-threaded programs, creates hidden side effects between unit tests, and breaks idempotence.",
    whenItsOk: "Read-only application configuration constants initialized strictly at startup.",
    metricRule: "Global AST statement modifying module variable inside function body.",
    beforeCode: `current_user = None

def login(user):
    global current_user
    current_user = user`,
    afterCode: `class UserSession:
    def __init__(self):
        self.current_user = None

session = UserSession()`,
  },
  {
    id: "HARDCODED_SECRET",
    name: "Hardcoded Secret / Token",
    category: "security",
    severity: "critical",
    confidence: "Measured",
    whatIsIt: "Raw cryptographic keys, API passwords, Stripe keys, or database credentials committed directly into source code.",
    beginnerAnalogy: "Writing your bank account password on the front door of your house on a bright yellow post-it note.",
    whyItHurts: "Credentials leak into git commit history, third-party mirrors, and client bundles, leading to complete infrastructure compromise.",
    whenItsOk: "Never in production code. Only dummy sandbox tokens in public unit test mocks.",
    metricRule: "High-entropy string matching private key, AWS AKIA, Stripe sk_live, or password patterns.",
    beforeCode: `DB_PASSWORD = "production_super_secret_password_123"
STRIPE_KEY = "sk_live_998877665544332211"`,
    afterCode: `import os

DB_PASSWORD = os.getenv("DB_PASSWORD", "")
STRIPE_KEY = os.getenv("STRIPE_KEY", "")`,
  },
]

export function LearnPage() {
  const [selectedPattern, setSelectedPattern] = useState<AntiPattern>(ALL_ANTI_PATTERNS[0])
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")

  const filteredPatterns = ALL_ANTI_PATTERNS.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.whatIsIt.toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchesSearch) return false
    if (categoryFilter === "all") return true
    return p.category === categoryFilter
  })

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Page Title & Glossary Highlights */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-[var(--brand-indigo)]" />
          Anti-Pattern Knowledge Base & Pedagogy
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Master the 12 planted legacy code smells, understand architectural trade-offs, and learn safe refactoring techniques.
        </p>
      </div>

      {/* Interactive Glossary Banner */}
      <Card glass className="p-4 border-token bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-[var(--brand-indigo)]" />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
            Interactive Technical Glossary (Hover for Definitions)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(GLOSSARY_TERMS).map(([term, def]) => (
            <SimpleTooltip key={term} content={def}>
              <span className="px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-[var(--bg-surface)] border border-token text-[var(--brand-indigo)] hover:border-[var(--brand-indigo)] cursor-help transition-all">
                {term}
              </span>
            </SimpleTooltip>
          ))}
        </div>
      </Card>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs text-[var(--text-primary)] flex-1 max-w-sm">
          <Search className="h-3.5 w-3.5 text-[var(--text-dim)] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by smell name or keyword..."
            className="w-full bg-transparent placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {["all", "complexity", "architecture", "security", "coupling", "style"].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-app-sm text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[var(--brand-indigo)] text-white shadow-soft"
                  : "bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Anti-Pattern List Selector */}
        <div className="lg:col-span-4 space-y-2 max-h-[750px] overflow-y-auto pr-1">
          {filteredPatterns.map((pattern) => {
            const isSelected = selectedPattern.id === pattern.id
            return (
              <Card
                key={pattern.id}
                className={`p-3.5 cursor-pointer transition-all border-token ${
                  isSelected
                    ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)] shadow-soft"
                    : "bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]"
                }`}
                onClick={() => setSelectedPattern(pattern)}
              >
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    {pattern.name}
                  </h4>
                  <Badge variant="outline" className="text-[10px] uppercase font-mono">
                    {pattern.severity}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-dim)] font-mono">
                  <span>{pattern.id}</span>
                  <span className="text-[var(--brand-teal)]">{pattern.confidence}</span>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Detailed Explanation Panel */}
        <div className="lg:col-span-8 space-y-5">
          <Card glass className="p-6 space-y-5">
            <div className="border-b border-token pb-4 flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-[var(--brand-indigo)] font-bold">
                  RULE ID: {selectedPattern.id} • {selectedPattern.confidence}
                </span>
                <h2 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
                  {selectedPattern.name}
                </h2>
                <p className="text-xs text-[var(--text-muted)] font-mono mt-1">
                  Detection Metric: {selectedPattern.metricRule}
                </p>
              </div>

              <Badge variant="brand" className="text-xs uppercase font-mono">
                {selectedPattern.severity}
              </Badge>
            </div>

            {/* Beginner Mode Analogy Box */}
            <div className="p-3.5 rounded-app-sm bg-[var(--brand-glow)] border border-[var(--brand-indigo)]/30 space-y-1">
              <span className="text-xs font-bold text-[var(--brand-indigo)] flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="h-4 w-4" />
                Beginner-First Real-World Analogy
              </span>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed italic">
                "{selectedPattern.beginnerAnalogy}"
              </p>
            </div>

            {/* What is it? */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[var(--brand-teal)]" />
                Technical Overview
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {selectedPattern.whatIsIt}
              </p>
            </div>

            {/* Why it hurts */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-[var(--severity-critical)]" />
                Why it hurts software quality
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {selectedPattern.whyItHurts}
              </p>
            </div>

            {/* When it's OK */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Check className="h-4 w-4 text-[var(--semantic-success)]" />
                When is it acceptable? (Pragmatic Trade-off)
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {selectedPattern.whenItsOk}
              </p>
            </div>

            {/* Before vs After Code Comparison */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[var(--brand-indigo)]" />
                Before vs. After Refactoring Diff
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--severity-critical)] uppercase tracking-wider flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[var(--severity-critical)]" />
                    Before (Legacy Smell)
                  </span>
                  <pre className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-muted)] overflow-x-auto whitespace-pre leading-relaxed">
                    {selectedPattern.beforeCode}
                  </pre>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--semantic-success)] uppercase tracking-wider flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[var(--semantic-success)]" />
                    After (Clean Refactor)
                  </span>
                  <pre className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-primary)] overflow-x-auto whitespace-pre leading-relaxed">
                    {selectedPattern.afterCode}
                  </pre>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
