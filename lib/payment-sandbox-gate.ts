export const paymentSandboxBranch = "feature/p5-payment-sandbox";
export function paymentSandboxBranchContext(env = process.env) {
  return env.VERCEL_GIT_COMMIT_REF === paymentSandboxBranch;
}
export function paymentSandboxEnabled(env = process.env) {
  return env.VERCEL_ENV === "preview" && paymentSandboxBranchContext(env) &&
    env.HORECA_PAYMENT_SANDBOX === "1";
}
export function paymentSandboxPath(path: string) {
  return path === "/payment-sandbox" || path.startsWith("/payment-sandbox/") ||
    path === "/api/payment-sandbox" || path.startsWith("/api/payment-sandbox/");
}
export function allowedPaymentSandboxRequest(path: string, method: string) {
  return (method === "GET" || method === "HEAD") && path === "/payment-sandbox" ||
    method === "GET" && ["/api/payment-sandbox/catalog", "/api/payment-sandbox/status", "/api/payment-sandbox/invoice"].includes(path) ||
    method === "POST" && ["/api/payment-sandbox/checkout", "/api/payment-sandbox/webhook", "/api/payment-sandbox/revolut-webhook"].includes(path);
}