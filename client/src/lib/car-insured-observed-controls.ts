export type ObservedInsuredCompanyLocale = "ar" | "en";

export type ObservedInsuredCompanyControlsContext = {
  locale: ObservedInsuredCompanyLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
  /** Optional parent registry check; navigate is never called when it returns false. */
  isRouteRegistered?: (path: string) => boolean;
};

type ObservedFieldName = "companyName" | "email" | "vin";
type ObservedField = HTMLInputElement;

const CURRENT_ROUTE = "car-insurance/flow/insured-info";
const NEXT_ROUTE = "car-insurance/flow/policy-date";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]{2,}$/;
const VIN_ALLOWED = /^[A-Z0-9]+$/i;
const VIN_LENGTH = 17;
const VIN_INAPPROPRIATE_LETTERS = /[IOQ]/i;

const COPY = {
  ar: {
    required: "املأ الحقل",
    invalidFormat: "حقل غير صحيح",
    vinLength: "يجب أن يتكون من 17 رمز",
    vinFormat: "إستخدم رقما وحرفا لاتينيا على الأقل\nلا تستخدم الرموز",
    vinLetters: "لا يمكن أن يحتوي رقم القاعدة على الأحرف I أو O أو Q",
    noSubmit:
      "تم إيقاف الإرسال المحلي؛ لم تُرسل بيانات الشركة أو السيارة إلى الخدمة الأصلية.",
    routeMissing: "الخطوة التالية غير متاحة في هذه المعاينة المحلية.",
  },
  en: {
    required: "Fill in the field",
    invalidFormat: "Invalid format",
    vinLength: "It has to consist of 17 symbols",
    vinFormat:
      "Use at least one Latin letter and one digit without special characters",
    vinLetters: "Chassis number can't contain the letters I, O, or Q",
    noSubmit:
      "Local submission is disabled; no company or car data was sent to the original service.",
    routeMissing: "The next step is not available in this local preview.",
  },
} as const;

const installedRoots = new WeakMap<HTMLElement, () => void>();

function cleanRoute(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

function isObservedRoute(route: string): boolean {
  return cleanRoute(route) === CURRENT_ROUTE;
}

function mainFor(root: HTMLElement): HTMLElement | null {
  const selector =
    'main[data-original-flow-product="car"][data-product-id="car-flow-insured-info"][data-source-provenance="observed"][data-source-branch="company"]';
  return root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
}

function field(
  main: HTMLElement,
  name: ObservedFieldName
): ObservedField | null {
  return main.querySelector<ObservedField>(`[data-local-field="${name}"]`);
}

function fieldRoot(input: ObservedField): HTMLElement | null {
  return input.closest<HTMLElement>(".ds-base-input");
}

function fieldWrapper(input: ObservedField): HTMLElement | null {
  return (
    fieldRoot(input)?.querySelector<HTMLElement>(".ds-base-input__wrapper") ??
    null
  );
}

function fieldLabel(input: ObservedField): HTMLElement | null {
  return (
    fieldRoot(input)?.querySelector<HTMLElement>(".ds-base-input__label") ??
    null
  );
}

function fieldError(input: ObservedField): HTMLElement | null {
  return (
    fieldRoot(input)?.querySelector<HTMLElement>(
      `[data-local-error-for="${input.dataset.localField ?? ""}"]`
    ) ?? null
  );
}

function updateVisualState(input: ObservedField): void {
  const wrapper = fieldWrapper(input);
  const filled = input.value.length > 0;
  wrapper?.classList.toggle("ds-base-input__wrapper--filled", filled);
  input.classList.toggle("ds-base-input__field--filled", filled);
}

function updateFocusState(input: ObservedField, focused: boolean): void {
  fieldWrapper(input)?.classList.toggle(
    "ds-base-input__wrapper--focus",
    focused
  );
  input.classList.toggle("ds-base-input__field--focus", focused);
}

function setError(input: ObservedField, message: string): void {
  const root = fieldRoot(input);
  const wrapper = fieldWrapper(input);
  const label = fieldLabel(input);
  input.setCustomValidity(message);
  wrapper?.classList.toggle("ds-base-input__wrapper--error", Boolean(message));
  label?.classList.toggle("ds-base-input__label--error", Boolean(message));
  if (!root) return;
  let text = fieldError(input);
  if (!message) {
    text?.remove();
    return;
  }
  if (!text) {
    text = document.createElement("div");
    text.className = "ds-base-input__text-error";
    text.dataset.localErrorFor = input.dataset.localField ?? "";
    root.append(text);
  }
  text.textContent = message;
}

function clearError(input: ObservedField): void {
  setError(input, "");
}

/** Public source email regex, with no locally invented domain list. */
export function isObservedInsuredEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

/** Source EmailInputQC character normalization without domain suggestions. */
export function normalizeObservedInsuredEmail(value: string): string {
  let normalized = value.replace(/[^A-Za-z0-9_\-.@+]/g, "");
  if (normalized.startsWith("@") || normalized.startsWith("."))
    normalized = normalized.slice(1);
  const parts = normalized.split("@");
  if (parts.length > 2)
    normalized = `${parts[0]}@${parts.slice(1).join("").replace(/@/g, "")}`;
  return normalized
    .replace(/\.{2,}/g, ".")
    .replace(/\.@/g, "@")
    .replace(/@\./g, "@");
}

/** Source VIN mask normalization: uppercase A-Z/0-9 and at most 17 symbols. */
export function normalizeObservedInsuredVin(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, VIN_LENGTH);
}

