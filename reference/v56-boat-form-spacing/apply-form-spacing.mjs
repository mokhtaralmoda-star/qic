import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import postcss from "postcss";

// One-shot style-only repair. Never execute the source JavaScript or old generators.
const root = process.cwd();
const ref = "reference/v56-boat-form-spacing";
const oldHref = "/qic-pages/boat-flow-native.421ecd8f4102.css";
const oldBytes = fs.readFileSync(path.join(root, "client/public", oldHref));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
if (
  oldBytes.length !== 223252 ||
  sha(oldBytes) !==
    "421ecd8f41027cbfc3b33c3d1c9cbcc23f8d9c32f04f510524775c2ff3341534"
) {
  throw new Error("Immutable v55 prefix guard failed");
}
const metadataPath = "client/src/lib/original-flow-pages.json";
const before = fs.readFileSync(metadataPath, "utf8");
const captures = JSON.parse(before).captures;
if (
  captures.length !== 106 ||
  captures.filter(c => c.styleHref === oldHref).length !== 36
) {
  throw new Error(
    "Expected 106 captures with 36 native boat styles at the v55 boundary"
  );
}
const sourceFile =
  "reference/v50-boat-marina/assets/en-chunk-vendors.8b7ac95a.css";
const source = postcss.parse(fs.readFileSync(sourceFile, "utf8"));
const rule = selector => {
  const matches = [];
  source.walkRules(r => {
    if (r.selector === selector && r.parent.type === "root") matches.push(r);
  });
  if (matches.length !== 1)
    throw new Error(`Ambiguous source selector: ${selector}`);
  return matches[0];
};
const buttonRule = rule(".btn.btnMrg");
if (
  buttonRule.nodes.length !== 1 ||
  buttonRule.nodes[0].prop !== "margin-top" ||
  buttonRule.nodes[0].value !== "40px"
) {
  throw new Error("Source button spacing no longer matches the bounded repair");
}
const sourceRules = [rule(".groupInput"), rule(".inputList"), buttonRule];
fs.writeFileSync(
  `${ref}/source-form-spacing.css`,
  sourceRules.map(r => r.toString()).join("\n") + "\n"
);
const scoped = buttonRule.clone({
  selector:
    'main[data-product-id="boat-flow-speed"] form.boxForm_step5 > .btn,main[data-product-id="boat-flow-details"] form[data-local-boat-field-form] > .btn',
});
const addition = Buffer.from(
  "\n/* v56: user-requested field/Proceed spacing; native btnMrg value, scoped to boat field forms only. */\n" +
    scoped.toString() +
    "\n"
);
const bytes = Buffer.concat([oldBytes, addition]);
const fullHash = sha(bytes);
const href = `/qic-pages/boat-flow-native.${fullHash.slice(0, 12)}.css`;
const cssPath = path.join("client/public", href);
if (fs.existsSync(cssPath))
  throw new Error("Refusing to overwrite an existing immutable CSS asset");
fs.writeFileSync(cssPath, bytes, { flag: "wx" });
const after = before.replaceAll(oldHref, href);
const afterCaptures = JSON.parse(after).captures;
if (afterCaptures.filter(c => c.styleHref === href).length !== 36)
  throw new Error("Unexpected metadata count");
for (let i = 0; i < captures.length; i++) {
  const old = captures[i],
    now = afterCaptures[i];
  const expected =
    old.styleHref === oldHref ? { ...old, styleHref: href } : old;
  if (JSON.stringify(now) !== JSON.stringify(expected))
    throw new Error("Non-style capture data changed");
}
fs.writeFileSync(metadataPath, after);
const receipt = {
  oldHref,
  oldBytes: oldBytes.length,
  oldSha256: sha(oldBytes),
  href,
  bytes: bytes.length,
  sha256: fullHash,
  immutablePrefixEqual: bytes.subarray(0, oldBytes.length).equals(oldBytes),
  captures: captures.length,
  updatedStyleHrefs: 36,
  spacingPx: 40,
  innerGridGapPx: 16,
  selector: scoped.selector,
  sourceFile,
  sourceRule: buttonRule.toString(),
  rationale:
    "The default source BaseButton has margin zero. Apply the source-supported btnMrg value to meet the user's explicit all-following-fields spacing request; do not claim btnMrg was in the original render.",
  applicationChanges: [cssPath, metadataPath],
};
fs.writeFileSync(
  `${ref}/spacing-receipt.json`,
  JSON.stringify(receipt, null, 2) + "\n"
);
console.log(JSON.stringify(receipt, null, 2));
