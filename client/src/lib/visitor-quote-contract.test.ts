import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";
import { productForPath } from "./local-pages";
import quoteCopy from "./visitor-quote-copy.json";

const locales = ["ar", "en"] as const;
type Locale = (typeof locales)[number];

type LocalizedQuoteCopy = {
  labels: Record<string, string>;
  quote: {
    mandatory_block: {
      header: string;
      annotation_1: string;
      cover_1: { name: string; limit: string };
      cover_2: { name: string; limit: string };
      cover_3: { name: string; limit: string };
      price_annotation: string;
      payout_limit: string;
      included: string;
    };
    inbound_block: {
      recommend_label: string;
      header: string;
      annotation: string;
      cover_1: { name: string; limit: string };
      cover_2: { name: string; limit: string };
      cover_3: { name: string; limit: string };
      cover_4: { name: string; limit: string };
      cover_5: { name: string; limit: string };
      price_annotation: string;
      payout_limit: string;
      button: { off: string; on: string };
    };
  };
  health_popup: unknown;
  trip_popup: unknown;
};

const copy = quoteCopy as Record<Locale, LocalizedQuoteCopy>;
const templatePath = (locale: Locale) =>
  new URL(`./original-flows/visitors/${locale}-quote.html`, import.meta.url);
const template = (locale: Locale) =>
  readFileSync(templatePath(locale), "utf8");
const controllerSource = readFileSync(
  new URL("./visitor-quote-controls.ts", import.meta.url),
  "utf8"
);

function countMatches(source: string, pattern: RegExp): number {
  return [...source.matchAll(pattern)].length;
}

function extractTemplate(source: string, kind: "health" | "inbound"): string {
  const start = source.indexOf(`<template data-local-quote-modal="${kind}">`);
  if (start < 0)
    throw new Error(`Missing ${kind} quote modal template`);
  const end = source.indexOf("</template>", start);
  if (end < 0) throw new Error(`Unclosed ${kind} quote modal template`);
  return source.slice(start, end + "</template>".length);
}

function extractComponent(source: string, component: string): string {
  const start = source.indexOf(`data-source-component="${component}"`);
  if (start < 0) throw new Error(`Missing ${component} source component`);
  const tagStart = source.lastIndexOf("<", start);
  const end = source.indexOf("</article>", start);
  if (tagStart < 0 || end < 0)
    throw new Error(`Unclosed ${component} source component`);
  return source.slice(tagStart, end + "</article>".length);
}

function flattenStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flattenStrings);
  if (value && typeof value === "object")
    return Object.values(value).flatMap(flattenStrings);
  return [];
}

