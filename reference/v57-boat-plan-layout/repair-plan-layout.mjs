import fs from "node:fs";
import { createHash } from "node:crypto";
import postcss from "postcss";

// One-shot repair; source CSS/HTML are static data. Never run old generators or source JS.
const ref = "reference/v57-boat-plan-layout";
const oldHref = "/qic-pages/boat-flow-native.e6cdd2e8658a.css";
const oldBytes = fs.readFileSync("client/public" + oldHref);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
if (
  oldBytes.length !== 223521 ||
  hash(oldBytes) !==
    "e6cdd2e8658aa811915b8bf2d5a72af00b83b138d59f146e1c855923152e769e"
)
  throw new Error("Immutable v56 boundary mismatch");
const metadataPath = "client/src/lib/original-flow-pages.json";
const before = fs.readFileSync(metadataPath, "utf8");
const captures = JSON.parse(before).captures;
if (
  captures.length !== 106 ||
  captures.filter(c => c.styleHref === oldHref).length !== 36
)
  throw new Error("Unexpected capture/style boundary");
const sourceFile =
  "reference/v50-boat-marina/assets/en-chunk-vendors.8b7ac95a.css";
const source = postcss.parse(fs.readFileSync(sourceFile, "utf8"));
const selectors = [".btnSecond", ".btnSecond:hover", ".btnSecond:active"];
const sourceRules = selectors.map(selector => {
  const matches = [];
  source.walkRules(r => {
    if (r.selector === selector && r.parent.type === "root") matches.push(r);
  });
  if (matches.length !== 1)
    throw new Error("Ambiguous source selector " + selector);
  return matches[0];
});
fs.writeFileSync(
  `${ref}/source-button-dependencies.css`,
  sourceRules.map(r => r.toString()).join("\n") + "\n"
);
// Deliberately lower specificity than the existing comparePlans_item overrides:
// source .btnSecond height64 must still be overridden by component height56.
const scope = 'main[data-product-id="boat-flow-details"] .boat-plan-select';
const scoped = sourceRules
  .map(r => r.clone({ selector: `${scope} ${r.selector}` }).toString())
  .join("\n");
const addition = Buffer.from(
  "\n/* v57: exact source secondary-button dependencies, limited to native plan-select. */\n" +
    scoped +
    "\n"
);
const bytes = Buffer.concat([oldBytes, addition]);
const sha256 = hash(bytes),
  href = `/qic-pages/boat-flow-native.${sha256.slice(0, 12)}.css`;
if (fs.existsSync("client/public" + href))
  throw new Error("Refusing to overwrite immutable CSS");
const templateChanges = [];
for (const locale of ["ar", "en"]) {
  const file = `client/src/lib/original-flows/boat/${locale}-plan-select.html`;
  const html = fs.readFileSync(file, "utf8");
  const marker = '\n</div>\n<div class="boxForm">';
  if (html.split(marker).length !== 2)
    throw new Error("Unexpected plan template closing-div boundary " + locale);
  const fixed = html.replace(marker, '\n<div class="boxForm">');
  if (!fixed.endsWith("\n") || fixed.length !== html.length - "</div>\n".length)
    throw new Error("Non-minimal plan template edit");
  fs.writeFileSync(file, fixed);
  templateChanges.push({
    file,
    oldSha256: hash(html),
    newSha256: hash(fixed),
    deleted: "one excess closing div before boxForm",
  });
}
fs.writeFileSync("client/public" + href, bytes, { flag: "wx" });
const after = before.replaceAll(oldHref, href);
const afterCaptures = JSON.parse(after).captures;
for (let i = 0; i < captures.length; i++) {
  const expected =
    captures[i].styleHref === oldHref
      ? { ...captures[i], styleHref: href }
      : captures[i];
  if (JSON.stringify(expected) !== JSON.stringify(afterCaptures[i]))
    throw new Error("Non-style capture metadata changed");
}
fs.writeFileSync(metadataPath, after);
const receipt = {
  oldHref,
  oldBytes: oldBytes.length,
  oldSha256: hash(oldBytes),
  href,
  bytes: bytes.length,
  sha256,
  immutablePrefixEqual: bytes.subarray(0, oldBytes.length).equals(oldBytes),
  captures: captures.length,
  updatedStyleHrefs: 36,
  sourceFile,
  selectors,
  scope,
  templateChanges,
  rationale:
    "Restore boxForm inside existing source containerMini704 and the missing native btnSecond base/hover/active. Existing component56px overrides stay stronger; no icon, pricing, routing or field changes.",
};
fs.writeFileSync(
  `${ref}/repair-receipt.json`,
  JSON.stringify(receipt, null, 2) + "\n"
);
console.log(JSON.stringify(receipt, null, 2));
