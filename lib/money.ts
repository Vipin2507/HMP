const groupingFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function assertPaise(paise: number): void {
  if (!Number.isInteger(paise)) {
    throw new Error("Money must be an integer number of paise");
  }
}

export function formatIndianGroupedInteger(value: number): string {
  if (!Number.isInteger(value)) {
    throw new Error("Grouped integer must be an integer");
  }
  return groupingFormatter.format(value);
}

export function formatPaise(paise: number): string {
  assertPaise(paise);
  const remainder = Math.abs(paise) % 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: remainder === 0 ? 0 : 2,
    maximumFractionDigits: remainder === 0 ? 0 : 2,
  }).format(paise / 100);
}

export type ParsedAmount = {
  paise: number;
  display: string;
};

const AMOUNT_PATTERN = /^\d+(\.\d{0,2})?$/;

export function parseRupeeInput(raw: string): ParsedAmount | null {
  const cleaned = raw.replace(/[₹,\s]/g, "");
  if (cleaned === "") {
    return { paise: 0, display: "" };
  }
  if (cleaned === ".") {
    return { paise: 0, display: "0." };
  }
  if (!AMOUNT_PATTERN.test(cleaned)) {
    return null;
  }
  const hasDecimal = cleaned.includes(".");
  const [rupeePart, paisePart = ""] = cleaned.split(".");
  const rupees = Number.parseInt(rupeePart === "" ? "0" : rupeePart, 10);
  if (!Number.isSafeInteger(rupees)) {
    return null;
  }
  const paiseDigits = paisePart.padEnd(2, "0");
  const paise =
    rupees * 100 + (hasDecimal ? Number.parseInt(paiseDigits || "0", 10) : 0);
  if (!Number.isSafeInteger(paise)) {
    return null;
  }
  const grouped = formatIndianGroupedInteger(rupees);
  const display = hasDecimal ? `${grouped}.${paisePart}` : grouped;
  return { paise, display };
}

export function paiseToRupeeInput(paise: number): string {
  assertPaise(paise);
  if (paise === 0) {
    return "";
  }
  const rupees = Math.trunc(Math.abs(paise) / 100);
  const remainder = Math.abs(paise) % 100;
  const grouped = formatIndianGroupedInteger(rupees);
  if (remainder === 0) {
    return grouped;
  }
  return `${grouped}.${remainder.toString().padStart(2, "0")}`;
}
