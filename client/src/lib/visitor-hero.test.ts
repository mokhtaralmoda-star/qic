import { readFileSync, existsSync } from "node:fs";
import { describe, it, expect } from "vitest";

const readHero = (locale: string) =>
  readFileSync(
    new URL(`./products/visitors/${locale}.html`, import.meta.url),
    "utf8"
  );

describe("observed visitor prefill hero", () => {
  for (const locale of ["ar", "en"]) {
    it(`${locale}: keeps native DS button/input scopes and source main mobile rules`, () => {
      const html = readHero(locale);
      expect(html).toContain('data-v-0fe42313=""');
      expect(html).toContain('data-v-94fa2a1c=""');
      expect(html).toContain('data-v-aef2441b=""');
      expect(html).toContain('data-v-67421d45=""');
      expect(html).toContain('class="ds-base-button__content"');
      expect(html).toContain('class="ds-country-select-arrow"');
      expect(html).toContain('data-local-action="preview-only"');
      expect(html).not.toMatch(/data-manus/);
      expect(html).not.toMatch(/<form|<script|<iframe/);
      expect(html).not.toMatch(/<input[^>]+value=/);
    });

    it(`${locale}: still has Ooredoo and locally served responsive source images`, () => {
      const html = readHero(locale);
      expect(html).toContain("offer-visitors-prefill__badge");
      expect(html).toContain("Ooredoo");
      expect(html).toContain("(max-width: 767px)");
      const imageRefs = [
        ...html.matchAll(
          /(?:src|srcset)="(\/qic-(?:product-)?assets\/[^" ]+)"/g
        ),
      ];
      expect(imageRefs.length).toBeGreaterThan(3);
      for (const [, ref] of imageRefs) {
        expect(existsSync(new URL(`../../public${ref}`, import.meta.url))).toBe(
          true
        );
      }
    });
  }
});
