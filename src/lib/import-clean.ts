/**
 * Cleaning rules for imported lead lists (runs in the browser, no upload needed).
 * The backend can reuse the same rules when it gets an import API.
 */
export const importFields = ["company", "contactName", "phone", "email", "website", "city", "industry", "notes", "value"] as const;
export type ImportField = (typeof importFields)[number];

/** Header names we recognise, in English and Arabic (lower-case, no spaces) */
const synonyms: Record<ImportField, string[]> = {
  company: ["company", "name", "businessname", "business", "title", "placename", "companyname", "الشركة", "اسمالشركة", "الاسم", "اسمالنشاط", "النشاط", "المكان"],
  contactName: ["contact", "contactname", "owner", "person", "fullname", "جهةالاتصال", "اسمالمسؤول", "المسؤول", "الشخص"],
  phone: ["phone", "phonenumber", "mobile", "tel", "telephone", "whatsapp", "number", "الهاتف", "رقمالهاتف", "الموبايل", "رقم", "تليفون", "واتساب"],
  email: ["email", "e-mail", "mail", "emailaddress", "البريد", "البريدالإلكتروني", "ايميل", "إيميل"],
  website: ["website", "site", "url", "web", "link", "domain", "الموقع", "الموقعالإلكتروني", "رابط"],
  city: ["city", "address", "location", "area", "governorate", "region", "fulladdress", "المدينة", "العنوان", "المنطقة", "المحافظة"],
  industry: ["category", "industry", "type", "sector", "maincategory", "المجال", "التصنيف", "النوع", "القطاع"],
  notes: ["notes", "rating", "reviews", "description", "comment", "ملاحظات", "التقييم", "المراجعات", "الوصف"],
  value: ["value", "budget", "amount", "dealvalue", "القيمة", "الميزانية"],
};
const key = (s: string) => s.toLowerCase().replace(/[\s_\-.:()]/g, "");

export function guessField(header: string): ImportField | null {
  const k = key(header);
  if (!k) return null;
  for (const f of importFields) if (synonyms[f].includes(k)) return f;
  for (const f of importFields) if (synonyms[f].some((s) => s.length > 3 && k.includes(s))) return f;
  return null;
}

/** Known spellings -> one city name */
const cityMap: [RegExp, string][] = [
  [/new\s*cairo|القاهرة\s*الجديدة|التجمع/i, "New Cairo"],
  [/6(th)?\s*(of)?\s*october|october|أكتوبر|اكتوبر/i, "6th of October"],
  [/sheikh\s*zayed|zayed|الشيخ\s*زايد|زايد/i, "Sheikh Zayed"],
  [/alex|الإسكندرية|الاسكندرية|اسكندرية/i, "Alexandria"],
  [/giza|الجيزة|جيزة|dokki|الدقي|mohandessin|المهندسين|haram|الهرم/i, "Giza"],
  [/mansoura|المنصورة/i, "Mansoura"],
  [/tanta|طنطا/i, "Tanta"],
  [/cairo|القاهرة|maadi|المعادي|nasr\s*city|مدينة\s*نصر|heliopolis|مصر\s*الجديدة|zamalek|الزمالك|downtown|وسط\s*البلد/i, "Cairo"],
];
export function normalizeCity(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  for (const [re, name] of cityMap) if (re.test(v)) return name;
  // "12 Street, Area, City, Egypt": keep the part before the country
  const parts = v.split(/[,،]/).map((p) => p.trim()).filter(Boolean).filter((p) => !/^(egypt|مصر)$/i.test(p));
  return parts[parts.length - 1] ?? v;
}

/** Egyptian mobile -> "+20 1X XXXX XXXX". Returns null when it can't be a valid mobile. */
export function normalizePhone(raw: string): string | null {
  // Arabic-Indic digits to 0-9
  let d = raw.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^\d]/g, "");
  if (d.startsWith("0020")) d = d.slice(4);
  else if (d.startsWith("20") && d.length === 12) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (/^1[0125]\d{8}$/.test(d)) return `+20 ${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`;
  // Landlines (02 xxxx xxxx etc.)
  if (/^[2-9]\d{7,8}$/.test(d)) return `+20 ${d}`;
  return null;
}
export const phoneDigits = (p: string) => p.replace(/\D/g, "").replace(/^20/, "").replace(/^0/, "");

export const cleanWebsite = (raw: string) =>
  raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[?#].*$/, "").replace(/\/$/, "");

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export const squash = (v: string) => v.replace(/\s+/g, " ").trim();
