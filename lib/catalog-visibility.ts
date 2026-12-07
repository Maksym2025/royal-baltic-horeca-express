/** Keep operator fixtures in CRM without presenting them as customer catalog products. */
export function isShowcaseProduct(row: { title: string }): boolean {
  const title = row.title.trim();
  return !/^\[TEST(?:\s|\/|\])/i.test(title) && !/^\[[^\]]*\bNOT FOR SALE\b[^\]]*\]/i.test(title);
}
