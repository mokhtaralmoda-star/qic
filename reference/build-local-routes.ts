import fs from "node:fs";
import path from "node:path";
import { localProducts } from "../client/src/lib/local-pages";

const root = path.resolve(import.meta.dirname, "..");
const routes: { path: string; title: string }[] = [
  { path: "/", title: "قطر للتأمين — الرئيسية" },
];
for (const locale of ["ar", "en"] as const) {
  const ar = locale === "ar";
  routes.push({ path: `/${locale}`, title: ar ? "الرئيسية" : "Homepage" });
  for (const product of localProducts) {
    routes.push({
      path: `/${locale}/${product.route}`,
      title: product.title[locale],
    });
    for (const [step, label] of [
      ["1", ar ? "اختيار عينة" : "Sample selection"],
      ["2", ar ? "خيارات التغطية" : "Coverage options"],
      ["3", ar ? "المراجعة" : "Review"],
      ["complete", ar ? "إنهاء العرض" : "Demo complete"],
    ]) {
      routes.push({
        path: `/${locale}/${product.route}/demo/${step}`,
        title: `${product.title[locale]} — ${label}`,
      });
    }
  }
  for (const [route, title] of [
    [
      "insurance-renewal",
      ar ? "تجديد التأمين — عرض تجريبي" : "Renew policy — demo",
    ],
    ["claims", ar ? "المطالبات — عرض تجريبي" : "Claims — demo"],
    ["insurance-claim/travel", ar ? "مطالبات السفر — عرض تجريبي" : "Travel claims — demo"],
    [
      "claims/demo/review",
      ar ? "مراجعة المطالبة التجريبية" : "Demo claim review",
    ],
    ["claims/demo/complete", ar ? "إنهاء عرض المطالبة" : "Claim demo complete"],
    ["account/login", ar ? "توضيح تسجيل الدخول" : "Sign-in information"],
    ["contacts", ar ? "تواصل معنا" : "Contact us"],
  ])
    routes.push({ path: `/${locale}/${route}`, title });
}
routes.push(
  { path: "/ar/claims/:type", title: "مطالبة تجريبية" },
  { path: "/en/claims/:type", title: "Demo claim type" }
);
fs.writeFileSync(
  path.join(root, "client/public/manus-routes.json"),
  JSON.stringify({ routes }, null, 2) + "\n"
);
console.log(`Declared ${routes.length} local page and demo-step routes.`);
