/** User-initiated mail drafts only. Never send or store information on the website. */
export const salesEmail = 'sale@royal-baltic.com';
export function isContactEmail(value: string) {
  const normalized = value.trim();
  return normalized.length <= 160 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(normalized);
}
export function validContactText(name: string, message: string) {
  return !/[\r\n\u0000-\u001f]/.test(name) && name.trim().length >= 2 && name.trim().length <= 100 && message.trim().length >= 5 && message.trim().length <= 1200;
}
/** Fixed recipient; all subject/body data percent encoded, never user-supplied headers. */
export function salesMailDraft(subject: string, lines: string[]) {
  try {
    const href = `mailto:${salesEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`;
    return href.length <= 8000 ? href : null;
  } catch { return null; }
}

// Exact hrefs published in the company's official site, checked 2026-12-25.
// WhatsApp is the public direct link; it does not represent a Meta/WaCRM API connection.
export const socialChannels: ReadonlyArray<{key:'instagram'|'telegram'|'facebook'|'youtube'|'whatsapp'; name:string; href:string|null}> = [
  { key: 'instagram', name: 'Instagram', href: 'https://www.instagram.com/royalbaltic.eu' },
  { key: 'telegram', name: 'Telegram', href: 'https://t.me/royalbalticfish' },
  { key: 'facebook', name: 'Facebook', href: 'https://www.facebook.com/royalbaltic.eu' },
  { key: 'youtube', name: 'YouTube', href: 'https://youtube.com/@Royal-Baltic' },
  { key: 'whatsapp', name: 'WhatsApp Business', href: 'https://wa.me/37255570029' },
] as const;
