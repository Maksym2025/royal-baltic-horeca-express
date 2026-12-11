import { SandboxError, type Order } from "./model";
import { invoiceReferenceFormat } from "./revolut";

const pdfText = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, char => "\\" + char);
const euros = (n: number) => (n / 100).toFixed(2) + " EUR";

/** Single-page, text-only synthetic PDF. No embedded scripts, forms, QR or banking data. */
export function testProFormaPdf(order: Order) {
  if (order.paymentMethod !== "sepa_invoice" || !order.invoiceReference ||
      !invoiceReferenceFormat.test(order.invoiceReference)) throw new SandboxError(404, "INVOICE_NOT_FOUND");
  const lines = [
    "Royal Baltic / HoReCa Express Sandbox",
    "TEST - PRO FORMA - NE PAS PAYER",
    "DOCUMENT DE DEMONSTRATION. AUCUNE VALEUR COMPTABLE.",
    "Reference de test: " + order.invoiceReference,
    "Date UTC: " + new Date(order.createdAt).toISOString(),
    "",
    "Acheteur: Restaurant de demonstration (identite fictive)",
    "",
    ...order.lines.map(line => line.quantity + " carton(s) | " + line.title.slice(0, 60) +
      " | " + euros(line.unitAmount) + " | " + euros(line.quantity * line.unitAmount)),
    "",
    order.delivery.label.slice(0, 60) + " | " + euros(order.delivery.amount),
    "TOTAL DE TEST: " + euros(order.totalAmount),
    "",
    "Aucun virement reel. Aucun IBAN ou code de paiement.",
    "Aucune livraison ou liberation automatique.",
  ];
  const stream = "BT\n/F1 11 Tf\n52 777 Td\n16 TL\n" + lines.map((s, i) => (i ? "T* " : "") +
    "(" + pdfText(s) + ") Tj").join("\n") + "\nET\n";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + Buffer.byteLength(stream, "ascii") + " >>\nstream\n" + stream + "endstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objs.forEach((value, i) => {
    offsets.push(Buffer.byteLength(pdf, "ascii"));
    pdf += (i + 1) + " 0 obj\n" + value + "\nendobj\n";
  });
  const start = Buffer.byteLength(pdf, "ascii");
  pdf += "xref\n0 6\n0000000000 65535 f \n" +
    offsets.slice(1).map(offset => String(offset).padStart(10, "0") + " 00000 n \n").join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF\n";
  return new Uint8Array(Buffer.from(pdf, "ascii"));
}