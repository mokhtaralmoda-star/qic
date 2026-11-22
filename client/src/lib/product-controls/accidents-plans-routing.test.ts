import { describe, expect, it } from "vitest";
import { accidentsRouteKind } from "./accidents";
import { accidentsContactsPlansPath } from "./accidents-contacts";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

describe("v44 local contacts-to-plans reference edge", () => {
  it.each(["ar", "en"] as const)(
    "connects %s without a private URL payload",
    locale => {
      const path = accidentsContactsPlansPath(locale);
      expect(path).toBe(
        `/${locale}/personal-accident-insurance/payment-select-plan`
      );
      expect(path).not.toMatch(/[?#]/);
      expect(accidentsRouteKind(`${path}?phone=ignored#email`)).toBe("plans");
      const contacts = captureForPath(
        `/${locale}/personal-accident-insurance/user-contacts`
      )!;
      const plans = captureForPath(path)!;
      expect(nextCapturedPath(contacts)).toBe(path);
      expect(plans).toMatchObject({
        locale,
        productId: "accidents",
        provenance: "public-template",
        entry: false,
      });
      expect(previousCapturedPath(plans, "personal-accident-insurance")).toBe(
        `/${locale}/personal-accident-insurance/user-contacts`
      );
      expect(plans.blocker).toMatch(
        locale === "ar" ? /مرجع اللقطة/ : /screenshot references/
      );
      expect(nextCapturedPath(plans)).toBeNull();
      expect(
        captureForPath(`/${locale}/personal-accident-insurance/quote`)
      ).toBeNull();
    }
  );
});
