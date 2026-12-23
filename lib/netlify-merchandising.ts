import { z } from "zod";
import { carton, type Offer } from "./express-offers";
import { initial } from "./server/rehearsal-catalog";
export const fixtureIds = initial.map(p => p.id);
const productId = z.string().refine(id => fixtureIds.includes(id) || /^item-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id));
const priceCents = z.number().int().min(0).max(1000000);
const shotData = z.strictObject({file:z.string().refine(file=>initial.some(p=>p.photo===file) || /^media-[0-9a-f]{32}$/.test(file) || /^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]{15,136528}$/.test(file)),x:z.number().min(-50).max(50),y:z.number().min(-50).max(50),scale:z.number().min(50).max(300),fit:z.boolean()});
const translation = z.strictObject({name:z.string().trim().min(1).max(120),description:z.string().max(900)});
export const editorData = z.strictObject({
  gallery:z.array(shotData).min(1).max(5), translations:z.record(z.enum(["ru","fr","en","de","ar"]),translation),
  sku:z.string().regex(/^[A-Za-z0-9_-]{1,36}$/), group:z.number().int().min(1).max(4), kg:z.number().positive().max(500).multipleOf(.001), minimum:z.number().int().min(1).max(1000).optional(),
  cold:z.union([z.literal(0),z.literal(1)]), temp:z.string().max(35), status:z.enum(["in_stock","out_of_stock","expected","withdrawn"]),
  weekly:z.boolean().optional(), chef:z.boolean().optional(), categoryOnly:z.boolean().optional(), position:z.number().int().min(1).max(9999).optional(), until:z.string().date().optional(),
  previous:z.number().int().positive().max(10000000).optional(),
  species:z.string().max(100).optional(), origin:z.string().max(120).optional(), size:z.string().max(80).optional(), allergens:z.string().max(150).optional(),
  method:z.enum(["wild","farm"]).optional(), process:z.enum(["salt","coldSmoke","hotSmoke","plain"]).optional(), expiry:z.number().int().min(1).max(3650).optional(),
});
const optionalEditor = editorData.nullable().optional();
export const publicRows = z.array(z.strictObject({ product_id: productId, price_kg_cents: priceCents, available: z.boolean(), editor:optionalEditor })).max(100);
export const ownerRows = z.array(z.strictObject({ product_id: productId, price_kg_cents: priceCents, editor:optionalEditor, display_stock: z.number().int().min(0).max(10000), version: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) })).max(100);
export const editInput = z.strictObject({ id: productId, price: z.string().regex(/^\d{1,5}(?:[.,]\d{1,2})?$/), stock: z.string().regex(/^\d{1,5}$/), version: z.string().regex(/^\d{1,16}$/) }).transform(v => ({ p_id: v.id, p_price_kg_cents: Math.round(Number(v.price.replace(",", ".")) * 100), p_display_stock: Number(v.stock), p_expected_version: Number(v.version) })).refine(v => v.p_price_kg_cents <= 1000000 && v.p_display_stock <= 10000 && Number.isSafeInteger(v.p_expected_version));
function makeOffers(data: unknown, owner = false):Offer[] {
  const values = owner ? ownerRows.parse(data) : publicRows.parse(data);
  const known = new Map(initial.map(p=>[p.id,p]));
  const ids = [...new Set([...known.keys(),...values.map(v=>v.product_id)])];
  return ids.flatMap(id=>{
    const row=values.find(v=>v.product_id===id);
    const base=known.get(id);
    const editor=row?.editor;
    if(!base && !editor) return [];
    const unit=row?.price_kg_cents || undefined;
    const kg=editor?.kg??base?.kg??1;
    const status=editor?.status==="withdrawn" || editor?.status==="expected" ? editor.status
      : ((row && ("available" in row ? row.available : row.display_stock>0)) && editor?.status!=="out_of_stock" ? "in_stock" : "out_of_stock");
    if(!owner && status==="withdrawn") return [];
    const offer:Offer={...base,...editor,...(!base && editor ? {name:editor.translations.ru?.name,description:editor.translations.ru?.description}:{}),id,kg,group:editor?.group??base?.group??1,cold:editor?.cold??base?.cold??0,temp:editor?.temp??base?.temp??"",
      photo:editor?.gallery[0].file.startsWith("data:") ? (base?.photo??"") : editor?.gallery[0].file??base?.photo??"",stock:owner&&row&&"display_stock" in row?row.display_stock:0,status,
      cents:unit?carton(unit,kg):0,unit,previous:editor?.previous};
    return [offer];
  });
}
export function merchandisingOffers(data: unknown = []) {return makeOffers(data);}
export function ownerEditorOffers(data:unknown):{rows:Offer[],versions:Record<string,number>} {
  const values=ownerRows.parse(data);
  return {rows:makeOffers(values,true),versions:Object.fromEntries(values.map(v=>[v.product_id,v.version]))};
}
