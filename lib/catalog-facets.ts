export const facetOptions = {
  storage: ["chilled", "frozen"],
  cut: ["whole", "fillet"],
  preparation: ["hotSmoked", "coldSmoked", "dried", "salted"],
  seafood: ["shrimp", "scallop", "otherSeafood"],
} as const;
export type FacetGroup = keyof typeof facetOptions;
export type FacetValue = (typeof facetOptions)[FacetGroup][number];
export type FacetSelection = Partial<Record<FacetGroup, FacetValue[]>>;
export type ProductFacets = Partial<Record<FacetGroup, readonly FacetValue[]>>;
export const facetGroups = Object.keys(facetOptions) as FacetGroup[];

function normalized(text: string | null | undefined) {
  return (text ?? "").normalize("NFKC").toLowerCase().replace(/[-‐‑–]/g, " ").trim();
}

export function productFacets(
  product: { title: string; species?: string | null; description?: string | null },
  storage: "chilled" | "frozen" | "unspecified",
): ProductFacets {
  // Published names and descriptions provide evidence only when explicit.
  // Never interpret a stock, category or temperature as a preparation method.
  const title = normalized(product.title);
  const description = normalized(product.description);
  const names = [title, normalized(product.species)].join(" ");
  const whole = /\b(entiers?|entières?|étêtés?|whole|headless|ganz(?:er|e|es)?|ohne kopf)\b|цел(?:ая|ый|ое)\s+рыб|без головы/u.test(title)
    || /\bpoisson entier\b|\bwhole (?:headless )?fish\b|\bganzer fisch\b|целая рыба/u.test(description);
  const fillet = /\b(filets?|fillets?|fil(?:e|é)ts?|filets?)\b|филе/u.test(title);
  const explicitlyUnsmoked = /\b(?:non fum[ée]e?s?(?![\p{L}\p{N}])|not smoked|unsmoked|ungeräuchert\w*)\b|некопч[её]н/u.test(title);
  const hot = !explicitlyUnsmoked && /\b(?:fum[ée]e?s? à chaud|hot smoked|heißgeräuchert\w*|heissgeräuchert\w*)\b|горячего копчения/u.test(title);
  const cold = !explicitlyUnsmoked && /\b(?:fum[ée]e?s? à froid|cold smoked|kaltgeräuchert\w*)\b|холодного копчения/u.test(title);
  const preparation: FacetValue[] = [];
  if (hot !== cold) preparation.push(hot ? "hotSmoked" : "coldSmoked");
  if (!/(?:non séch|nicht getrocknet|not dried|невялен)/u.test(title) && /\b(?:dried|séché[es]*|getrocknet[es]*)|вялен/u.test(title)) preparation.push("dried");
  if (!/(?:non sal|nicht gesalzen|not salted|unsalted|несол)/u.test(title) && /\b(?:salted|salé[es]*|gesalzen[es]*)|сол[её]н/u.test(title)) preparation.push("salted");
  const seafood: FacetValue[] = [];
  if (/\b(?:shrimp|shrimps|prawns?|crevettes?|garnelen?|scampi)\b|кревет/u.test(names)) seafood.push("shrimp");
  if (/\b(?:scallops?|coquilles? saint jacques|saint jacques|jakobsmuscheln?)\b|гребеш/u.test(names)) seafood.push("scallop");
  if (/\b(?:mussels?|oysters?|lobsters?|crabs?|squid|octopus|moules?|huîtres?|homards?|crabes?|calamars?|poulpes?|austern?|tintenfisch|hummer|krabben|miesmuscheln?)\b|миди|устриц|лобстер|кальмар|осьминог|краб/u.test(names)) seafood.push("otherSeafood");
  return { storage: storage === "unspecified" ? [] : [storage], cut: whole === fillet ? [] : [whole ? "whole" : "fillet"], preparation, seafood };
}

export function matchesFacets(item: ProductFacets, selected: FacetSelection, ignore?: FacetGroup) {
  return facetGroups.every((group) => group === ignore || !selected[group]?.length || selected[group].some((value) => item[group]?.includes(value)));
}
