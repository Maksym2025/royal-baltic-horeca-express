export const deliveryCountries = ["FR", "DE", "AT", "CH"] as const;
export type DeliveryCountry = (typeof deliveryCountries)[number];
export const defaultDeliveryCountry: DeliveryCountry = "FR";

export function parseDeliveryCountry(value: unknown): DeliveryCountry {
  return deliveryCountries.find((country) => country === value) ?? defaultDeliveryCountry;
}
