import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";

describe("source-backed static final car review", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`registers ${locale} review after policy-date without an invented transaction result`, () => {
      const path = `/${locale}/car-insurance/flow/quote`;
      const capture = captureForPath(path)!;
      expect(capture.provenance).toBe("public-template");
      expect(capture.htmlKey).toBe(`car/recovered-${locale}-quote.html`);
      expect(previousCapturedPath(capture, "car-insurance")).toBe(
        `/${locale}/car-insurance/flow/policy-date`
      );
      expect(nextCapturedPath(capture)).toBeNull();
      const date = captureForPath(`/${locale}/car-insurance/flow/policy-date`)!;
      expect(nextCapturedPath(date)).toBe(path);
      expect(
        captureForPath(`/${locale}/car-insurance/flow/payment-result`)
      ).toBeNull();
    });

    it(`keeps ${locale} source scopes, local assets, inert purchase, and no private values`, () => {
      const html = readFileSync(
        new URL(
          `./original-flows/car/recovered-${locale}-quote.html`,
          import.meta.url
        ),
        "utf8"
      );
      for (const component of [
        "QuoteInformation",
        "QuoteCar",
        "QuotePolicyholder",
        "QuoteIncludes",
        "QuoteCheckout",
      ]) {
        expect(html).toContain(`data-source-component="${component}"`);
      }
      expect(
        html.match(/data-local-action="toggle-review-details"/g)
      ).toHaveLength(2);
      expect(html).toContain("data-v-d638090d");
      expect(html).toContain("data-v-c2d81d87");
      expect(html).toContain('data-monetary-state="unavailable"');
      expect(html).toContain('data-missing-runtime="quote-number"');
      const purchase = html.match(
        /<button\b(?=[^>]*data-test="buy-button")[^>]*>/
      )?.[0];
      expect(purchase).toContain("disabled");
      expect(purchase).toContain('data-original-flow-gate="quote-transaction"');
      for (const input of html.matchAll(/<input\b[^>]*>/g))
        expect(input[0]).toContain("disabled");
      expect(html).not.toMatch(/<form\b|<script\b|<iframe\b|\son\w+=/i);
      expect(html).not.toMatch(/<input\b[^>]*\bvalue="[^"]+"/i);
      for (const asset of html.matchAll(
        /src="(\/qic-product-assets\/[^\"]+)"/g
      )) {
        expect(
          existsSync(new URL(`../../public${asset[1]}`, import.meta.url))
        ).toBe(true);
      }
      expect(html).not.toMatch(/src="https?:/i);
      expect(html).toContain(
        locale === "ar" ? "هل تحتاج مساعدة؟ اتصل بنا" : "Need help? Contact us"
      );
    });
  }
});
