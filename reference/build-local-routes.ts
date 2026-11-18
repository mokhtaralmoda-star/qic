import fs from "node:fs";
import path from "node:path";
import { localProducts } from "../client/src/lib/local-pages";
import { captures } from "../client/src/lib/original-flow-pages";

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
    if (
      captures.some(
        capture =>
          capture.productId === product.id &&
          capture.locale === locale &&
          capture.entry
      )
    )
      routes.push({
        path: `/${locale}/${product.route}/flow`,
        title: `${product.title[locale]} — ${ar ? "الشاشة المرصودة" : "Observed screen"}`,
      });
  }
  for (const capture of captures.filter(capture => capture.locale === locale)) {
    const capturedPath = `/${locale}/${capture.route}`;
    if (!routes.some(route => route.path === capturedPath))
      routes.push({ path: capturedPath, title: capture.title });
  }
  for (const [route, title] of [
    [
      "insurance-renewal",
      ar
        ? "تجديد التأمين — خدمة غير مرتبطة"
        : "Renew policy — service not connected",
    ],
    [
      "claims",
      ar ? "المطالبات — خدمة غير مرتبطة" : "Claims — service not connected",
    ],
    [
      "insurance-claim/travel",
      ar
        ? "مطالبات السفر — خدمة غير مرتبطة"
        : "Travel claims — service not connected",
    ],
    ["account/login", ar ? "توضيح تسجيل الدخول" : "Sign-in information"],
    ["contacts", ar ? "تواصل معنا" : "Contact us"],
  ])
    routes.push({ path: `/${locale}/${route}`, title });
}
routes.push(
  { path: "/ar/claims/:type", title: "المطالبة — خدمة غير مرتبطة" },
  { path: "/en/claims/:type", title: "Claim — service not connected" }
);
fs.writeFileSync(
  path.join(root, "client/public/manus-routes.json"),
  JSON.stringify({ routes }, null, 2) + "\n"
);
console.log(
  `Declared ${routes.length} local routes; no generic product demo steps.`
);
