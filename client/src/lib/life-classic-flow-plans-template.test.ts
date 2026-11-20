import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";

describe("Classic plans source template contract", () => {
  it.each(["ar", "en"] as const)(
    "keeps the %s native language link and reference prices local",
    locale => {
      const other = locale === "ar" ? "en" : "ar";
      const markup = readFileSync(
        new URL(
          `./original-flows/life-health/${locale}-classic-flow-plans.html`,
          import.meta.url
        ),
        "utf8"
      );
      const main = markup.match(/<main\b[^>]*>/)?.[0];
      expect(main).toContain('data-product-id="life-classic-flow-plans"');
      expect(main).not.toContain("data-original-flow-language");
      const languageAnchor = markup.match(
        new RegExp(`<a\\b[^>]*data-original-flow-language="${other}"[^>]*>`)
      )?.[0];
      expect(languageAnchor).toContain(
        `href="/${other}/life-classic/flow/plans"`
      );
      expect(captureForPath(`/${other}/life-classic/flow/plans`)?.locale).toBe(
        other
      );
      expect(markup).not.toContain(`href="/${other}/life-classic-flow-plans"`);
      expect(markup).toContain('data-reference-price="438"');
      expect(markup).toContain('data-reference-price="345"');
      expect(markup).toContain("data-local-reference-price-note");
      expect(markup.match(/data-local-review-slide=/g)).toHaveLength(10);
      expect(markup.match(/data-local-review-index=/g)).toHaveLength(10);
      expect(
        markup.match(/src="\/qic-life-flow-assets\/[^\"]+\.png"/g)
      ).toHaveLength(10);
      expect(markup).not.toMatch(
        /review-card__avatar--unavailable|review-card__date|<script\b|<input\b|<form\b|\bonclick=/i
      );
      if (locale === "en")
        expect(markup).not.toContain('aria-label="خطوات شراء التأمين"');
    }
  );
});
