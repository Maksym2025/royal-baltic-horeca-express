import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";
import { facetOptions, productFacets, matchesFacets } from "../lib/catalog-facets.ts";

test("explicit preparation and form are independent of storage", () => {
  const x = productFacets({ title: "Filet de truite fumée à froid" }, "chilled");
  deepEqual(x.cut, ["fillet"]);
  deepEqual(x.preparation, ["coldSmoked"]);
  deepEqual(x.storage, ["chilled"]);
  equal(matchesFacets(x, {cut: ["fillet"], preparation: ["coldSmoked", "hotSmoked"], storage: ["chilled"]}), true);
  equal(matchesFacets(x, {cut: ["whole"], preparation: ["coldSmoked"]}), false);
  equal(matchesFacets(x, {cut: ["whole"], preparation: ["coldSmoked"]}, "cut"), true);
});

test("generic, contradictory and unsmoked descriptions do not assign a smoke method", () => {
  for (const product of [
    { title: "Lanières de saumon fumées" },
    { title: "Saumon non fumé", description: "Equivalent to cold-smoked cuts" },
    { title: "Fumé à chaud ou fumé à froid" },
  ]) deepEqual(productFacets(product, "unspecified").preparation, []);
  deepEqual(productFacets({title:"Saumon fumé à chaud"}, "unspecified").preparation, ["hotSmoked"]);
});

test("only explicit whole form and seafood type are classified", () => {
  deepEqual(productFacets({title:"Saumon coho étêté, 6–9 lb",description:"Poisson entier étêté."}, "chilled").cut, ["whole"]);
  deepEqual(productFacets({title:"Salmon fillet or whole fish"}, "unspecified").cut, []);
  deepEqual(productFacets({title:"Têtes de saumon, 400 g"}, "chilled").cut, []);
  deepEqual(productFacets({title:"Crevettes Black Tiger"}, "frozen").seafood, ["shrimp"]);
  deepEqual(productFacets({title:"Noix de Saint-Jacques"}, "chilled").seafood, ["scallop"]);
  deepEqual(productFacets({title:"Fish assortment"}, "unspecified").seafood, []);
  deepEqual(facetOptions.storage, ["chilled","frozen"]);
});
