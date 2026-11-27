import { describe, expect, it } from "vitest";
import {
  bodyClassFromVehicleTypeIndex,
  carValueBounds,
  clampCarValue,
  comprehensiveTariffs,
  estimateCarValue,
  formatQar,
  quoteCarPlans,
  splitInstallments,
  tplAnnual,
  tplPlusAnnual,
  type CarPriceInput,
} from "./car-market-price";

const sedan = (over: Partial<CarPriceInput> = {}): CarPriceInput => ({
  make: "Toyota",
  modelYear: 2024,
  cylinders: 4,
  seats: 5,
  body: "standard",
  currentYear: 2026,
  ...over,
});

describe("car market price model", () => {
  it("uses the published TPL starting table by engine size and body", () => {
    expect(tplAnnual(sedan({ cylinders: 4 }))).toBe(400);
    expect(tplAnnual(sedan({ cylinders: 6 }))).toBe(500);
    expect(tplAnnual(sedan({ cylinders: 8 }))).toBe(600);
    expect(tplAnnual(sedan({ cylinders: 12 }))).toBe(800);
    expect(tplAnnual(sedan({ cylinders: 4, body: "suv" }))).toBe(500);
    expect(tplAnnual(sedan({ cylinders: 8, body: "sport" }))).toBe(800);
    expect(tplAnnual(sedan({ cylinders: 12, body: "suv" }))).toBe(1200);
  });

  it("never goes below the QAR 400 TPL minimum and loads big passenger cars", () => {
    expect(tplAnnual(sedan({ cylinders: null, seats: null }))).toBe(400);
    expect(tplAnnual(sedan({ seats: 7 }))).toBe(420);
    expect(tplAnnual(sedan({ seats: 14 }))).toBe(460);
  });

  it("prices TPL Plus as TPL plus the own-damage limit share by age", () => {
    expect(tplPlusAnnual(sedan(), 54200)).toBe(700);
    expect(tplPlusAnnual(sedan({ modelYear: 2011 }), 10300)).toBe(850);
    // the limit is capped by the car value
    expect(tplPlusAnnual(sedan({ modelYear: 2011 }), 3000)).toBeLessThan(850);
  });

  it("keeps the comprehensive floor at QAR 1,100 and collapses equal prices", () => {
    const cheap = comprehensiveTariffs(sedan({ modelYear: 2005 }), 4900);
    expect(cheap).toHaveLength(1);
    expect(cheap[0].annual).toBe(1100);
    expect(cheap[0].deductible).toBe(500);
  });

  it("gives ascending tariffs where a higher excess lowers the premium", () => {
    const tariffs = comprehensiveTariffs(sedan(), 54200);
    expect(tariffs.length).toBeGreaterThan(1);
    for (let i = 1; i < tariffs.length; i += 1) {
      expect(tariffs[i].annual).toBeGreaterThan(tariffs[i - 1].annual);
      expect(tariffs[i].deductible).toBeLessThan(tariffs[i - 1].deductible);
    }
  });

  it("splits installments into 12 payments that add up to the annual price", () => {
    const parts = splitInstallments(1463);
    expect(parts.monthly).toBe(121);
    expect(parts.today + parts.monthly * parts.payments).toBe(1463);
    expect(parts.payments).toBe(11);
    expect(parts.total).toBe(1463);
  });

  it("estimates a higher value for bigger, newer and premium cars", () => {
    const sunny = estimateCarValue(sedan({ make: "Nissan", modelYear: 2026 }));
    const older = estimateCarValue(sedan({ make: "Nissan", modelYear: 2016 }));
    const suv = estimateCarValue(
      sedan({ make: "Nissan", modelYear: 2026, body: "suv", cylinders: 6 })
    );
    expect(sunny).toBeGreaterThan(older);
    expect(suv).toBeGreaterThan(sunny);
    expect(estimateCarValue(sedan({ modelYear: 1990 }))).toBeGreaterThanOrEqual(
      3000
    );
  });

  it("clamps an entered car value to the slider range", () => {
    const bounds = carValueBounds(10000);
    expect(bounds.min).toBe(6000);
    expect(bounds.max).toBe(15000);
    expect(clampCarValue(1, bounds)).toBe(6000);
    expect(clampCarValue(99999999, bounds)).toBe(15000);
    expect(clampCarValue(9876.4, bounds)).toBe(9876);
  });

  it("quotes all three plans from the inputs and reacts to the car value", () => {
    const base = quoteCarPlans(sedan());
    expect(base.tpl.annual).toBe(400);
    expect(base.comprehensive.cheapest.annual).toBe(
      base.comprehensive.tariffs[0].annual
    );
    expect(base.carValueEstimated).toBe(true);
    const richer = quoteCarPlans(sedan({ carValue: base.bounds.max }));
    expect(richer.carValueEstimated).toBe(false);
    expect(richer.comprehensive.cheapest.annual).toBeGreaterThan(
      base.comprehensive.cheapest.annual
    );
    expect(richer.comprehensive.ownDamageLimit).toBe(base.bounds.max);
  });

  it("flags comprehensive as unavailable past 15 years", () => {
    expect(
      quoteCarPlans(sedan({ modelYear: 2010 })).comprehensive.available
    ).toBe(false);
    expect(
      quoteCarPlans(sedan({ modelYear: 2012 })).comprehensive.available
    ).toBe(true);
  });

  it("maps the vehicle-type dropdown position to a body class", () => {
    expect(bodyClassFromVehicleTypeIndex(1)).toBe("standard");
    expect(bodyClassFromVehicleTypeIndex(2)).toBe("suv");
    expect(bodyClassFromVehicleTypeIndex(6)).toBe("sport");
    expect(bodyClassFromVehicleTypeIndex(8)).toBe("commercial");
    expect(bodyClassFromVehicleTypeIndex(null)).toBe("standard");
  });

  it("formats QAR with thousands separators", () => {
    expect(formatQar(54200)).toBe("54,200");
  });
});
