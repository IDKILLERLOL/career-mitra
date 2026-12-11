export const TRANSACTION_CATEGORIES = [
  "Food",
  "Rent",
  "Utilities",
  "Transport",
  "Shopping",
  "Healthcare",
  "Entertainment",
  "Subscriptions",
  "EMI",
  "Salary",
  "Investments",
  "Other",
];

const KEYWORD_CATEGORY_MAP = [
  { category: "Food", keywords: ["swiggy", "zomato", "grocery", "groceries", "freshmart", "restaurant", "cafe", "blinkit", "zepto", "bigbasket", "food"] },
  { category: "Rent", keywords: ["rent", "landlord", "nobroker", "society"] },
  { category: "Utilities", keywords: ["electricity", "broadband", "wifi", "water", "gas", "bill", "airtel", "jio", "bescom", "recharge"] },
  { category: "Transport", keywords: ["uber", "ola", "metro", "rapido", "petrol", "fuel", "irctc", "flight", "bus", "commute"] },
  { category: "Shopping", keywords: ["amazon", "flipkart", "myntra", "ajio", "mall", "store", "shopping"] },
  { category: "Healthcare", keywords: ["pharmacy", "apollo", "pharmeasy", "1mg", "hospital", "clinic", "doctor", "medical"] },
  { category: "Entertainment", keywords: ["netflix", "spotify", "bookmyshow", "cinema", "movie", "prime", "hotstar", "game"] },
  { category: "Subscriptions", keywords: ["subscription", "icloud", "youtube", "notion", "chatgpt", "membership"] },
  { category: "EMI", keywords: ["emi", "loan", "bajaj", "hdfc loan", "installment"] },
  { category: "Salary", keywords: ["salary", "payroll", "stipend", "freelance", "payout"] },
  { category: "Investments", keywords: ["zerodha", "groww", "sip", "mutual fund", "ppf", "nps", "fd", "stocks"] },
];

export function autoCategorize(description = "", type = "expense") {
  const lower = String(description).toLowerCase();
  if (type === "income") {
    if (lower.includes("dividend") || lower.includes("interest") || lower.includes("return")) {
      return "Investments";
    }
    return "Salary";
  }
  for (const entry of KEYWORD_CATEGORY_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.category;
    }
  }
  return "Other";
}

export function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(Number(amount) || 0));
}

export function formatDateLabel(dateStr) {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getMonthKey(dateStr) {
  if (!dateStr || dateStr.length < 7) return "";
  return dateStr.slice(0, 7);
}
