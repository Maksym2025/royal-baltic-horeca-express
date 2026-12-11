import { z } from "zod";

export class SandboxError extends Error {
  constructor(public readonly status: number, public readonly code: string) { super(code); }
}

const id = z.string().regex(/^[a-z][a-z0-9-]{0,40}$/);
const buyerText = (max: number) => z.string().trim().min(2).max(max);
export const uuid = z.string().uuid();
const syntheticEmail = z.string().trim().email().max(160).regex(/@([a-z0-9-]+\.)*(example\.test|example\.invalid|example\.example)$/i);
export const checkoutInput = z.object({
  attemptId: uuid,
  deliveryId: id,
  paymentMethod: z.enum(["stripe_card", "sepa_invoice"]).default("stripe_card"),
  items: z.array(z.object({ productId: id, quantity: z.number().int().min(1).max(50) }).strict()).min(1).max(10),
  buyer: z.object({ company: buyerText(120), contactName: buyerText(100), email: syntheticEmail, address: buyerText(250),
    country: z.enum(["FR","DE","AT","CH"]).optional(), vatNumber: z.string().regex(/^TEST-(FR|DE|AT|CH)-[0-9]{1,12}$/).optional() }).strict(),
}).strict().refine(value => new Set(value.items.map(x => x.productId)).size === value.items.length, {
  message: "Duplicate product",
}).refine(value => !value.buyer.vatNumber || value.buyer.vatNumber.split("-")[1] === value.buyer.country,
  { message: "Use a synthetic VAT number for the selected country" });
export type CheckoutInput = z.infer<typeof checkoutInput>;
export type PaymentMethod = "stripe_card" | "sepa_invoice";
export type OrderStatus = "awaiting_bank_transfer" | "partially_paid" | "bank_reconciliation" | "pending" | "paid" | "expired" | "stock_unavailable" | "partially_refunded" | "refunded";
export type Product = { id: string; title: string; boxLabel: string; unitAmount: number; stock: number; minBoxes: number };
export type Delivery = { id: string; label: string; amount: number };
export type QuoteLine = { productId: string; title: string; quantity: number; unitAmount: number };
export type Order = { attemptId: string; ownerHash: string; requestHash: string; lines: QuoteLine[];
  delivery: Delivery; totalAmount: number; currency: "eur"; status: OrderStatus; checkoutUrl: string | null;
  stripeSession: string | null; stripePayment: string | null; reserved: boolean; refundedAmount: number;
  paymentMethod: PaymentMethod; invoiceReference: string | null; receivedAmount: number; createdAt: Date };
export type StripeEvent = { id: string; type: string; livemode: false; created?: number; data: { object: Record<string, unknown> } };

export function quote(input: CheckoutInput, products: Product[], delivery: Delivery) {
  const productMap = new Map(products.map(product => [product.id, product]));
  const lines = [...input.items].sort((a,b) => a.productId.localeCompare(b.productId)).map(item => {
    const p = productMap.get(item.productId);
    if (!p || item.quantity > p.stock) throw new SandboxError(409, "OUT_OF_STOCK");
    if (item.quantity < p.minBoxes) throw new SandboxError(400, "MINIMUM_BOXES");
    return { productId: p.id, title: p.title, unitAmount: p.unitAmount, quantity: item.quantity };
  });
  const totalAmount = lines.reduce((sum, line) => sum + line.quantity * line.unitAmount, delivery.amount);
  if (!Number.isSafeInteger(totalAmount) || totalAmount < 50 || totalAmount > 99_999_999) {
    throw new SandboxError(400, "INVALID_AMOUNT");
  }
  return { lines, totalAmount, currency: "eur" as const };
}