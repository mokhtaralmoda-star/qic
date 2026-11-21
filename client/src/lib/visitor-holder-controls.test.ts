import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  filterVisitorHolderCountries,
  getVisitorHolderCountries,
  isValidVisitorHolderDate,
  isValidVisitorHolderEmail,
  isValidVisitorHolderName,
  isValidVisitorHolderPassport,
  isValidVisitorHolderPhone,
  normalizeVisitorHolderName,
  normalizeVisitorHolderPassport,
  visitorHolderBirthBounds,
  visitorHolderLocalNotice,
  visitorHolderPassportExpiryBounds,
} from "./visitor-holder-controls";

const source = readFileSync(
  new URL("./visitor-holder-controls.ts", import.meta.url),
  "utf8"
);

const today = new Date(2026, 10, 21);

import {
  parseVisitorHolderDate,
  formatVisitorHolderDate,
  visitorHolderDefaultBirthDate,
} from "./visitor-holder-date";

it("accepts native manual DD/MM/YYYY and rejects impossible dates", () => {
  expect(parseVisitorHolderDate("21/11/1991")).toEqual(new Date(1991, 10, 21));
  expect(parseVisitorHolderDate("٢١/١١/١٩٩١")).toEqual(new Date(1991, 10, 21));
  expect(parseVisitorHolderDate("31/02/2026")).toBeNull();
  expect(formatVisitorHolderDate(new Date(1991, 10, 21))).toBe("21/11/1991");
  expect(visitorHolderDefaultBirthDate()).toEqual(new Date(1991, 0, 1));
  expect(
    isValidVisitorHolderDate("21/11/1991", visitorHolderBirthBounds(today))
  ).toBe(true);
});

describe("v25 visitor holder pure rules", () => {
  it("uses the exact DOB and passport-expiry bounds without life DOB rules", () => {
    const birth = visitorHolderBirthBounds(today);
    expect(birth.min).toEqual(new Date(1926, 10, 22));
    expect(birth.max).toEqual(new Date(2026, 10, 21));
    expect(visitorHolderPassportExpiryBounds(today)).toEqual({
      min: new Date(2026, 10, 21),
      max: new Date(2070, 0, 1),
    });
    expect(isValidVisitorHolderDate("21 November 1926", birth)).toBe(false);
    expect(isValidVisitorHolderDate("22 November 1926", birth)).toBe(true);
  });

  it("matches the source name and passport masks and validators", () => {
    expect(normalizeVisitorHolderName("  A__  Li9  ")).toBe(" A Li ");
    expect(isValidVisitorHolderName("A Li")).toBe(true);
    expect(isValidVisitorHolderName("   ")).toBe(false);
    expect(normalizeVisitorHolderPassport("ab-12 z")).toBe("AB12Z");
    expect(isValidVisitorHolderPassport("123456")).toBe(true);
    expect(isValidVisitorHolderPassport("AB12Z")).toBe(true);
    expect(isValidVisitorHolderPassport("ABCDE")).toBe(false);
    expect(isValidVisitorHolderPassport("ABC-12")).toBe(true);
  });

  it("keeps email and phone validation local and source-backed", () => {
    expect(isValidVisitorHolderEmail("holder@example.test")).toBe(true);
    expect(isValidVisitorHolderEmail("holder.example.test")).toBe(false);
    expect(isValidVisitorHolderPhone("+974 3123 4567", "qa")).toBe(true);
    expect(isValidVisitorHolderPhone("+974 2123 4567", "qa")).toBe(false);
    // No length is invented for a non-Qatar picker country.
    expect(isValidVisitorHolderPhone("+93 1", "af")).toBe(true);
    expect(isValidVisitorHolderPhone("", "af")).toBe(false);
  });
});

describe("v25 visitor holder country catalogue", () => {
  it("has the two complete static catalogues and source ordering", () => {
    for (const locale of ["ar", "en"] as const) {
      const countries = getVisitorHolderCountries(locale);
      expect(countries).toHaveLength(237);
      expect(
        countries.every(country => !["990", "992"].includes(country.code))
      ).toBe(true);
      expect(
        countries.slice(0, 5).every(country => country.popularCountry > 0)
      ).toBe(true);
    }
    const english = getVisitorHolderCountries("en");
    const qatar = english.find(country => country.code === "634");
    expect(qatar?.desc).toBe("Qatar");
    expect(filterVisitorHolderCountries(english, "accra", "en")).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "288" })])
    );
    expect(filterVisitorHolderCountries(english, "قطر", "en")).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "634" })])
    );
  });
});

describe("v25 visitor holder controller contract", () => {
  it("uses only the public handoff, private owned controls, and idempotent cleanup", () => {
    for (const contract of [
      "consumeVisitorFlowHandoff",
      'data-original-flow-product="visitors"',
      'data-product-id="visitors"',
      "data-local-visitor-holder-info",
      "data-local-visitor-holder-submit",
      "data-local-visitor-holder-back",
      'data-native-widget="${name}"',
      "installVisitorPhoneCountries",
      "installVisitorPhoneFocus",
      "installLifeClassicDatepicker",
      "stopImmediatePropagation",
      "clearVisitorFlowHandoff",
      "if (cleaned) return",
    ])
      expect(source).toContain(contract);
    expect(source).not.toMatch(
      /localStorage|sessionStorage|document\.cookie|fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|form\.submit\s*\(/i
    );
  });

  it("keeps real privacy and generic navigation outside the private owned selector", () => {
    expect(source).toContain("data-local-visitor-holder-submit");
    expect(source).toContain("data-local-visitor-holder-back");
    expect(source).not.toContain("input[type=checkbox]");
    expect(source).toContain("context.navigate(`/${locale}/visitors`)");
    expect(source).toContain(
      'field.closest<HTMLElement>("[data-native-widget]")'
    );
    expect(source).toContain('scopeSelector: "[data-native-widget]"');
    expect(visitorHolderLocalNotice("en")).toContain(
      "no quote or insurance policy"
    );
    expect(visitorHolderLocalNotice("ar")).toContain("معاينة محلية");
  });
});
