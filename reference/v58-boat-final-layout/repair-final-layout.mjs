import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";

const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const root = process.cwd();
assert.equal(root, "/home/ubuntu/qichome");
const directory = "reference/v58-boat-final-layout";
const oldHref = "/qic-pages/boat-flow-native.c18d42aa21b9.css";
const oldBytes = fs.readFileSync(`client/public${oldHref}`);
assert.equal(oldBytes.length, 224133);
assert.equal(
  hash(oldBytes),
  "c18d42aa21b9a447bb4eb2f7de73b7117a772dcf4e95e8af569dcb330f2851ef"
);
const sourceRules = [
  "@media(max-width:1220px){.boxForm{padding:32px 40px}}",
  "@media(max-width:1220px){.boxForm_heading{font-size:32px;line-height:40px}}",
  "@media(max-width:550px){.boxForm{padding:32px 16px 32px}}",
];
for (const locale of ["ar", "en"]) {
  const filename =
    locale === "ar"
      ? "ar-chunk-vendors.3816c325.css"
      : "en-chunk-vendors.8b7ac95a.css";
  const source = fs.readFileSync(
    `reference/v50-boat-marina/assets/${filename}`,
    "utf8"
  );
  for (const rule of sourceRules)
    assert.ok(source.includes(rule), `${filename}: ${rule}`);
}
const scope = 'main[data-product-id="boat-flow-details"]';
const selectors = suffix =>
  ["boat-plan-tpl-commercialtype", "boat-tpl-quote"]
    .map(page => `${scope} .${page} ${suffix}`)
    .join(",");
const addition =
  "\n/* v58: exact Source responsive form rules for the two final boat screens only. */\n" +
  `@media(max-width:1220px){${selectors(".boxForm")}{padding:32px 40px}${selectors(".boxForm_heading")}{font-size:32px;line-height:40px}}\n` +
  `@media(max-width:550px){${selectors(".boxForm")}{padding:32px 16px 32px}}\n`;
const bytes = Buffer.concat([oldBytes, Buffer.from(addition)]);
const sha256 = hash(bytes);
const newHref = `/qic-pages/boat-flow-native.${sha256.slice(0, 12)}.css`;
assert.ok(
  !fs.existsSync(`client/public${newHref}`),
  "One-shot repair already applied; do not rerun"
);
const registryPath = "client/src/lib/original-flow-pages.json";
const registryBefore = fs.readFileSync(registryPath, "utf8");
assert.equal(
  (
    registryBefore.match(
      new RegExp(oldHref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")
    ) ?? []
  ).length,
  36
);
const registryAfter = registryBefore.split(oldHref).join(newHref);
const replacement = '\n</div>\n<div class="boxForm">';
const edits = [];
for (const locale of ["ar", "en"])
  for (const route of ["plan-tpl-commercialtype", "tpl-quote"]) {
    const path = `client/src/lib/original-flows/boat/${locale}-${route}.html`;
    const before = fs.readFileSync(path, "utf8");
    assert.equal(
      before.split(replacement).length,
      2,
      `Expected one excess closure: ${path}`
    );
    const after = before.replace(replacement, '\n<div class="boxForm">');
    assert.equal(before.length - after.length, "\n</div>".length);
    assert.equal(
      before.slice(before.indexOf('<div class="boxForm">')),
      after.slice(after.indexOf('<div class="boxForm">'))
    );
    edits.push({ path, before, after });
  }
// Verify every prospective edit before mutating any application file.
fs.writeFileSync(
  `${directory}/source-responsive-form-rules.css`,
  sourceRules.join("\n") + "\n"
);
fs.writeFileSync(`client/public${newHref}`, bytes);
for (const edit of edits) fs.writeFileSync(edit.path, edit.after);
fs.writeFileSync(registryPath, registryAfter);
assert.ok(bytes.subarray(0, oldBytes.length).equals(oldBytes));
const receipt = {
  id: "v58-boat-final-layout",
  previousCss: {
    href: oldHref,
    bytes: oldBytes.length,
    sha256: hash(oldBytes),
  },
  css: {
    href: newHref,
    bytes: bytes.length,
    sha256,
    suffix: addition,
    immutablePrefixRetained: true,
  },
  styleHrefChanges: 36,
  metadataOnly: registryAfter.split(newHref).join(oldHref) === registryBefore,
  source: {
    usage:
      "reference/v55-boat-details/vessel-usage/ar-42.a7088e33.pretty.js:15-59",
    quote: "reference/v55-boat-details/tpl-quote/source-recovered-contract.md",
    shared:
      "reference/v50-boat-marina/shared-9458.pretty.js:7541-7670,7910-7958",
    vendor:
      "reference/v50-boat-marina/assets/{ar-chunk-vendors.3816c325,en-chunk-vendors.8b7ac95a}.css",
    rules: sourceRules,
    containerMaxWidth: 544,
    note: "The earlier incomplete audit contracts are superseded by actual recovered chunk42 and612 bodies. No SourceJS execution.",
  },
  templates: edits.map(edit => ({
    path: edit.path,
    beforeSha256: hash(edit.before),
    afterSha256: hash(edit.after),
    removedBytes:
      Buffer.byteLength(edit.before) - Buffer.byteLength(edit.after),
    entireBoxAndFollowingMarkupUnchanged: true,
  })),
  boundaries:
    "No attachment reopen/copy/OCR, provider, source execution, quote, payment, storage, server/config or price changes.",
};
fs.writeFileSync(
  `${directory}/repair-receipt.json`,
  JSON.stringify(receipt, null, 2) + "\n"
);
console.log(JSON.stringify(receipt, null, 2));