export function observedInsuredVinError(
  value: string,
  locale: ObservedInsuredCompanyLocale
): string | null {
  const copy = COPY[locale];
  if (!value) return copy.required;
  if (!VIN_ALLOWED.test(value)) return copy.vinFormat;
  if (value.length !== VIN_LENGTH) return copy.vinLength;
  if (!/[A-Z]/i.test(value) || !/\d/.test(value)) return copy.vinFormat;
  if (VIN_INAPPROPRIATE_LETTERS.test(value)) return copy.vinLetters;
  return null;
}

function validateCompany(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const value = input.value.trim();
  const error = !value
    ? COPY[locale].required
    : value.length > 60
      ? COPY[locale].invalidFormat
      : null;
  setError(input, error ?? "");
  return !error;
}

function validateEmail(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const value = input.value.trim();
  const error = !value
    ? COPY[locale].required
    : isObservedInsuredEmail(value)
      ? null
      : COPY[locale].invalidFormat;
  setError(input, error ?? "");
  return !error;
}

function validateVin(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const error = observedInsuredVinError(input.value, locale);
  setError(input, error ?? "");
  return !error;
}

function enforceCivilIdDisabled(main: HTMLElement): void {
  const civil = main.querySelector<HTMLInputElement>(
    '[data-test="insured-info-userid"]'
  );
  if (!civil) return;
  civil.value = "";
  civil.disabled = true;
  civil.setAttribute("aria-disabled", "true");
  civil
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--disabled");
}

function modal(main: HTMLElement, name: string): HTMLElement | null {
  return main.querySelector<HTMLElement>(
    `[data-local-modal="${CSS.escape(name)}"]`
  );
}

function openModal(main: HTMLElement, name: string): void {
  const target = modal(main, name);
  if (!target) return;
  target.hidden = false;
  target.setAttribute("aria-hidden", "false");
}

function closeModal(main: HTMLElement, name: string): void {
  const target = modal(main, name);
  if (!target) return;
  target.hidden = true;
  target.setAttribute("aria-hidden", "true");
}

