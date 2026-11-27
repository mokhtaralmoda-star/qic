/**
 * Local Qatar-market estimate for the three car plans (TPL, TPL Plus, Comprehensive).
 *
 * The original site prices every quote on the server (it needs a phone number, an OTP
 * and the Istimara), so these numbers are NOT a QIC tariff. They are a transparent,
 * deterministic formula built from the public figures that QIC and the Qatar market
 * publish:
 *  - QIC: TPL starts from QAR 400 and comprehensive from QAR 1,100 online, with 10% off
 *    for buying online (qic.online/en/car-insurance).
 *  - Market published TPL starting prices by engine size and body (4 cyl 400/500,
 *    6 cyl 500/600, 8 cyl 600/800, more than 8 cyl 800/1,200 for saloon / 4x4-sports).
 *  - Comprehensive is priced as a share of the insured value (about 2% to 4%+), higher
 *    for older cars, 4x4 / sports bodies and large engines, lower with a higher excess.
 *  - The TPL Plus own-damage limit is QAR 5,000 with QAR 350 excess (source plans page).
 *  - Coins: 100 for Comprehensive, 70 for TPL products (public QIC coins campaign).
 * Everything stays in memory; nothing is sent anywhere.
 */
export const CAR_MARKET_PRICE_PROVENANCE = "market-estimate" as const;

export const TPL_MINIMUM = 400;
export const COMPREHENSIVE_MINIMUM = 1100;
export const ONLINE_DISCOUNT = 0.1;
export const TPL_PLUS_OWN_DAMAGE_LIMIT = 5000;
export const TPL_PLUS_DEDUCTIBLE = 350;
export const COMPREHENSIVE_MAX_AGE = 15;
export const COINS = { comprehensive: 100, tplPlus: 70, tpl: 70 } as const;

export type CarBodyClass = "standard" | "suv" | "sport" | "commercial";
export type CarMakeTier = "economy" | "mid" | "premium" | "ultra";

/**
 * Vehicle-type dropdown order of the source form (same order in Arabic and English):
 * Crossover, Sedan, SUV, Pickup < 1t, Pickup > 1t, Coupe, Sports, Hatchback, Bus, Van,
 * Ambulance, Truck, Motorcycle, Truck box, Heavy truck.
 */
const BODY_BY_VEHICLE_TYPE_INDEX: CarBodyClass[] = [
  "standard",
  "standard",
  "suv",
  "suv",
  "suv",
  "sport",
  "sport",
  "standard",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
];

export function bodyClassFromVehicleTypeIndex(
  index: number | null | undefined
): CarBodyClass {
  if (index == null || !Number.isInteger(index) || index < 0) return "standard";
  return BODY_BY_VEHICLE_TYPE_INDEX[index] ?? "commercial";
}

const ULTRA = [
  "bentley",
  "rolls-royce",
  "rolls royce",
  "ferrari",
  "lamborghini",
  "maserati",
  "aston martin",
  "mclaren",
  "bugatti",
  "lotus",
  "maybach",
  "بنتلي",
  "رولز",
  "فيراري",
  "لامبورغيني",
  "لامبورجيني",
  "مازيراتي",
  "استون مارتن",
  "أستون مارتن",
  "ماكلارين",
];
const PREMIUM = [
  "mercedes",
  "bmw",
  "audi",
  "lexus",
  "land rover",
  "range rover",
  "porsche",
  "infiniti",
  "cadillac",
  "jaguar",
  "genesis",
  "lincoln",
  "tesla",
  "alfa romeo",
  "acura",
  "مرسيدس",
  "بي ام دبليو",
  "بي إم دبليو",
  "اودي",
  "أودي",
  "لكزس",
  "لاند روفر",
  "رنج روفر",
  "بورش",
  "انفينيتي",
  "إنفينيتي",
  "كاديلاك",
  "جاكوار",
  "جاغوار",
  "جينيسس",
  "لينكولن",
  "تسلا",
];
const MID = [
  "volkswagen",
  "skoda",
  "subaru",
  "jeep",
  "volvo",
  "mini",
  "dodge",
  "gmc",
  "chrysler",
  "peugeot",
  "renault",
  "citroen",
  "opel",
  "ssangyong",
  "isuzu",
  "seat",
  "fiat",
  "فولكس",
  "سكودا",
  "سوبارو",
  "جيب",
  "فولفو",
  "ميني",
  "دودج",
  "جي ام سي",
  "كرايسلر",
  "بيجو",
  "رينو",
  "ايسوزو",
  "إيسوزو",
  "فيات",
];

