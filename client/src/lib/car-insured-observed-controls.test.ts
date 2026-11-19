import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  isObservedInsuredEmail,
  normalizeObservedInsuredEmail,
  normalizeObservedInsuredVin,
  observedInsuredVinError,
} from "./car-insured-observed-controls";

const htmlFor = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `./original-flows/car/observed-${locale}-insured-company.html`,
      import.meta.url
    ),
    "utf8"
  );

const cssFor = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../../public/qic-pages/car-observed-insured-company-${locale}.css`,
      import.meta.url
    ),
    "utf8"
  );

describe("observed car insured-info company captures", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`keeps the sanitized ${locale} company branch source boundary`, () => {
      const html = htmlFor(locale);
      expect(html).toContain('data-original-flow-product="car"');
      expect(html).toContain('data-product-id="car-flow-insured-info"');
      expect(html).toContain('data-source-provenance="observed"');
      expect(html).toContain('data-source-branch="company"');
      expect(html).toContain(`lang="${locale}"`);
      expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(html).toContain('style="width: 81%;"');
      expect(html).toContain('style="width: 72%;"');
      expect(html).not.toMatch(/<head\b|<body\b|<script\b|<iframe\b|<form\b/i);
      expect(html).not.toMatch(/\svalue\s*=|\svalue\s*=/i);
      expect(html).toContain('name="companyName"');
      expect(html).toContain('maxlength="60"');
      expect(html).toContain('data-test="InputEmailQC-input"');
      expect(html).toContain('data-test="vin-input"');
      expect(html).toContain('maxlength="17"');
      expect(html).toMatch(
        /<input\b(?=[^>]*data-test="insured-info-userid")(?=[^>]*disabled)[^>]*>/
      );
      expect(html).toMatch(
        /<button\b(?=[^>]*data-local-action="observed-insured-preview-next")(?=[^>]*type="button")[^>]*>/
      );
      expect(html).not.toContain("runtime-submit");
      expect(html).toContain('data-local-modal-open="insured-vin-help"');
      expect(html).toContain('data-local-modal="insured-vin-help"');
      expect(html).toContain('data-test="ModalQC-close"');
      expect(html).toContain('data-local-modal-close="insured-vin-help"');
    });

    it(`uses only locally referenced source CSS rules for ${locale}`, () => {
      const css = cssFor(locale);
      expect(css).toContain("source-url:");
      expect(css).toContain(".insured-info__section-name");
      expect(css).toContain(".question-button");
      expect(css).toContain(".email-input__domain-list");
      expect(css).toContain("/qic-assets/font-");
    });
  }
});

describe("observed public validation rules", () => {
  it("uses the public email regex and source mask normalization without domain invention", () => {
    expect(isObservedInsuredEmail("unit@example.com")).toBe(true);
    expect(isObservedInsuredEmail("unit@example")).toBe(false);
    expect(isObservedInsuredEmail("unit @example.com")).toBe(false);
    expect(normalizeObservedInsuredEmail("unit +tag@@example..com")).toBe(
      "unit+tag@example.com"
    );
  });

  it("matches the exact source VIN mask and error ordering", () => {
    const valid = "1ABCD23EFG4567890";
    expect(normalizeObservedInsuredVin("1abc-d23efg4567890!")).toBe(valid);
    expect(observedInsuredVinError("", "en")).toBe("Fill in the field");
    expect(observedInsuredVinError("1ABC", "en")).toBe(
      "It has to consist of 17 symbols"
    );
    expect(observedInsuredVinError("1ABC$23EFG456789", "en")).toBe(
      "Use at least one Latin letter and one digit without special characters"
    );
    expect(observedInsuredVinError("ABCDEFGHJKLMNPRST", "en")).toBe(
      "Use at least one Latin letter and one digit without special characters"
    );
    expect(observedInsuredVinError("1ABCD23EFG456789I", "ar")).toBe(
      "لا يمكن أن يحتوي رقم القاعدة على الأحرف I أو O أو Q"
    );
    expect(observedInsuredVinError(valid, "en")).toBeNull();
  });

  it("keeps the adapter free of source runtime, network, storage, and user-state reads", () => {
    const source = readFileSync(
      new URL("./car-insured-observed-controls.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(/fetch\s*\(|XMLHttpRequest|FormData|WebSocket/);
    expect(source).not.toMatch(
      /localStorage|sessionStorage|indexedDB|document\.cookie/
    );
    expect(source).not.toMatch(/import\s+.*(?:source|session|message)/i);
  });
});
