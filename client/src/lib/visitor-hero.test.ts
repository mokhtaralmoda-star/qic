import { readFileSync, existsSync } from "node:fs";
import { describe, it, expect } from "vitest";

const readHero = (locale: string) =>
  readFileSync(
    new URL(`./products/visitors/${locale}.html`, import.meta.url),
    "utf8"
  );

describe("source normal OCR visitor landing", () => {
  it("positions only dropdown panels, never the form state marker", () => {
    const css = readFileSync(
      new URL("../../public/qic-pages/visitors-normal.css", import.meta.url),
      "utf8"
    );
    expect(css).toContain(".ds-base-dropdown[data-local-dropdown]");
    expect(css).not.toMatch(/visitors"\]\s+\[data-local-dropdown\]\s*\{/);
  });
  for (const locale of ["ar", "en"]) {
    it(`${locale}: uses normal source scopes and form targets, not the prefill variant`, () => {
      const html = readHero(locale);
      expect(html).toContain('data-v-0fe42313=""');
      expect(html).toContain('data-v-f4af1941=""');
      expect(html).toContain('data-source-state="normal-ocr"');
      expect(html).toContain("data-local-visitor-hero-target");
      expect(html).toContain("data-local-visitor-sticky-target");
      expect(html).not.toMatch(
        /offer-visitors-prefill|main--prefill|main__hero--pending|main__wrapper--single/
      );
      expect(html).not.toMatch(/data-manus|<form|<script|<iframe/);
      expect(html).not.toMatch(/<input[^>]+value=/);
    });

    it(`${locale}: retains the normal source section order, not prefill cover cards`, () => {
      const html = readHero(locale);
      const sections = [
        "ooredoo-banner",
        "slider-visitors",
        "landing-includes--visitors",
        "benefit",
        "feedback",
        "landing-download",
        'class="faq ',
      ];
      const positions = sections.map(section => html.indexOf(section));
      expect(positions.every(position => position >= 0)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(html.match(/class="landing-includes__item"/g)).toHaveLength(5);
      expect(html).not.toMatch(/covercards|mvhi/);
      expect(html).toContain("/pdf/visitors/policy-wording.pdf");
      expect(html).toContain("/pdf/visitors/visitors-tob.pdf");
      expect(html.match(/data-local-visitor-slide=/g)).toHaveLength(3);
    });

    it(`${locale}: serves all hero/section artwork locally`, () => {
      const html = readHero(locale);
      expect(html).toContain("offer-visitors__image");
      expect(html).toMatch(/viewbox="0 0 104 32"/i);
      const imageRefs = [
        ...html.matchAll(
          /(?:src|srcset)="(\/qic-(?:product-)?assets\/[^" ]+)"/g
        ),
      ];
      expect(imageRefs.length).toBeGreaterThan(3);
      expect(html).not.toMatch(/(?:src|srcset)="https?:/);
      for (const [, ref] of imageRefs) {
        expect(existsSync(new URL(`../../public${ref}`, import.meta.url))).toBe(
          true
        );
      }
    });
  }
});
