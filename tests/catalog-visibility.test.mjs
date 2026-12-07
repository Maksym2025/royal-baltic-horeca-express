import { test } from "node:test";
import { equal } from "node:assert/strict";
import { isShowcaseProduct } from "../lib/catalog-visibility.ts";

test("explicit internal fixture names do not appear in the public catalog", () => {
  equal(isShowcaseProduct({title:"[TEST / PACK UNKNOWN / NOT FOR SALE] Fillet, IVP"}), false);
  equal(isShowcaseProduct({title:" [Test] Frozen fillet"}), false);
  equal(isShowcaseProduct({title:"[NOT FOR SALE] Frozen fillet"}), false);
});

test("customer goods remain visible, including products without prices or stock", () => {
  equal(isShowcaseProduct({title:"Cold-smoked trout trimmings", stock:0, priceNetto:0}), true);
  equal(isShowcaseProduct({title:"Tasting test selection"}), true);
});
