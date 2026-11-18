import { describe, expect, it } from "vitest";
import {
  RETIREMENT_EMPTY_VALIDATION_COPY,
  RETIREMENT_NOT_SENT_NOTICE,
  validateRetirementOffer,
} from "./retirement";

describe("retirement public inline offer validation", () => {
  it("reproduces the observed Arabic empty-click errors in source order", () => {
    expect(
      validateRetirementOffer(
        { fullName: "", phone: "", email: "", privacyAgreed: false },
        "ar"
      )
    ).toEqual({
      fullName: "املأ الحقل",
      phone: "أدخل رقم جوالك",
      privacy: "يرجى الموافقة على الشروط للمتابعة",
      firstInvalid: "full-name",
      valid: false,
    });
  });

  it("does not invent an email error or a stricter phone regex", () => {
    expect(
      validateRetirementOffer(
        {
          fullName: "Local preview",
          phone: "123",
          email: "not-an-email",
          privacyAgreed: true,
        },
        "ar"
      )
    ).toEqual({
      fullName: null,
      phone: null,
      privacy: null,
      firstInvalid: null,
      valid: true,
    });
  });

  it("keeps the English error surface unknown rather than fabricating translated copy", () => {
    expect(RETIREMENT_EMPTY_VALIDATION_COPY.en).toEqual({
      "full-name": null,
      phone: null,
      privacy: null,
    });
    expect(
      validateRetirementOffer(
        { fullName: "", phone: "", privacyAgreed: false },
        "en"
      )
    ).toMatchObject({
      firstInvalid: "full-name",
      valid: false,
      fullName: null,
      phone: null,
      privacy: null,
    });
  });

  it("requires only the three observed required fields", () => {
    expect(
      validateRetirementOffer(
        { fullName: "  ", phone: "+974 0000 0000", privacyAgreed: true },
        "ar"
      )
    ).toMatchObject({
      fullName: "املأ الحقل",
      phone: null,
      privacy: null,
      firstInvalid: "full-name",
      valid: false,
    });
    expect(
      validateRetirementOffer(
        { fullName: "Local preview", phone: "0000", privacyAgreed: false },
        "ar"
      )
    ).toMatchObject({
      fullName: null,
      phone: null,
      privacy: "يرجى الموافقة على الشروط للمتابعة",
      firstInvalid: "privacy",
      valid: false,
    });
  });

  it("exposes a local no-submit notice instead of a quote or success claim", () => {
    expect(RETIREMENT_NOT_SENT_NOTICE.ar).toContain("لم يتم إرسال");
    expect(RETIREMENT_NOT_SENT_NOTICE.en).toContain("no quote request was sent");
  });
});
