import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { captureForPath, captures } from "../original-flow-pages";
import { boatMarinaPath } from "./boat-marina";
import { boatMaterialPath } from "./boat-material";
import { boatTypePath } from "./boat-type";

const publicUrl = (href: string) =>
  new URL(`../../../public${href}`, import.meta.url);
const routes = [
  boatMarinaPath("ar"),
  boatMarinaPath("en"),
  boatMaterialPath("ar"),
  boatMaterialPath("en"),
  boatTypePath("ar"),
  boatTypePath("en"),
];

describe("native boat stylesheet cache identity", () => {
  it("assigns all six native boat screens one content-addressed local CSS asset", () => {
    const hrefs = routes.map(route => captureForPath(route)!.styleHref);
    expect(new Set(hrefs).size).toBe(1);
    expect(hrefs[0]).toMatch(
      /^\/qic-pages\/boat-flow-native\.[a-f0-9]{12}\.css$/
    );
    expect(hrefs[0]).not.toBe("/qic-pages/boat-flow-marina.css");
    expect(existsSync(publicUrl(hrefs[0]))).toBe(true);
    expect(captures.filter(c => c.styleHref === hrefs[0])).toHaveLength(6);
  });

  it("derives the filename from the actual accepted CSS bytes so a later change cannot silently reuse the cached URL", () => {
    const href = captureForPath(boatMaterialPath("ar"))!.styleHref;
    const bytes = readFileSync(publicUrl(href));
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
    expect(href).toBe(`/qic-pages/boat-flow-native.${hash}.css`);
    expect(
      bytes.equals(readFileSync(publicUrl("/qic-pages/boat-flow-marina.css")))
    ).toBe(true);
  });

  it("keeps the scoped native material/marina layout and local fonts/assets unchanged", () => {
    const css = readFileSync(
      publicUrl(captureForPath(boatMaterialPath("en"))!.styleHref),
      "utf8"
    );
    expect(css).toContain("main[data-local-boat-native]");
    expect(css).toContain("main[data-local-boat-native] .col-2");
    expect(css).toContain("max-width: 544px");
    expect(css).toContain("BoatMarinaURWGeometricArabic");
    expect(css).not.toMatch(/url\(["']?https?:\/\//);
    expect(css).not.toContain("@import");
  });
});
