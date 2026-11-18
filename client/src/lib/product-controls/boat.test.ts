import { describe, expect, it } from "vitest";
import {
  boatPhoneError,
  boatPlanForTabIndex,
  boatPolicyHref,
  isValidBoatPhone,
  normalizeBoatPhone,
} from "./boat";

describe("source-backed boat landing rules", () => {
  it("normalizes Qatar phone values to the source 974 plus subscriber digits", () => {
    expect(normalizeBoatPhone("+974 3000 0000")).toBe("97430000000");
    expect(normalizeBoatPhone("3000 0000")).toBe("97430000000");
    expect(normalizeBoatPhone("٠٥٠٠ ٠٠٠٠")).toBe("97405000000");
    expect(normalizeBoatPhone("")).toBe("");
  });

  it("enforces the published 3/5/6/7 Qatar subscriber prefixes", () => {
    for (const prefix of ["3", "5", "6", "7"])
      expect(isValidBoatPhone(`+974 ${prefix}000 0000`)).toBe(true);
    expect(isValidBoatPhone("+974 1000 0000")).toBe(false);
    expect(isValidBoatPhone("+974 3000 000")).toBe(false);
  });

  it("keeps the exact observed empty-submit errors localized", () => {
    expect(boatPhoneError("ar", "")).toBe("أدخل رقم جوالك");
    expect(boatPhoneError("en", "")).toBe("Enter your mobile number");
  });

  it("maps the two observed tabs to their published wording PDFs", () => {
    expect(boatPlanForTabIndex(0)).toBe("comprehensive");
    expect(boatPlanForTabIndex(1)).toBe("third_party_liability");
    expect(boatPolicyHref("comprehensive")).toBe(
      "https://qic.online/pdf/PleasureOwn_Wordings.pdf"
    );
    expect(boatPolicyHref("third_party_liability")).toBe(
      "https://qic.online/pdf/PleasureTP_Wordings.pdf"
    );
  });
});
