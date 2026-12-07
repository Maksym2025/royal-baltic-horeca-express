import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";
import { defaultDeliveryCountry, deliveryCountries, parseDeliveryCountry } from "../lib/delivery-country.ts";

test("the delivery selector offers only the four HoReCa markets", () => {
  deepEqual(deliveryCountries, ["FR", "DE", "AT", "CH"]);
  for (const country of deliveryCountries) equal(parseDeliveryCountry(country), country);
});

test("a missing or unsupported country falls back to France", () => {
  for (const input of [null, undefined, "", "UA", "DE,CH", " <script> "]) {
    equal(parseDeliveryCountry(input), defaultDeliveryCountry);
  }
});
