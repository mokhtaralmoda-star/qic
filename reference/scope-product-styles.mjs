#!/usr/bin/env node

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import assert from "node:assert/strict";
import postcss from "postcss";

const MARKER_NAME = "qic-product-styles-scoped";
const MARKER_RE = new RegExp(`/\\*\\s*${MARKER_NAME}:\\s*v1\\b[^*]*\\*/`);
const DEFAULT_RELATIVE_DIRS = [
  path.join("public", "qic-pages"),
  path.join("client", "public", "qic-pages"),
];

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function hasRootPrefix(selector, root) {
  const value = selector.trim();
  return (
    value === root ||
    value.startsWith(`${root} `) ||
    value.startsWith(`${root}.`) ||
    value.startsWith(`${root}#`) ||
    value.startsWith(`${root}[`) ||
    value.startsWith(`${root}:`)
  );
}

function productIdFromFilename(filePath) {
  const baseName = path.basename(filePath, path.extname(filePath));
  const match = baseName.match(/^(.*)-(en|ar)$/i);
  if (!match || !match[1]) {
    throw new Error(
      `Cannot determine product id from ${filePath}; expected a filename ending in -en.css or -ar.css`
    );
  }
  return match[1];
}

function cssRootSelector(productId) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(productId)) {
    throw new Error(`Unsafe product id ${JSON.stringify(productId)}`);
  }
  return `main[data-product-id="${productId}"]`;
}

function isIdentifierCharacter(character) {
  return !!character && /[A-Za-z0-9_-]/.test(character);
}

function startsWithTopLevelName(compound, name) {
  if (!compound.toLowerCase().startsWith(name)) return false;
  return !isIdentifierCharacter(compound[name.length]);
}

function startsWithTopLevelRootPseudo(compound) {
  if (!compound.toLowerCase().startsWith(":root")) return false;
  return !isIdentifierCharacter(compound[":root".length]);
}

/**
 * Split one selector into top-level compounds and combinators. Brackets,
 * parentheses, strings, and comments stay inside their compound so values such
 * as :not(:root) are never mistaken for a document-root selector.
 */
