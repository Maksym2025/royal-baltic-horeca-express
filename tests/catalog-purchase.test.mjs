import test from "node:test";
import assert from "node:assert/strict";
import { catalogCartonLimit, catalogTemperature, clampCartons, countryOfOrigin, palletCartons } from "../lib/catalog-purchase.ts";
import { kilograms, remainingCartons } from "../lib/cart-math.ts";

test("18 saleable boxes minus basket; whole cartons, net unit price", () => {
  const boxPrice=8320, kg=kilograms("8 kg"), limit=catalogCartonLimit(18,boxPrice,"in_stock");
  assert.equal(kg,8);
  assert.equal(remainingCartons(limit,3),15);
  assert.equal(clampCartons(20,1,limit),18);
  assert.equal(clampCartons(0,1,limit),1);
  assert.equal(clampCartons(2.4,1,limit),2);
  assert.equal(18*kg,144);
  assert.equal(18*boxPrice,149760);
});
test("no purchase with price on request or explicit outage", () => {
  assert.equal(catalogCartonLimit(18,0,"in_stock"),0);
  assert.equal(catalogCartonLimit(18,8320,"out_of_stock"),0);
  assert.equal(catalogCartonLimit(0,8320,"in_stock"),0);
  assert.equal(clampCartons(18,1,0),0);
});
test("only explicit facts; no invented country, temperature, or pallet count", () => {
  assert.equal(catalogTemperature("−18 °C"),"−18 °C");
  assert.equal(catalogTemperature("0–+2°C"),"0–+2 °C");
  assert.equal(catalogTemperature("chilled"),null);
  assert.equal(palletCartons(96),96);
  assert.equal(palletCartons(9.6),null);
  assert.equal(palletCartons(null),null);
  assert.equal(countryOfOrigin("NO","ru"),"Норвегия");
  assert.equal(countryOfOrigin(null,"ru"),null);
});
