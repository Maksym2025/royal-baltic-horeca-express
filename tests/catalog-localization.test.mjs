import test from "node:test";
import assert from "node:assert/strict";
import { catalogCollectionLabels } from "../lib/i18n/catalog-collections.ts";
import { matchesCatalogCategory, matchesCatalogQuery } from "../lib/catalog-facets.ts";

const trout = {
  title: "Parures de truite fumée à froid",
  category: "Truite",
  species: "Truite",
  translations: {
    fr: { title: "Parures de truite fumée à froid" },
    en: { title: "Cold-smoked trout trimmings" },
    ru: { title: "Обрезь форели холодного копчения" },
  },
};
test("searches all published translations without changing meaning on language switch", () => {
  for (const q of ["fumee", "cold smoked", "копчения"]) assert.ok(matchesCatalogQuery(trout, q));
  assert.equal(matchesCatalogQuery(trout, "surgelé"), false);
});
test("same canonical collection matches French or English records, and links stay backward-compatible", () => {
  assert.ok(matchesCatalogCategory({title:"Saumon coho",category:"Saumon"}, "salmon"));
  assert.ok(matchesCatalogCategory({title:"Crevettes surgelées",category:"Crustacés"}, "seafood"));
  assert.ok(matchesCatalogCategory({title:"Filet de sandre",category:"Poissons"}, "whitefish"));
  assert.ok(matchesCatalogCategory({title:"Œufs de saumon",category:"Salmon"}, "roe"));
  assert.equal(matchesCatalogCategory({title:"Œufs de saumon",category:"Salmon"}, "salmon"), false);
  assert.ok(matchesCatalogCategory(trout, "Truite"));
  assert.equal(matchesCatalogCategory(trout, "seafood"), false);
});
test("canonical menu labels are localized rather than echoing the API labels", () => {
  assert.equal(catalogCollectionLabels.ru.seafood, "Морепродукты");
  assert.equal(catalogCollectionLabels.de.whitefish, "Weißfisch");
  assert.equal(catalogCollectionLabels.fr.roe, "Œufs de poisson");
});