function tokenizeSelector(selector) {
  const nodes = [];
  let buffer = "";
  let squareDepth = 0;
  let parenDepth = 0;
  let quote = null;

  const pushCompound = () => {
    const value = buffer.trim();
    if (value) nodes.push({ kind: "compound", value });
    buffer = "";
  };

  const nextSignificantIndex = start => {
    let index = start;
    while (index < selector.length) {
      if (/\s/.test(selector[index])) {
        index += 1;
        continue;
      }
      if (selector.startsWith("/*", index)) {
        const end = selector.indexOf("*/", index + 2);
        index = end < 0 ? selector.length : end + 2;
        continue;
      }
      break;
    }
    return index;
  };

  for (let index = 0; index < selector.length; index += 1) {
    const character = selector[index];

    if (quote) {
      buffer += character;
      if (character === "\\" && index + 1 < selector.length) {
        buffer += selector[++index];
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }

    if (character === "'" || character === '"') {
      quote = character;
      buffer += character;
      continue;
    }

    if (selector.startsWith("/*", index)) {
      const end = selector.indexOf("*/", index + 2);
      const commentEnd = end < 0 ? selector.length : end + 2;
      buffer += selector.slice(index, commentEnd);
      index = commentEnd - 1;
      continue;
    }

    if (character === "[") {
      squareDepth += 1;
      buffer += character;
      continue;
    }
    if (character === "]" && squareDepth > 0) {
      squareDepth -= 1;
      buffer += character;
      continue;
    }
    if (character === "(") {
      parenDepth += 1;
      buffer += character;
      continue;
    }
    if (character === ")" && parenDepth > 0) {
      parenDepth -= 1;
      buffer += character;
      continue;
    }

    if (squareDepth === 0 && parenDepth === 0) {
      if (/\s/.test(character)) {
        const next = nextSignificantIndex(index + 1);
        if (
          buffer.trim() &&
          next < selector.length &&
          !/[>+~]/.test(selector[next])
        ) {
          pushCompound();
          nodes.push({ kind: "combinator", value: " " });
        } else {
          pushCompound();
        }
        index = next - 1;
        continue;
      }

      if (character === ">" || character === "+" || character === "~") {
        pushCompound();
        nodes.push({ kind: "combinator", value: character });
        continue;
      }

      if (character === "|" && selector[index + 1] === "|") {
        pushCompound();
        nodes.push({ kind: "combinator", value: "||" });
        index += 1;
        continue;
      }
    }

    buffer += character;
  }

  pushCompound();
  return nodes;
}

function replaceGlobalCompound(compound, root) {
  if (startsWithTopLevelName(compound, "html")) {
    return `${root}${compound.slice(4)}`;
  }
  if (startsWithTopLevelName(compound, "body")) {
    return `${root}${compound.slice(4)}`;
  }
  if (startsWithTopLevelRootPseudo(compound)) {
    return `${root}${compound.slice(5)}`;
  }
  return compound;
}

function isRootCompound(compound, root) {
  if (!compound.startsWith(root)) return false;
  const remainder = compound.slice(root.length);
  return (
    remainder === "" ||
    remainder.startsWith(".") ||
    remainder.startsWith("#") ||
    remainder.startsWith("[") ||
    remainder.startsWith(":") ||
    remainder.startsWith("*")
  );
}

function mergeRootCompounds(first, second, root) {
  if (first === root) return second;
  if (second === root) return first;
  if (isRootCompound(first, root) && isRootCompound(second, root)) {
    return `${first}${second.slice(root.length)}`;
  }
  return first;
}

function normalizeSelector(selector, root) {
  const nodes = tokenizeSelector(selector);
  for (const node of nodes) {
    if (node.kind === "compound") {
      node.value = replaceGlobalCompound(node.value, root);
    }
  }

  // html body, html > body, and equivalent global chains are one product root.
  // Merge qualifiers so html[dir=rtl] body.rtl remains root[dir=rtl].rtl.
  for (let index = 0; index + 2 < nodes.length; ) {
    const first = nodes[index];
    const combinator = nodes[index + 1];
    const second = nodes[index + 2];
    if (
      first.kind === "compound" &&
      combinator.kind === "combinator" &&
      second.kind === "compound" &&
      isRootCompound(first.value, root) &&
      isRootCompound(second.value, root)
    ) {
      first.value = mergeRootCompounds(first.value, second.value, root);
      nodes.splice(index + 1, 2);
      continue;
    }
    index += 1;
  }

  return nodes;
}

function serializeSelectorNodes(nodes) {
  let result = "";
  for (const node of nodes) {
    if (node.kind === "compound") {
      if (result && !result.endsWith(" ")) result += " ";
      result += node.value;
      continue;
    }
    if (node.value === " ") {
      result += " ";
    } else {
      result = result.trimEnd();
      result += ` ${node.value} `;
    }
  }
  return result.trim();
}

function splitSelectorList(selectorList) {
  const selectors = [];
  let start = 0;
  let squareDepth = 0;
  let parenDepth = 0;
  let quote = null;

  for (let index = 0; index < selectorList.length; index += 1) {
    const character = selectorList[index];
    if (quote) {
      if (character === "\\") index += 1;
      else if (character === quote) quote = null;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      continue;
    }
    if (selectorList.startsWith("/*", index)) {
      const end = selectorList.indexOf("*/", index + 2);
      index = end < 0 ? selectorList.length : end + 1;
      continue;
    }
    if (character === "[") squareDepth += 1;
    else if (character === "]" && squareDepth > 0) squareDepth -= 1;
    else if (character === "(") parenDepth += 1;
    else if (character === ")" && parenDepth > 0) parenDepth -= 1;
    else if (character === "," && squareDepth === 0 && parenDepth === 0) {
      selectors.push(selectorList.slice(start, index));
      start = index + 1;
    }
  }
  selectors.push(selectorList.slice(start));
  return selectors;
}

function canAttachSelectorToRoot(nodes) {
  const first = nodes[0];
  if (!first || first.kind !== "compound") return false;
  if (!/^[.#[:]/.test(first.value)) return false;
  return !nodes.some(
    node =>
      node.kind === "combinator" &&
      (node.value === "+" || node.value === "~" || node.value === "||")
  );
}

function scopeOneSelector(selector, root) {
  const normalizedNodes = normalizeSelector(selector.trim(), root);
  if (!normalizedNodes.length) return [];

  const normalized = serializeSelectorNodes(normalizedNodes);
  const first = normalizedNodes[0];
  const alreadyScoped =
    first.kind === "compound" && isRootCompound(first.value, root);

  if (alreadyScoped) return [normalized];

  // Universal rules need to style the root itself as well as descendants.
  if (normalized === "*") return [root, `${root} *`];

  const scopedDescendant = `${root} ${normalized}`;
  const scoped = [scopedDescendant];

  // A source class/id/attribute/pseudo selector can describe the product root
  // itself. Keep that form in addition to the descendant form. Avoid sibling
  // variants because a root element cannot safely constrain a sibling target.
  if (canAttachSelectorToRoot(normalizedNodes)) {
    scoped.push(`${root}${normalized}`);
  }
  return scoped;
}

function scopeSelectorList(selectorList, root) {
  const scoped = [];
  for (const selector of splitSelectorList(selectorList)) {
    for (const candidate of scopeOneSelector(selector, root)) {
      if (candidate && !scoped.includes(candidate)) scoped.push(candidate);
    }
  }
  return scoped.join(", ");
}

function isInsideKeyframes(rule) {
  let parent = rule.parent;
  while (parent) {
    if (
      parent.type === "atrule" &&
      /^(?:-\w+-)?keyframes$/i.test(parent.name || "")
    ) {
      return true;
    }
    parent = parent.parent;
  }
  return false;
}

function scopeCss(css, productId) {
  if (MARKER_RE.test(css)) return css;

  const root = cssRootSelector(productId);
  const sourceHash = sha256(css);
  const stylesheet = postcss.parse(css);
  let scopedRuleCount = 0;

  stylesheet.walkRules(rule => {
    if (isInsideKeyframes(rule)) return;
    rule.selector = scopeSelectorList(rule.selector, root);
    scopedRuleCount += 1;
  });

  const marker = postcss.comment({
    text: `${MARKER_NAME}: v1; product=${productId}; source-sha256=${sourceHash}`,
  });
  stylesheet.prepend(marker);
  return {
    css: stylesheet.toString(),
    sourceHash,
    root,
    scopedRuleCount,
  };
}

async function findDefaultCssFiles(cwd = process.cwd()) {
  for (const relativeDir of DEFAULT_RELATIVE_DIRS) {
    const directory = path.resolve(cwd, relativeDir);
    try {
      const entries = await fs.readdir(directory, { withFileTypes: true });
      const files = entries
        .filter(entry => entry.isFile() && entry.name.endsWith(".css"))
        .map(entry => path.join(directory, entry.name))
        .sort();
      if (files.length) return files;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  return [];
}

async function processFile(filePath) {
  const absolutePath = path.resolve(filePath);
  const source = await fs.readFile(absolutePath, "utf8");
  if (MARKER_RE.test(source)) {
    return { status: "skipped", path: absolutePath };
  }

  const productId = productIdFromFilename(absolutePath);
  const result = scopeCss(source, productId);
  await fs.writeFile(absolutePath, result.css, "utf8");
  return {
    status: "scoped",
    path: absolutePath,
    productId,
    sourceHash: result.sourceHash,
    scopedRuleCount: result.scopedRuleCount,
  };
}

function assertNormalRulesAreRootScoped(css, root) {
  const parsed = postcss.parse(css);
  parsed.walkRules(rule => {
    if (isInsideKeyframes(rule)) return;
    for (const selector of splitSelectorList(rule.selector)) {
      assert.ok(
        hasRootPrefix(selector, root),
        `unscoped selector: ${rule.selector}`
      );
    }
  });
}

function runSelfTest() {
  const schoolSample = `/* school-like globals */
:root, html body { --brand: #6568f4; color: #222; }
html[dir="rtl"] body.rtl .rtl-card, body.rtl .item { direction: rtl; }
html body .main[data-v="x"] > .child, .main[data-v="x"] .desc { color: var(--brand); }
.sf-page-main { min-height: 100%; }
* { box-sizing: border-box; }
svg:not(:root) { overflow: hidden; }
@media screen and (max-width: 767px) {
  .main[data-v="x"] .child, body .inside { display: block; }
}
@supports (display: grid) {
  .grid { display: grid; }
}
@keyframes school-pulse {
  from { opacity: 0; }
  50% { opacity: .5; }
  to { opacity: 1; }
}
@font-face { font-family: School; src: url("school.woff2"); }
`;
  const productRoot = cssRootSelector("school");
  const first = scopeCss(schoolSample, "school");
  assert.equal(typeof first, "object");
  assert.match(first.css, /qic-product-styles-scoped: v1/);
  assert.match(first.css, /source-sha256=[0-9a-f]{64}/);
  assert.ok(first.css.includes(`${productRoot} .main[data-v`));
  assert.ok(first.css.includes(`${productRoot}.main[data-v`));
  assert.ok(first.css.includes(`${productRoot}[dir="rtl"].rtl`));
  assert.ok(first.css.includes(`${productRoot} .inside`));
  assert.ok(first.css.includes(`${productRoot}.sf-page-main`));
  assert.ok(first.css.includes(`${productRoot} *`));
  assert.doesNotMatch(first.css, /:root\s*\{/);
  assert.match(first.css, /svg:not\(:root\)/);
  assert.match(
    first.css,
    /@media[^{]+\{[^}]*main\[data-product-id="school"\]/s
  );
  assert.match(first.css, /@font-face\s*\{/);

  const parsed = postcss.parse(first.css);
  const keyframeRules = [];
  parsed.walkRules(rule => {
    if (isInsideKeyframes(rule)) keyframeRules.push(rule.selector.trim());
  });
  assert.deepEqual(keyframeRules, ["from", "50%", "to"]);
  assertNormalRulesAreRootScoped(first.css, productRoot);

  // Marker-based idempotence must return the already processed bytes exactly.
  const second = scopeCss(first.css, "school");
  assert.equal(second, first.css);
  assert.equal(productIdFromFilename("school-en.css"), "school");
  assert.equal(productIdFromFilename("life-health-ar.css"), "life-health");

  console.log("scope-product-styles self-test: passed");
}

function printUsage() {
  console.log(
    `Usage: node reference/scope-product-styles.mjs [css-file ...]\n\n` +
      `Without paths, processes the first available public/qic-pages/*.css directory\n` +
      `(with client/public/qic-pages as the repository-layout fallback).\n` +
      `Use --self-test to run selector, nesting, keyframe, marker, and RTL tests.`
  );
}

async function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    printUsage();
    return;
  }
  if (argv.includes("--self-test")) {
    runSelfTest();
    return;
  }

  const fileArguments = argv.filter(argument => !argument.startsWith("--"));
  const files = fileArguments.length
    ? fileArguments
    : await findDefaultCssFiles();
  if (!files.length) {
    throw new Error(
      "No CSS files found; pass one or more *-(en|ar).css paths."
    );
  }

  let changed = 0;
  let skipped = 0;
  for (const file of files) {
    const result = await processFile(file);
    if (result.status === "skipped") {
      skipped += 1;
      console.log(`skip  ${result.path} (already marked)`);
    } else {
      changed += 1;
      console.log(
        `scope ${result.path} (${result.productId}; ${result.scopedRuleCount} rules; source-sha256=${result.sourceHash})`
      );
    }
  }
  console.log(`done: ${changed} scoped, ${skipped} skipped`);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(new URL(import.meta.url).pathname)
) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}

export {
  MARKER_NAME,
  MARKER_RE,
  cssRootSelector,
  findDefaultCssFiles,
  isInsideKeyframes,
  productIdFromFilename,
  scopeCss,
  scopeSelectorList,
};
