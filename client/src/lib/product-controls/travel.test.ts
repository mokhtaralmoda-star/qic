import { describe, expect, it } from "vitest";
import {
  formatTravelDate,
  isTravelContactsRoute,
  isTravelLandingRoute,
  maximumTravelDays,
  travelQueryFromState,
  travelStateFromQuery,
  TRAVEL_PUBLIC_QUERY_KEYS,
} from "./travel";

describe("travel public controls", () => {
  it("guards only the captured landing and contacts routes", () => {
    expect(isTravelLandingRoute("/ar/travel-insurance")).toBe(true);
    expect(
      isTravelLandingRoute("/en/travel-insurance?destination=worldwide")
    ).toBe(true);
    expect(
      isTravelContactsRoute("/ar/travel-insurance/outbound/contacts")
    ).toBe(true);
    expect(isTravelLandingRoute("/ar/travel-insurance/outbound/contacts")).toBe(
      false
    );
    expect(
      isTravelContactsRoute("/ar/travel-insurance/outbound/contacts/next")
    ).toBe(false);
  });

  it("carries only public source-form values and never contact data", () => {
    const query = travelQueryFromState({
      tripType: "single",
      destination: "worldwide",
      departure: "2026-11-20",
      returnDate: "2026-12-01",
      travelers: 1,
    });
    const params = new URLSearchParams(query);
    expect([...params.keys()]).toEqual(TRAVEL_PUBLIC_QUERY_KEYS);
    expect(params.get("destination")).toBe("worldwide");
    expect(params.get("departure")).toBe("2026-11-20");
    expect(params.get("return")).toBe("2026-12-01");
    expect(params.has("email")).toBe(false);
    expect(params.has("phone")).toBe(false);
    expect(params.has("name")).toBe(false);
  });

  it("accepts only the observed public date range and destination keys", () => {
    expect(
      travelStateFromQuery(
        "tripType=single&destination=worldwide&departure=2026-11-20&return=2026-12-01&travelers=1&phone=%2B97400000000"
      )
    ).toEqual({
      tripType: "single",
      destination: "worldwide",
      departure: "2026-11-20",
      returnDate: "2026-12-01",
      travelers: 1,
    });
    expect(
      travelStateFromQuery("destination=not-observed&departure=2025-01-01")
    ).toEqual({
      tripType: "single",
      destination: null,
      departure: null,
      returnDate: null,
      travelers: 1,
    });
  });

  it("formats the observed November and December selections in both locales", () => {
    expect(formatTravelDate("ar", "2026-11-20")).toBe("20 نوفمبر 2026");
    expect(formatTravelDate("ar", "2026-12-01")).toBe("1 ديسمبر 2026");
    expect(formatTravelDate("en", "2026-11-20")).toBe("20 November 2026");
    expect(formatTravelDate("en", "2026-12-01")).toBe("1 December 2026");
    expect(formatTravelDate("en", null)).toBe("");
  });

  it("uses the public destination rule for the single-trip day cap", () => {
    expect(maximumTravelDays("worldwide")).toBe(60);
    expect(maximumTravelDays("worldwide-all")).toBe(60);
    expect(maximumTravelDays("usa")).toBe(60);
    expect(maximumTravelDays("gcc")).toBe(90);
    expect(maximumTravelDays("schengen")).toBe(90);
    expect(maximumTravelDays("uk")).toBe(90);
    expect(maximumTravelDays(null)).toBe(90);
  });
});
