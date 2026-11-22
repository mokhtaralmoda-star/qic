import { describe, expect, it } from "vitest";
import { accidentsRouteKind } from "./accidents";
import { accidentsIdMembersPath } from "./accidents-user-id";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

describe("source-backed members routing", () => {
  it.each(["ar", "en"] as const)(
    "classifies and connects the %s members page",
    locale => {
      const path = accidentsIdMembersPath(locale);
      expect(path).toBe(`/${locale}/personal-accident-insurance/members`);
      expect(path).not.toMatch(/[?#]/);
      expect(accidentsRouteKind(path)).toBe("members");
      const members = captureForPath(path)!;
      expect(members.productId).toBe("accidents");
      expect(members.locale).toBe(locale);
      expect(previousCapturedPath(members, "personal-accident-insurance")).toBe(
        `/${locale}/personal-accident-insurance/user-id`
      );
      expect(nextCapturedPath(members)).toBe(
        `/${locale}/personal-accident-insurance/user-startdate`
      );
      expect(
        nextCapturedPath(
          captureForPath(`/${locale}/personal-accident-insurance/user-id`)!
        )
      ).toBe(path);
    }
  );
  it("does not invent a plan-selection capture or worker continuation", () => {
    expect(
      captureForPath("/ar/personal-accident-insurance/payment-select-plan")
    ).toBeNull();
    expect(
      accidentsRouteKind("/ar/personal-accident-insurance/payment-select-plan")
    ).toBe("unknown");
  });
});
