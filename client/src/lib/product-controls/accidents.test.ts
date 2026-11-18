import { describe, expect, it } from "vitest";
import {
  accidentsContinuationPath,
  accidentsRouteKind,
} from "./accidents";

describe("accidents source-backed route contract", () => {
  it("recognizes the captured landing and full-name routes in both URL forms", () => {
    expect(accidentsRouteKind("/ar/personal-accident-insurance")).toBe("landing");
    expect(accidentsRouteKind("personal-accident-insurance/flow?x=ignored")).toBe(
      "landing",
    );
    expect(
      accidentsRouteKind("/en/personal-accident-insurance/user-name?source=ignored"),
    ).toBe("name-gate");
    expect(accidentsRouteKind("/en/personal-accident-insurance/quote")).toBe(
      "unknown",
    );
  });

  it("continues only the two observed branches to the protected name gate", () => {
    expect(
      accidentsContinuationPath("ar", "individual", "/ar/personal-accident-insurance"),
    ).toBe("/ar/personal-accident-insurance/user-name");
    expect(
      accidentsContinuationPath("en", "family", "personal-accident-insurance"),
    ).toBe("/en/personal-accident-insurance/user-name");
    expect(accidentsContinuationPath("ar", "worker")).toBeNull();
    expect(accidentsContinuationPath("en", "family-worker")).toBeNull();
    expect(accidentsContinuationPath("en", null)).toBeNull();
  });

  it("does not carry unobserved or private query values into the local route", () => {
    expect(
      accidentsContinuationPath(
        "ar",
        "individual",
        "/ar/personal-accident-insurance?phone=97455555555&name=private",
      ),
    ).toBe("/ar/personal-accident-insurance/user-name");
  });
});