export function makeTier(make: string | null | undefined): CarMakeTier {
  const name = String(make ?? "")
    .trim()
    .toLowerCase();
  if (!name) return "economy";
  if (ULTRA.some(item => name.includes(item))) return "ultra";
  if (PREMIUM.some(item => name.includes(item))) return "premium";
  if (MID.some(item => name === item || name.includes(item))) return "mid";
  return "economy";
}

export type CarPriceInput = {
  make?: string | null;
  modelYear: number | null;
  cylinders: number | null;
  seats: number | null;
  body?: CarBodyClass;
  /** User-entered insured value; when absent a market-value estimate is used. */
  carValue?: number | null;
  currentYear?: number;
};

const roundTo = (value: number, step: number) =>
  Math.round(value / step) * step;

export function carAge(
  modelYear: number | null,
  currentYear = new Date().getFullYear()
): number {
  if (modelYear == null || !Number.isFinite(modelYear)) return 3;
  return Math.max(0, currentYear - Math.trunc(modelYear));
}

function cylinderRow(cylinders: number | null): 0 | 1 | 2 | 3 {
  const count = cylinders ?? 4;
  if (count <= 4) return 0;
  if (count <= 6) return 1;
  if (count <= 8) return 2;
  return 3;
}

const NEW_PRICE_BY_ROW = [70000, 130000, 230000, 400000];
const BODY_PRICE_FACTOR: Record<CarBodyClass, number> = {
  standard: 1,
  suv: 1.55,
  sport: 2.2,
  commercial: 1.1,
};
const TIER_PRICE_FACTOR: Record<CarMakeTier, number> = {
  economy: 1,
  mid: 1.45,
  premium: 2,
  ultra: 5,
};
const TIER_RATE_FACTOR: Record<CarMakeTier, number> = {
  economy: 1,
  mid: 1.05,
  premium: 1.15,
  ultra: 1.5,
};

/**
 * Market value of the car: a segment "new price" (engine size, body, make tier)
 * times 12% yearly depreciation, never below 7%. It seeds the editable car value.
 */
export function estimateCarValue(input: CarPriceInput): number {
  const age = carAge(input.modelYear, input.currentYear);
  const row = cylinderRow(input.cylinders);
  const body = input.body ?? "standard";
  const retention = Math.max(0.07, Math.pow(0.88, age));
  const value =
    NEW_PRICE_BY_ROW[row] *
    BODY_PRICE_FACTOR[body] *
    TIER_PRICE_FACTOR[makeTier(input.make)] *
    retention;
  return Math.max(3000, roundTo(value, 100));
}

export type CarValueBounds = { min: number; medium: number; max: number };

/** Slider range around the estimate (the source takes min / medium / max from its quote). */
export function carValueBounds(estimate: number): CarValueBounds {
  const medium = Math.max(3000, roundTo(estimate, 100));
  return {
    min: Math.max(3000, roundTo(medium * 0.6, 100)),
    medium,
    max: Math.max(roundTo(medium * 1.5, 100), medium + 1000),
  };
}

export function clampCarValue(value: number, bounds: CarValueBounds): number {
  return Math.min(bounds.max, Math.max(bounds.min, Math.round(value)));
}

const TPL_TABLE: Array<[number, number]> = [
  [400, 500],
  [500, 600],
  [600, 800],
  [800, 1200],
];

export function tplAnnual(input: CarPriceInput): number {
  const body = input.body ?? "standard";
  const [standard, heavy] = TPL_TABLE[cylinderRow(input.cylinders)];
  let price = body === "standard" ? standard : heavy;
  if (body === "commercial") price = heavy * 1.25;
  const seats = input.seats ?? 5;
  if (seats >= 10) price *= 1.15;
  else if (seats >= 7) price *= 1.05;
  return Math.max(TPL_MINIMUM, Math.round(price));
}

function tplPlusOwnDamageRate(age: number): number {
  if (age <= 5) return 0.06;
  if (age <= 10) return 0.075;
  return 0.09;
}

export function tplPlusAnnual(input: CarPriceInput, carValue: number): number {
  const age = carAge(input.modelYear, input.currentYear);
  const limit = Math.min(TPL_PLUS_OWN_DAMAGE_LIMIT, carValue);
  return tplAnnual(input) + Math.round(limit * tplPlusOwnDamageRate(age));
}

