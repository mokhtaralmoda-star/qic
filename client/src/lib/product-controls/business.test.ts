import { describe, expect, it } from "vitest";
import {
  BUSINESS_EMPTY_ERRORS,
  BUSINESS_TYPE_OPTIONS,
  normalizeBusinessAddress,
  validateBusinessCallback,
} from "./business";

describe("business source controls", () => {
  it("keeps the nine published business types in source order", () => {
    expect(BUSINESS_TYPE_OPTIONS.map(option => option.en)).toEqual([
      "Shops",
      "Restaurants",
      "Offices",
      "Contractors",
      "Schools",
      "Garages",
      "Saloons",
      "Gyms",
      "Clinics",
    ]);
    expect(BUSINESS_TYPE_OPTIONS.map(option => option.ar)).toEqual([
      "المتاجر",
      "المطاعم",
      "المكاتب",
      "المقاولات",
      "المدارس",
      "الكراجات",
      "الصالونات",
      "الصالات الرياضية",
      "العيادات",
    ]);
  });

  it("matches the observed empty callback errors and does not add address/email errors", () => {
    expect(
      validateBusinessCallback("ar", {
        companyName: "",
        phone: "",
        businessType: "",
      })
    ).toEqual(BUSINESS_EMPTY_ERRORS.ar);
    expect(
      validateBusinessCallback("en", {
        companyName: "",
        phone: "",
        businessType: "",
      })
    ).toEqual(BUSINESS_EMPTY_ERRORS.en);
    expect(
      validateBusinessCallback("en", {
        companyName: "Acme",
        phone: "+974 3333 3333",
        businessType: "Shops",
      })
    ).toEqual({});
  });

  it("uses the published source boundary for address normalization", () => {
    expect(normalizeBusinessAddress("  Office  ")).toBe("Office");
    expect(normalizeBusinessAddress("x".repeat(121))).toHaveLength(120);
  });
});
