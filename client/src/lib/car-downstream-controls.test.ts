import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";
import { recoveredCarPlansPath } from "./car-more-details-controls";

const stages = [
  "plans",
  "select-insurance-plan",
  "insured-info",
  "policy-date",
] as const;
const load = (locale: "ar" | "en", stage: (typeof stages)[number]) =>
  readFileSync(
    new URL(
      `./original-flows/car/recovered-${locale}-${stage}.html`,
      import.meta.url
    ),
    "utf8"
  );

describe("source-backed car downstream templates", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`registers four distinct ${locale} source templates without replacing an observed screen`, () => {
      for (const stage of stages) {
        const capture = captureForPath(
          `/${locale}/car-insurance/flow/${stage}`
        );
        expect(capture?.provenance).toBe("public-template");
        expect(capture?.htmlKey).toBe(`car/recovered-${locale}-${stage}.html`);
        expect(
          capture?.sourceUrls?.some(url => url.includes("static.qic.online"))
        ).toBe(true);
        const html = load(locale, stage);
        expect(html).toContain('data-source-template-recovered="true"');
        expect(html).toContain("data-original-flow-language=");
        expect(html).toContain(
          'data-missing-runtime="source-flow-progress-state"'
        );
        expect(html).not.toMatch(/<script\b|<form\b|<iframe\b|\son\w+=/i);
      }
      expect(recoveredCarPlansPath(locale)).toBe(
        `/${locale}/car-insurance/flow/plans`
      );
    });

    it(`retains ${locale} native modal scope and comparison columns without fake quote prices`, () => {
      const html = load(locale, "plans");
      expect(html).toContain("--plans-count: 3;");
      expect(html).toContain("data-v-e64da0a0");
      expect(html).toContain("ds-modal__inner");
      expect(html).toContain("ds-modal__backdrop");
      expect(html).toContain('data-local-modal="comprehensive-details"');
      expect(html).toContain('data-local-modal="tpl-details"');
      expect(html).toContain('data-local-modal="installments"');
      expect(html).not.toMatch(/class="plan-card__price"[^>]*>\s*[^<\s]/);
      expect(html).toMatch(
        /data-source-state="unavailable-quote-reference-branch"[^>]*hidden|hidden[^>]*data-source-state="unavailable-quote-reference-branch"/
      );
    });

    it(`keeps ${locale} identifiers disabled and recovers source gender codes in order`, () => {
      const html = load(locale, "insured-info");
      const identifiers = [
        ...html.matchAll(/<input\b[^>]*name="civilId"[^>]*>/g),
      ];
      expect(identifiers).toHaveLength(1);
      expect(identifiers[0][0]).toContain("disabled");
      expect(html).toMatch(
        /<option\b(?=[^>]*data-source-i18n-key="qic.gender.male")(?=[^>]*value="1")[^>]*>/
      );
      expect(html).toMatch(
        /<option\b(?=[^>]*data-source-i18n-key="qic.gender.female")(?=[^>]*value="2")[^>]*>/
      );
      expect(html.indexOf("qic.gender.male")).toBeLessThan(
        html.indexOf("qic.gender.female")
      );
      expect(html).toContain('data-source-conditional="phoneErrors"');
    });

    it(`retains ${locale} real source order instead of reversing insured-info and policy-date`, () => {
      const insured = captureForPath(
        `/${locale}/car-insurance/flow/insured-info`
      );
      const date = captureForPath(`/${locale}/car-insurance/flow/policy-date`);
      expect(insured?.nextRoute).toBe("car-insurance/flow/policy-date");
      expect(date?.previousRoute).toBe("car-insurance/flow/insured-info");
      expect(date?.nextRoute).toBe("car-insurance/flow/quote");
    });
  }
});
