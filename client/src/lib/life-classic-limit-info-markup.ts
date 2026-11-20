import type { LifeClassicCoverageLocale } from "./life-classic-coverage-markup";

/** Source PolicyLimitDescription title/subtitle + ModalQC side/outline chrome.
 * The service-derived covers table is deliberately absent, not guessed from a total.
 */
export function lifeClassicLimitInfoMarkup(
  locale: LifeClassicCoverageLocale,
  amount: string
): string {
  const ar = locale === "ar";
  const maximum = /^\d+$/.test(amount)
    ? new Intl.NumberFormat("en-US").format(Number(amount))
    : "";
  const title = ar ? "حدود التأمين" : "Limits information";
  const subtitle = maximum
    ? ar
      ? `الحد الأقصى: ${maximum} ر.ق`
      : `Maximum QAR ${maximum}`
    : "";
  const close = ar ? "إغلاق" : "Close";
  const unavailable = ar
    ? "تفاصيل كل تغطية ومبلغها غير متاحة في المرجع الحالي. المعروض هو الحد الإجمالي من لقطة بلس فقط، وليس تسعيراً لكلاسيك أو عرضاً حياً."
    : "Individual cover details and amounts are not available in the current reference. This is only the total from the Plus screenshot, not Classic pricing or a live quote.";
  return `<div class="qic-life-classic-coverage qic-life-classic-limit-info ds-modal ds-modal--side${ar ? " ds-modal--rtl rtl" : ""}" data-local-limit-info-dialog hidden aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="life-classic-limit-info-title" aria-describedby="life-classic-limit-info-unavailable" dir="${ar ? "rtl" : "ltr"}">
  <div class="ds-modal__backdrop qic-life-classic-coverage__backdrop" data-local-limit-info-backdrop></div>
  <div class="ds-modal__inner qic-life-classic-coverage__inner">
    <section class="ds-modal__root qic-life-classic-coverage__root" role="document">
      <header class="ds-modal__header qic-life-classic-coverage__header qic-life-classic-limit-info__header">
        <h2 class="ds-modal__header-title plan__title heading-4" id="life-classic-limit-info-title">${title}</h2>
        <span class="plan__description text-small-regular" data-local-limit-info-maximum>${subtitle}</span>
      </header>
      <div class="ds-modal__content qic-life-classic-coverage__content">
        <div class="covers" data-local-limit-info-covers data-reference-status="service-data-unavailable"></div>
        <p class="qic-life-classic-limit-info__unavailable text-medium" id="life-classic-limit-info-unavailable" role="note">${unavailable}</p>
      </div>
      <footer class="ds-modal__footer qic-life-classic-limit-info__footer">
        <button class="ds-base-button ds-base-button--large ds-base-button--outline ds-modal__footer-close" data-local-limit-info-close type="button"><span class="ds-base-button__content-inner">${close}</span></button>
      </footer>
    </section>
    <button class="ds-modal__close-btn qic-life-classic-coverage__top-close" data-local-limit-info-close type="button" aria-label="${close}"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="m8.5 8.5 7 7m0-7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg></button>
  </div>
</div>`;
}
