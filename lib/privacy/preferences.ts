export const PREFERENCES_KEY = "rb-horeca-privacy";
const VERSION = 1;
const MAX_AGE = 180 * 24 * 60 * 60 * 1_000;

export function readPreferences(raw: string | null, ids: readonly string[], now = Date.now()): readonly string[] | null {
  if (!raw || ids.length === 0) return null;
  try {
    const record = JSON.parse(raw);
    if (!record || record.version !== VERSION ||
        !Number.isSafeInteger(record.expires) || record.expires <= now || record.expires > now + MAX_AGE ||
        !Array.isArray(record.ids) || record.ids.length !== ids.length ||
        !ids.every(id => record.ids.includes(id)) ||
        !Array.isArray(record.grants) ||
        !record.grants.every((id: unknown) => typeof id === "string" && ids.includes(id))) return null;
    return record.grants;
  } catch {
    return null;
  }
}

export function serializePreferences(ids: readonly string[], grants: readonly string[], now = Date.now()) {
  return JSON.stringify({
    version: VERSION,
    expires: now + MAX_AGE,
    ids,
    grants: ids.filter(id => grants.includes(id)),
  });
}
