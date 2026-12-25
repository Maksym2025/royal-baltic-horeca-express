/** Local-only demo validation. There is deliberately no submit route or transport. */
export function isFictionalEmail(value: string) {
  const normalized = value.trim().toLowerCase();
  if (normalized.length > 160 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(normalized)) return false;
  const domain = normalized.slice(normalized.lastIndexOf('@') + 1);
  return ['example.com','example.net','example.org'].includes(domain) || domain.endsWith('.example') || domain.endsWith('.invalid');
}
export function validDemoText(name: string, message: string) {
  return name.trim().length >= 2 && name.trim().length <= 100 && message.trim().length >= 5 && message.trim().length <= 1200;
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