function installFieldListeners(
  main: HTMLElement,
  input: ObservedField,
  listeners: Array<() => void>
): void {
  const add = (type: string, handler: EventListener) => {
    input.addEventListener(type, handler);
    listeners.push(() => input.removeEventListener(type, handler));
  };
  const onFocus = () => {
    updateFocusState(input, true);
    clearError(input);
  };
  const onBlur = () => updateFocusState(input, false);
  const onInput = () => {
    if (input.dataset.localField === "email") {
      const normalized = normalizeObservedInsuredEmail(input.value);
      if (normalized !== input.value) input.value = normalized;
    }
    if (input.dataset.localField === "vin") {
      const normalized = normalizeObservedInsuredVin(input.value);
      if (normalized !== input.value) input.value = normalized;
    }
    updateVisualState(input);
    clearError(input);
  };
  add("focus", onFocus);
  add("blur", onBlur);
  add("input", onInput);
  updateVisualState(input);
  void main;
}

function validateAll(
  main: HTMLElement,
  locale: ObservedInsuredCompanyLocale
): boolean {
  enforceCivilIdDisabled(main);
  const company = field(main, "companyName");
  const email = field(main, "email");
  const vin = field(main, "vin");
  if (!company || !email || !vin) return false;
  const companyValid = validateCompany(company, locale);
  const emailValid = validateEmail(email, locale);
  const vinValid = validateVin(vin, locale);
  return companyValid && emailValid && vinValid;
}

/**
 * Install only local behavior for the observed company branch. It never imports
 * the source app, performs lookup/fetch/storage, or submits a form.
 */
export function installObservedCarInsuredCompanyControls(
  root: HTMLElement,
  context: ObservedInsuredCompanyControlsContext
): () => void {
  installedRoots.get(root)?.();
  if (!isObservedRoute(context.route)) return () => {};
  const main = mainFor(root);
  if (!main) return () => {};

  enforceCivilIdDisabled(main);
  const listeners: Array<() => void> = [];
  (["companyName", "email", "vin"] as ObservedFieldName[]).forEach(name => {
    const input = field(main, name);
    if (input) installFieldListeners(main, input, listeners);
  });

  const add = (type: string, handler: EventListener) => {
    main.addEventListener(type, handler, true);
    listeners.push(() => main.removeEventListener(type, handler, true));
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const back = target.closest<HTMLElement>("[data-original-flow-back]");
    if (back && main.contains(back)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const path = back.getAttribute("data-original-flow-back");
      if (path) context.navigate(path);
      return;
    }

    const open = target.closest<HTMLElement>("[data-local-modal-open]");
    if (open && main.contains(open)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const name = open.getAttribute("data-local-modal-open");
      if (name) openModal(main, name);
      return;
    }

    const close = target.closest<HTMLElement>("[data-local-modal-close]");
    if (close && main.contains(close)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const name = close.getAttribute("data-local-modal-close");
      if (name) closeModal(main, name);
      return;
    }

    const proceed = target.closest<HTMLElement>(
      '[data-local-action="observed-insured-preview-next"]'
    );
    if (!proceed || !main.contains(proceed)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!validateAll(main, context.locale)) return;
    const next = `/${context.locale}/${NEXT_ROUTE}`;
    if (context.isRouteRegistered && !context.isRouteRegistered(next)) {
      context.onNotice(COPY[context.locale].routeMissing);
      return;
    }
    context.onNotice(COPY[context.locale].noSubmit);
    context.navigate(next);
  };
  add("click", onClick as EventListener);

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const open = target.closest<HTMLElement>("[data-local-modal-open]");
    if (!open || !main.contains(open)) return;
    event.preventDefault();
    openModal(main, open.getAttribute("data-local-modal-open") ?? "");
  };
  add("keydown", onKeydown as EventListener);

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !main.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    validateAll(main, context.locale);
  };
  add("submit", onSubmit as EventListener);

  const cleanup = () => {
    listeners.reverse().forEach(remove => remove());
    ["companyName", "email", "vin"].forEach(name => {
      const input = field(main, name as ObservedFieldName);
      if (!input) return;
      input.value = "";
      clearError(input);
      updateFocusState(input, false);
      updateVisualState(input);
    });
    enforceCivilIdDisabled(main);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
