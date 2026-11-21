import captureRegistry from "./original-flow-pages.json";

export interface OriginalFlowVariant {
  key: string;
  label: string;
  htmlKey: string;
  styleHref: string;
  provenance: "observed" | "public-template";
  blocker: string;
  sourceUrls?: string[];
  missingRuntime?: string[];
}

export interface OriginalFlowCapture {
  productId: string;
  locale: "ar" | "en";
  route: string;
  entryRoute: string;
  title: string;
  htmlKey: string;
  styleHref: string;
  sourceUrl: string;
  blocker: string;
  entry: boolean;
  provenance?: "observed" | "public-template";
  sourceUrls?: string[];
  previousRoute?: string;
  nextRoute?: string;
  /** Conditional source edge; the product's local controller enforces it. */
  nextRouteCondition?: "beneficiary-adult";
  missingRuntime?: string[];
  variantKey?: string;
  variantLabel?: string;
  variants?: OriginalFlowVariant[];
}

type OriginalFlowRegistry = {
  captures: OriginalFlowCapture[];
};

const registry = captureRegistry as OriginalFlowRegistry;

export const captures: readonly OriginalFlowCapture[] = registry.captures;

function routeParts(path: string) {
  const withoutQueryOrHash = path.split(/[?#]/, 1)[0] ?? "";
  const withoutSlashes = withoutQueryOrHash.replace(/^\/+|\/+$/g, "");
  const localeMatch = withoutSlashes.match(/^(ar|en)(?:\/|$)/);
  const locale = localeMatch?.[1] as "ar" | "en" | undefined;
  const route = localeMatch
    ? withoutSlashes.slice(localeMatch[0].length)
    : withoutSlashes;
  return { locale, route };
}

export function captureForPath(path: string): OriginalFlowCapture | null {
  const { locale, route } = routeParts(path);
  return (
    captures.find(
      capture =>
        (!locale || capture.locale === locale) &&
        (capture.route === route ||
          (capture.entry && capture.entryRoute === route))
    ) ?? null
  );
}

/** Explicit local display variant only; source path/product/locale remain unchanged. */
export function capturedDisplayVariant(
  capture: OriginalFlowCapture,
  key: string | null
): OriginalFlowCapture {
  const variant = key
    ? capture.variants?.find(item => item.key === key)
    : undefined;
  return variant
    ? {
        ...capture,
        htmlKey: variant.htmlKey,
        styleHref: variant.styleHref,
        provenance: variant.provenance,
        blocker: variant.blocker,
        sourceUrls: variant.sourceUrls ?? capture.sourceUrls,
        missingRuntime: variant.missingRuntime ?? capture.missingRuntime,
        variantKey: variant.key,
        variantLabel: variant.label,
      }
    : capture;
}

export function flowEntryPath(
  productId: string,
  locale: "ar" | "en"
): string | null {
  const capture = captures.find(
    item => item.productId === productId && item.locale === locale && item.entry
  );
  return capture ? `/${locale}/${capture.entryRoute}` : null;
}

function linkedCapturedPath(
  capture: OriginalFlowCapture,
  route: string | undefined
): string | null {
  if (!route || /^[\/]|[\s?#:]|(?:^|\/)\.\.(?:\/|$)/.test(route)) return null;
  const path = `/${capture.locale}/${route}`;
  const linked = captureForPath(path);
  return linked?.productId === capture.productId ? path : null;
}

/** Only source-defined links to registered local screens can advance the UI. */
export function nextCapturedPath(capture: OriginalFlowCapture): string | null {
  return linkedCapturedPath(capture, capture.nextRoute);
}

export function previousCapturedPath(
  capture: OriginalFlowCapture,
  productRoute: string
): string {
  const sourcePrevious = linkedCapturedPath(capture, capture.previousRoute);
  if (sourcePrevious) return sourcePrevious;
  if (
    capture.productId === "car" &&
    capture.route === "car-insurance/flow/more-details"
  ) {
    const previous = `/${capture.locale}/car-insurance/flow/chassis-number`;
    return captureForPath(previous)
      ? previous
      : `/${capture.locale}/${productRoute}`;
  }
  if (
    capture.productId === "school" &&
    capture.route === "school-fees/personal-details"
  )
    return `/${capture.locale}/school-fees/about`;
  if (
    capture.productId === "hotels" &&
    capture.route.startsWith("travel/hotels/qatar/doha/")
  ) {
    const previous = `/${capture.locale}/travel/hotels/qatar/doha`;
    return captureForPath(previous)
      ? previous
      : `/${capture.locale}/${productRoute}`;
  }
  return `/${capture.locale}/${productRoute}`;
}
