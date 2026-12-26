import type { Currency, PaymentMethod } from "../types";
export const brand = {
  name: process.env.EXPO_PUBLIC_APP_NAME || "InvoiceFlow",
  tagline: "Good work deserves to get paid.",
  support: "flamiva@everstoneenterprises.co.in",
  invoicePrefix: "INV-",
  defaultCurrency: (process.env.EXPO_PUBLIC_DEFAULT_CURRENCY ||
    "INR") as Currency,
};
export const currencies: Currency[] = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AUD",
  "CAD",
];
export const paymentMethods: PaymentMethod[] = [
  "Bank Transfer",
  "UPI",
  "Credit Card",
  "Debit Card",
  "Cash",
  "PayPal",
  "Stripe",
  "Other",
];
export const categories = [
  "Software",
  "Marketing",
  "Travel",
  "Office",
  "Utilities",
  "Contractors",
  "Equipment",
  "Subscriptions",
  "Other",
];
export const mockMode = process.env.EXPO_PUBLIC_USE_MOCK_DATA !== "false";
