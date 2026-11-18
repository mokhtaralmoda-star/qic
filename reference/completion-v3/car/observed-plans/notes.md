# Car observed plans integration

## Delivered templates

- Arabic HTML key: `car/observed-ar-plans.html` at `client/src/lib/original-flows/car/observed-ar-plans.html`; CSS href: `/qic-pages/car-observed-plans-ar.css`.
- English HTML key: `car/observed-en-plans.html` at `client/src/lib/original-flows/car/observed-en-plans.html`; CSS href: `/qic-pages/car-observed-plans-en.css`.
- Both templates contain one `main[data-original-flow-product="car"][data-product-id="car-flow-plans"]`, `data-source-provenance="observed"`, the observed `flow-widget` header, visible 54%/45% progress, source-order basic/floating/featured cards (TPL, TPL Plus, Comprehensive), the comparison table, and the installment toggle. The English output has no nested body wrapper.
- CSS was staged through the existing `reference/collect_product.py` using only stylesheet/image URLs explicitly linked by the sanitized captures. Modal image references resolve to content-hashed files under `client/public/qic-product-assets/`.

## Native modal mapping

- `data-test="plans-tpl-not-covered"` opens local modal `tpl-not-covered`, sourced from `ar/en-tpl-not-covered.html`. Its choose buttons are local `runtime-plan-selection` boundaries and cannot submit or navigate.
- `data-test="plans-installments-details"` opens local modal `installments`, sourced from `ar/en-installments.html`. Today/monthly/total values and the payment-count phrase remain runtime-omitted em-dash content; the close controls are local-only.
- `data-test="plans-car-value"` opens local modal `car-value`, sourced from `ar/en-car-value.html`. The blank text/range controls are local-only; Save and Contact us call the parent notice boundary, Cancel/close/backdrop close locally, and no quote is recalculated.
- Escape and backdrop/close controls hide local modals. The installment toggle only records local checked state and leaves pricing unchanged.

## Validation

- `pnpm vitest run client/src/lib/car-downstream-controls.test.ts` passed: 10 tests.
- `pnpm exec tsc --noEmit --pretty false --incremental false` passed.
- Static audit confirmed no forms/scripts/iframes, no external CSS/image URLs in the HTML, no recovered provenance marker, one main per locale, local modal/image paths, and em-dash runtime omission markers.

## Genuine limitations

- This is a faithful observed UI/template import, not a quote service or purchase flow. Premiums, coins, monthly amounts, car-value bounds, and personalized values remain unavailable and are not inferred.
- A named runtime dependency remains: the parent-owned on-demand source `QuoteService POST /quotes` + v3 transport, plus its vehicle-dependent tariff model and vehicle-attribute/catalog state for make, model, year, and related attributes. No source quote/API request, session reuse, tariff inference, or finite-sample all-vehicle coverage claim is implemented here.
- Plan selection, excluded-popup choices, car-value Save, and contact actions intentionally stop at local parent notices until a separately verified continuation is wired by the parent integration.
- No full build or browser run was performed, per task scope.