function comprehensiveRate(age: number): number {
  // Share of the car value before the 10% online discount (market range 2-3.5%+, older = higher).
  if (age <= 1) return 0.028;
  if (age <= 3) return 0.03;
  if (age <= 5) return 0.032;
  if (age <= 7) return 0.035;
  if (age <= 9) return 0.038;
  if (age <= 11) return 0.041;
  if (age <= 14) return 0.045;
  return 0.05;
}
const CYLINDER_RATE_FACTOR = [1, 1.06, 1.15, 1.3];
const BODY_RATE_FACTOR: Record<CarBodyClass, number> = {
  standard: 1,
  suv: 1.1,
  sport: 1.25,
  commercial: 1.15,
};

/** Higher excess, lower premium. Excess tiers are limited to a sensible share of the value. */
export const DEDUCTIBLE_TIERS: ReadonlyArray<{
  deductible: number;
  factor: number;
}> = [
  { deductible: 500, factor: 1 },
  { deductible: 1000, factor: 0.95 },
  { deductible: 1500, factor: 0.9 },
  { deductible: 2500, factor: 0.85 },
];

export type CarInstallments = {
  today: number;
  monthly: number;
  payments: number;
  total: number;
};

/** 12 equal monthly payments; the first one ("today") absorbs the rounding remainder. */
export function splitInstallments(annual: number): CarInstallments {
  const total = Math.max(0, Math.round(annual));
  const monthly = Math.floor(total / 12);
  return { today: total - monthly * 11, monthly, payments: 11, total };
}

export type CarComprehensiveTariff = {
  id: string;
  deductible: number;
  annual: number;
  installments: CarInstallments;
};

export type CarPlanQuote = {
  provenance: typeof CAR_MARKET_PRICE_PROVENANCE;
  age: number;
  carValue: number;
  carValueEstimated: boolean;
  bounds: CarValueBounds;
  tpl: { annual: number; coins: number };
  tplPlus: {
    annual: number;
    coins: number;
    ownDamageLimit: number;
    deductible: number;
  };
  comprehensive: {
    tariffs: CarComprehensiveTariff[];
    cheapest: CarComprehensiveTariff;
    coins: number;
    ownDamageLimit: number;
    available: boolean;
  };
};

export function comprehensiveTariffs(
  input: CarPriceInput,
  carValue: number
): CarComprehensiveTariff[] {
  const age = carAge(input.modelYear, input.currentYear);
  const body = input.body ?? "standard";
  const rate =
    comprehensiveRate(age) *
    CYLINDER_RATE_FACTOR[cylinderRow(input.cylinders)] *
    BODY_RATE_FACTOR[body] *
    TIER_RATE_FACTOR[makeTier(input.make)];
  const base = carValue * rate * (1 - ONLINE_DISCOUNT);
  const maxDeductible = Math.max(500, carValue * 0.12);
  const byPrice = new Map<number, CarComprehensiveTariff>();
  DEDUCTIBLE_TIERS.filter(tier => tier.deductible <= maxDeductible).forEach(
    tier => {
      const annual = Math.max(
        COMPREHENSIVE_MINIMUM,
        Math.round(base * tier.factor)
      );
      // Equal price: keep the lower excess, it is strictly better for the customer.
      if (!byPrice.has(annual))
        byPrice.set(annual, {
          id: `deductible-${tier.deductible}`,
          deductible: tier.deductible,
          annual,
          installments: splitInstallments(annual),
        });
    }
  );
  return Array.from(byPrice.values()).sort((a, b) => a.annual - b.annual);
}

export function quoteCarPlans(input: CarPriceInput): CarPlanQuote {
  const age = carAge(input.modelYear, input.currentYear);
  const estimate = estimateCarValue(input);
  const bounds = carValueBounds(estimate);
  const provided =
    input.carValue != null && Number.isFinite(input.carValue)
      ? clampCarValue(input.carValue, bounds)
      : null;
  const carValue = provided ?? bounds.medium;
  const tariffs = comprehensiveTariffs(input, carValue);
  return {
    provenance: CAR_MARKET_PRICE_PROVENANCE,
    age,
    carValue,
    carValueEstimated: provided == null,
    bounds,
    tpl: { annual: tplAnnual(input), coins: COINS.tpl },
    tplPlus: {
      annual: tplPlusAnnual(input, carValue),
      coins: COINS.tplPlus,
      ownDamageLimit: Math.min(TPL_PLUS_OWN_DAMAGE_LIMIT, carValue),
      deductible: TPL_PLUS_DEDUCTIBLE,
    },
    comprehensive: {
      tariffs,
      cheapest: tariffs[0],
      coins: COINS.comprehensive,
      ownDamageLimit: carValue,
      available: age <= COMPREHENSIVE_MAX_AGE,
    },
  };
}

export function formatQar(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}