function renderedText(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function quoteSourceCopy(locale: Locale): string[] {
  const localized = copy[locale];
  const mandatory = localized.quote.mandatory_block;
  const inbound = localized.quote.inbound_block;
  return [
    ...flattenStrings(mandatory),
    inbound.recommend_label,
    inbound.header,
    inbound.annotation,
    inbound.cover_1.name,
    inbound.cover_1.limit,
    inbound.cover_2.name,
    inbound.cover_2.limit,
    inbound.cover_3.name,
    inbound.cover_3.limit,
    inbound.cover_4.name,
    inbound.cover_4.limit,
    inbound.cover_5.name,
    inbound.cover_5.limit,
    inbound.price_annotation,
    inbound.payout_limit,
    inbound.button.off,
    ...flattenStrings(localized.health_popup),
    ...flattenStrings(localized.trip_popup),
  ];
}

function renderedQuoteLabelStrings(locale: Locale): string[] {
  const labels = copy[locale].labels;
  return [
    labels.policy_date,
    labels.qlm_quote_header,
    labels.qlm_phone,
    labels.qlm_nationality,
    labels.qlm_country,
    labels.qlm_passport,
    labels.qlm_passport_exp,
    labels.qlm_relationship,
    labels.qic_user_dob,
    labels.qic_user_gender,
    labels.qic_user_contacts_email,
    labels.qic_quote_learn_more,
    labels.qic_quote_payment_select,
    labels.qic_quote_payment_bank_card,
    labels.qic_quote_payment_naps,
    labels.qic_quote_checkout_total,
    labels.qic_qar,
    labels.qlm_add_visitor,
    labels.qlm_delete,
  ];
}

function localAssetPaths(source: string): string[] {
  return [
    ...source.matchAll(/(?:src|href)="(\/qic-[^"?#]+)"/g),
  ].map(match => match[1]);
}

function publicAssetPath(assetPath: string): string {
  return fileURLToPath(
    new URL(`../../public${assetPath}`, import.meta.url)
  );
}

describe("Visitors quote source contract", () => {
  it("registers both local quote routes with the visitors product", () => {
    for (const locale of locales) {
      const path = `/${locale}/visitors/quote`;
      expect(captureForPath(path)).toMatchObject({
        productId: "visitors",
        locale,
        route: "visitors/quote",
        htmlKey: `visitors/${locale}-quote.html`,
        styleHref: "/qic-pages/visitors-quote.css?v=quote-v28-r2",
        provenance: "public-template",
      });
      expect(productForPath(path)?.id).toBe("visitors");
    }
  });

  it("keeps the native flow header in its container and uses a Quote heading-2", () => {
    for (const locale of locales) {
      const source = template(locale);
      expect(source).toMatch(
        new RegExp(
          `<main[^>]+data-local-visitor-quote[^>]+data-locale="${locale}"[^>]+data-product-id="visitors"`
        )
      );
      expect(source).toMatch(
        /<section class="flow[^\"]*flow--quote[^"]*"[^>]*>[\s\S]*?<div class="flow__container"[^>]*>[\s\S]*?<div class="flow__header"/
      );
      expect(source).toMatch(
        /<h1[^>]*class="[^"]*\bheading-2\b[^"]*"[^>]*data-source-i18n-key="qlm_quote_header"/
      );
      expect(source).toContain('data-source-component="QuoteSection"');
      expect(source).toContain('data-source-component="QuoteInsuredList"');
    }
  });

  it("keeps Health and Inbound as native source offers with exact copy, rows, and unknown prices", () => {
    for (const locale of locales) {
      const source = template(locale);
      const localized = copy[locale];
      const health = extractComponent(source, "HealthCoverage");
      const inbound = extractComponent(source, "InboundAddon");

      for (const value of [
        ...renderedQuoteLabelStrings(locale),
        ...quoteSourceCopy(locale),
      ]) {
        expect(source, `${locale} missing source copy: ${value}`).toContain(
          value
        );
      }

      expect(health).toContain(
        localized.quote.mandatory_block.annotation_1
      );
      expect(
        countMatches(
          health,
          /class="ds-cell product-card-content__row"/g
        )
      ).toBe(3);
      for (const limit of ["35,000", "50,000", "10,000"])
        expect(health).toContain(limit);

      expect(
        countMatches(
          inbound,
          /class="ds-cell product-card-content__row"/g
        )
      ).toBe(5);
      expect(inbound).toContain(
        localized.quote.inbound_block.annotation
      );
      expect(localized.quote.inbound_block.button).toEqual({
        off: locale === "ar" ? "إضافة" : "Add",
        on: locale === "ar" ? "تمت الإضافة" : "Added",
      });

      const prices = [
        ...source.matchAll(
          /<[^>]*data-local-quote-price[^>]*>([\s\S]*?)<\/[a-z0-9-]+>/gi
        ),
      ].map(match => renderedText(match[1]));
      expect(prices.length).toBeGreaterThan(0);
      for (const price of prices) {
        expect(price).toMatch(/^—/u);
        expect(price).not.toMatch(/\d/);
        expect(price).not.toContain("0");
      }
    }
  });

  it("keeps Health More at five included and two excluded items, without CoversPopup limits, and Trip More at three sections", () => {
    for (const locale of locales) {
      const source = template(locale);
      const healthModal = extractTemplate(source, "health");
      const inboundModal = extractTemplate(source, "inbound");
      const healthSections = [
        ...healthModal.matchAll(
          /<section class="info-card-popup"[\s\S]*?<\/section>/g
        ),
      ].map(match => match[0]);
      const inboundSections = [
        ...inboundModal.matchAll(
          /<section class="info-card-popup"[\s\S]*?<\/section>/g
        ),
      ].map(match => match[0]);

      expect(healthSections).toHaveLength(2);
      expect(
        countMatches(healthSections[0], /class="ds-cell info-card-popup__item"/g)
      ).toBe(5);
      expect(
        countMatches(healthSections[1], /class="ds-cell info-card-popup__item"/g)
      ).toBe(2);
      expect(inboundSections).toHaveLength(3);
      expect(
        inboundSections.map(section =>
          countMatches(section, /class="ds-cell info-card-popup__item"/g)
        )
      ).toEqual([4, 3, 3]);

      expect(source).not.toMatch(
        /data-local-quote-public-limits|covers-modal__limits|Limits information|Maximum QAR 150,000|حدود التأمين/
      );
    }
  });

  it("preserves Add/Edit/Remove hooks, native SVG/assets, and no text-glyph fallbacks", () => {
    for (const locale of locales) {
      const source = template(locale);
      for (const [action, dataTest] of [
        ["add", "add-user-button"],
        ["edit", "edit-user-button"],
        ["remove", "remove-user-button"],
      ]) {
        expect(source).toContain(`data-local-quote-action="${action}"`);
        expect(source).toContain(`data-test="${dataTest}"`);
      }
      expect(source).toContain('data-local-quote-action="expand"');
      expect(source).toContain('data-local-quote-action="inbound-toggle"');
      expect(source).toContain('data-test="inbound-addon-add-button"');
      expect(source).toContain('data-local-quote-addon-label=""');
      expect(source).toContain('data-local-quote-addon-icon=""');
      expect(source).toContain('data-local-extra-visitor-only=""');
      expect(source).toMatch(
        /data-local-extra-visitor-only=""[^>]*data-local-quote-action="remove"[^>]*hidden/
      );

      expect(countMatches(source, /<svg\b/gi)).toBeGreaterThan(0);
      expect(renderedText(source)).not.toMatch(/[✓✎×+]/u);
      for (const assetPath of localAssetPaths(source))
        expect(
          existsSync(publicAssetPath(assetPath)),
          `${locale} missing local quote asset ${assetPath}`
        ).toBe(true);
    }
  });

  it("keeps quote controls free of external QIC submission and persistence machinery", () => {
    expect(controllerSource).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|navigator\.sendBeacon|https?:\/\//i
    );
    expect(controllerSource).toContain(
      'quote.inbound_block.button.${addonSelected ? "on" : "off"}'
    );
  });
});
