import type { AccidentsLocale } from "./accidents";

export type AccidentsPlanPrice = 700 | 400 | 200;

export type AccidentsPlanGroup = {
  readonly id: string;
  readonly names: Readonly<Record<AccidentsLocale, string>>;
  /** The screenshot-observed group amount; it is not asserted as an individual benefit limit. */
  readonly observedGroupAmount: number;
  readonly sourceStatus: "screenshot-verified-700-heading-and-amount";
  readonly translationStatus: "local-translation-not-api-verified";
};

export type AccidentsPlanOption = {
  readonly localReference: `local-reference-${AccidentsPlanPrice}`;
  readonly price: AccidentsPlanPrice;
  readonly sourceStatus: "screenshot-observed-price-only";
  readonly detailsStatus:
    | "verified-700-groups-only"
    | "unavailable-runtime-payload";
};

export const ACCIDENTS_PLAN_OPTIONS = Object.freeze([
  Object.freeze({
    localReference: "local-reference-700",
    price: 700,
    sourceStatus: "screenshot-observed-price-only",
    detailsStatus: "verified-700-groups-only",
  }),
  Object.freeze({
    localReference: "local-reference-400",
    price: 400,
    sourceStatus: "screenshot-observed-price-only",
    detailsStatus: "unavailable-runtime-payload",
  }),
  Object.freeze({
    localReference: "local-reference-200",
    price: 200,
    sourceStatus: "screenshot-observed-price-only",
    detailsStatus: "unavailable-runtime-payload",
  }),
] as const);

/**
 * The only captured included-group data is the six 700-plan headings and
 * amounts visible in the permitted screenshot.  Names are descriptive local
 * translations; the public runtime response was not called.
 */
export const ACCIDENTS_PLAN_700_GROUPS: readonly AccidentsPlanGroup[] =
  Object.freeze([
    Object.freeze({
      id: "accidental-death",
      names: Object.freeze({
        ar: "الوفاة جراء حادث",
        en: "Death due to an accident",
      }),
      observedGroupAmount: 500000,
      sourceStatus: "screenshot-verified-700-heading-and-amount",
      translationStatus: "local-translation-not-api-verified",
    }),
    Object.freeze({
      id: "paralysis",
      names: Object.freeze({
        ar: "الشلل",
        en: "Paralysis",
      }),
      observedGroupAmount: 250000,
      sourceStatus: "screenshot-verified-700-heading-and-amount",
      translationStatus: "local-translation-not-api-verified",
    }),
    Object.freeze({
      id: "permanent-total-disability",
      names: Object.freeze({
        ar: "العجز الكلي الدائم",
        en: "Permanent total disability",
      }),
      observedGroupAmount: 150000,
      sourceStatus: "screenshot-verified-700-heading-and-amount",
      translationStatus: "local-translation-not-api-verified",
    }),
    Object.freeze({
      id: "loss-of-body-organs-or-parts",
      names: Object.freeze({
        ar: "فقدان أعضاء الجسم / أجزاء من الجسم",
        en: "Loss of body organs / parts of the body",
      }),
      observedGroupAmount: 12500,
      sourceStatus: "screenshot-verified-700-heading-and-amount",
      translationStatus: "local-translation-not-api-verified",
    }),
    Object.freeze({
      id: "third-degree-burns",
      names: Object.freeze({
        ar: "الحروق من الدرجة الثالثة",
        en: "Third-degree burns",
      }),
      observedGroupAmount: 30000,
      sourceStatus: "screenshot-verified-700-heading-and-amount",
      translationStatus: "local-translation-not-api-verified",
    }),
    Object.freeze({
      id: "fractures-and-limb-dislocation",
      names: Object.freeze({
        ar: "الكسور وخلع الأطراف",
        en: "Fractures and dislocation of limbs",
      }),
      observedGroupAmount: 5000,
      sourceStatus: "screenshot-verified-700-heading-and-amount",
      translationStatus: "local-translation-not-api-verified",
    }),
  ] as const);

export const ACCIDENTS_PLANS_COPY = Object.freeze({
  ar: Object.freeze({
    selectPlanHeader: "اختر خطة التأمين",
    policyPrice: "سعر الوثيقة ، ر.ق",
    fixedPayment: "دفعة ثابتة",
    inclusiveCovers: "التغطيات المشمولة",
    insuranceLimit: "حدود التأمين",
    fromQar: "من ‎{price} ر.ق",
    qar: "ر.ق‎",
    insuranceLimitLabel: "حدود التأمين:",
    proceed: "متابعة",
    detailsUnavailable:
      "لم يتم التقاط تفاصيل المنافع في العرض المحلي؛ لا نثبت حداً فردياً للتغطية هنا.",
    unavailablePlan:
      "تفاصيل هذه الخطة غير متاحة في العرض المحلي؛ لا نعيد استخدام بيانات خطة 700 ولا ندّعي مطابقة ملف الوثيقة.",
    quoteBoundary:
      "لم يتم ربط الانتقال إلى عرض السعر؛ لم يحدث طلب أو إنشاء عرض.",
    quoteBoundaryUnavailable:
      "لم يتم ربط الانتقال إلى عرض السعر؛ تفاصيل الخطة المحددة غير متاحة ولم يحدث طلب أو إنشاء عرض.",
    back: "رجوع",
  }),
  en: Object.freeze({
    selectPlanHeader: "Select Plan",
    policyPrice: "Policy Price, QAR",
    fixedPayment: "Fixed payment",
    inclusiveCovers: "Inclusive Covers",
    insuranceLimit: "Insurance Limit",
    fromQar: "from QAR {price}",
    qar: "QAR",
    insuranceLimitLabel: "Insurance Limit:",
    proceed: "Proceed",
    detailsUnavailable:
      "Benefit details were not captured for this local render; no individual coverage limit is asserted here.",
    unavailablePlan:
      "Details for this plan are unavailable in this local render; the 700 data is not reused and no policy-PDF mapping is asserted.",
    quoteBoundary:
      "The quote handoff is not connected; no quote request or quote creation occurred.",
    quoteBoundaryUnavailable:
      "The quote handoff is not connected; details for the selected plan are unavailable and no quote request or quote creation occurred.",
    back: "Back",
  }),
} as const);

export function formatAccidentsPlanPrice(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    value
  );
}

export function accidentsPlanCopy(
  locale: AccidentsLocale,
  key: keyof (typeof ACCIDENTS_PLANS_COPY)["en"]
): string {
  return ACCIDENTS_PLANS_COPY[locale][key];
}
