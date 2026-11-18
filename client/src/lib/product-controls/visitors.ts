import {
  formatProductPhone,
  isCompleteProductPhone,
} from "../source-phone-rules";
import { qatarPhoneDigits } from "../local-phone";

export type VisitorLocale = "ar" | "en";

export interface VisitorControlContext {
  locale: VisitorLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type VisitorPhoneValidation = "empty" | "incomplete" | "valid";

/**
 * Only non-private visitor flow keys observed in the compiled source are
 * allowed to cross a local route boundary. Phone, names, emails, documents,
 * OTPs, and payment values are deliberately excluded.
 */
export const visitorFlowQueryKeys = [
  "visitDate",
  "entryValue",
  "nationality",
] as const;

const visitorFlowQueryKeySet = new Set<string>(visitorFlowQueryKeys);
const installedRoots = new WeakMap<HTMLElement, () => void>();

function mainFor(root: HTMLElement): HTMLElement | null {
  return root.matches('main[data-product-id="visitors"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="visitors"]');
}

function sourcePhone(root: HTMLElement): HTMLInputElement | null {
  return root.querySelector<HTMLInputElement>(
    '.offer-visitors-prefill input[data-local-field="phone"], .offer-visitors-prefill input[type="tel"], .offer-visitors-prefill input'
  );
}

export function validateVisitorPhone(value: string): VisitorPhoneValidation {
  if (!qatarPhoneDigits(value)) return "empty";
  return isCompleteProductPhone("visitors", value) ? "valid" : "incomplete";
}

/** Return the source-observed Arabic empty-field copy only. */
export function visitorPhoneError(
  locale: VisitorLocale,
  validation: VisitorPhoneValidation
): string | null {
  if (validation !== "empty") return null;
  return locale === "ar" ? "أدخل رقم جوالك" : null;
}

function ensureError(
  form: HTMLElement,
  field: HTMLElement,
  locale: VisitorLocale,
  mobile: boolean
): HTMLParagraphElement {
  const selector = mobile
    ? ".offer-visitors-prefill__error--mobile"
    : ".offer-visitors-prefill__error:not(.offer-visitors-prefill__error--mobile)";
  const existing = form.querySelector<HTMLParagraphElement>(selector);
  if (existing) return existing;

  const error = document.createElement("p");
  error.className = mobile
    ? "offer-visitors-prefill__error offer-visitors-prefill__error--mobile"
    : "offer-visitors-prefill__error";
  error.dataset.localVisitorError = "";
  error.textContent = locale === "ar" ? "أدخل رقم جوالك" : "";
  if (mobile) {
    const button = field.querySelector<HTMLElement>(
      '[data-local-field="submit-preview"]'
    );
    if (button) field.insertBefore(error, button);
    else field.append(error);
  } else {
    const b2b = form.querySelector<HTMLElement>(
      ".offer-visitors-prefill__b2b-link"
    );
    if (b2b) form.insertBefore(error, b2b);
    else form.append(error);
  }
  return error;
}

function setValidationState(
  form: HTMLElement,
  field: HTMLElement,
  input: HTMLInputElement,
  locale: VisitorLocale,
  validation: VisitorPhoneValidation
): void {
  const isInvalid = validation !== "valid";
  field.classList.toggle("offer-visitors-prefill__field--error", isInvalid);
  input.setAttribute("aria-invalid", String(isInvalid));

  const existingMobile = form.querySelector<HTMLParagraphElement>(
    ".offer-visitors-prefill__error--mobile"
  );
  const existingDesktop = form.querySelector<HTMLParagraphElement>(
    ".offer-visitors-prefill__error:not(.offer-visitors-prefill__error--mobile)"
  );
  if (!isInvalid && !existingMobile && !existingDesktop) return;

  const mobileError = ensureError(form, field, locale, true);
  const desktopError = ensureError(form, field, locale, false);
  const copy = visitorPhoneError(locale, validation) ?? "";
  mobileError.textContent = copy;
  desktopError.textContent = copy;
  mobileError.hidden = !copy;
  desktopError.hidden = !copy;

  // Do not invent the unpublished English/incomplete source copy. The
  // semantic state remains exposed for assistive technology and tests.
  if (!copy) {
    mobileError.setAttribute("aria-hidden", "true");
    desktopError.setAttribute("aria-hidden", "true");
  } else {
    mobileError.removeAttribute("aria-hidden");
    desktopError.removeAttribute("aria-hidden");
  }
}

function localNotice(locale: VisitorLocale): string {
  return locale === "ar"
    ? "هذه معاينة محلية فقط؛ لم يتم إرسال رقم الهاتف أو طلب عرض سعر."
    : "Local preview only; the phone number and quote request were not sent.";
}

/**
 * Preserve only source-observed, non-private visitor flow parameters.
 * `path` may be absolute or relative; the returned value is always relative.
 */
export function preserveVisitorQuery(
  path: string,
  search: string | URLSearchParams
): string {
  const target = new URL(path, "https://local.invalid");
  const source =
    typeof search === "string" ? new URLSearchParams(search) : search;
  for (const key of visitorFlowQueryKeys) {
    const value = source.get(key);
    if (value !== null && value !== "") target.searchParams.set(key, value);
  }
  const query = target.searchParams.toString();
  return `${target.pathname}${query ? `?${query}` : ""}${target.hash}`;
}

/**
 * Bind only the public visitor prefill gate already present in the source
 * template. The phone remains in module memory, and valid input stops at a
 * local notice rather than invoking the protected source branches.
 */
export function installVisitorControls(
  root: HTMLElement,
  context: VisitorControlContext
): () => void {
  installedRoots.get(root)?.();

  const main = mainFor(root);
  if (!main) return () => {};

  const form = main.querySelector<HTMLElement>(".offer-visitors-prefill__form");
  const field = main.querySelector<HTMLElement>(
    ".offer-visitors-prefill__field"
  );
  const input = sourcePhone(main);
  const submit = form?.querySelector<HTMLButtonElement>(
    '[data-local-field="submit-preview"], .offer-visitors-prefill__button'
  );
  if (!form || !field || !input || !submit) return () => {};

  const attributeSnapshot = new Map<string, string | null>();
  for (const name of [
    "disabled",
    "readonly",
    "aria-disabled",
    "autocomplete",
    "placeholder",
    "type",
    "inputmode",
    "data-local-phone",
    "data-private",
    "data-hj-suppress",
  ])
    attributeSnapshot.set(name, input.getAttribute(name));
  const hadPlaceholderClass = input.classList.contains(
    "ds-base-input__field--only-placeholder"
  );
  const wrapper = input.closest(".ds-base-input__wrapper");
  const wrapperHadLoadingClass = wrapper?.classList.contains(
    "ds-base-input__wrapper--loading-overlay"
  );
  const initialValue = input.value;
  const initialFieldError = field.classList.contains(
    "offer-visitors-prefill__field--error"
  );
  const initialAriaInvalid = input.getAttribute("aria-invalid");
  const initialAction = submit.dataset.localAction;
  const initialPrivate = submit.getAttribute("data-private");
  let cleaned = false;

  input.disabled = false;
  input.readOnly = false;
  input.removeAttribute("aria-disabled");
  input.type = "tel";
  input.inputMode = "numeric";
  input.autocomplete = "off";
  input.placeholder = context.locale === "en" ? "+974 0000 0000" : "0000 0000";
  input.dir = "ltr";
  input.setAttribute("data-local-phone", "true");
  input.setAttribute("data-private", "true");
  input.setAttribute("data-hj-suppress", "");
  input.classList.remove("ds-base-input__field--only-placeholder");
  input
    .closest(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--loading-overlay");
  submit.type = "button";
  submit.setAttribute("data-private", "true");

  const clearValidation = () => {
    if (cleaned) return;
    setValidationState(form, field, input, context.locale, "valid");
  };
  const onInput = () => {
    input.value = formatProductPhone("visitors", input.value);
    input.setCustomValidity("");
    clearValidation();
  };
  const onSubmit = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    const validation = validateVisitorPhone(input.value);
    if (validation !== "valid") {
      setValidationState(form, field, input, context.locale, validation);
      input.focus({ preventScroll: true });
      return;
    }
    setValidationState(form, field, input, context.locale, "valid");
    context.onNotice(localNotice(context.locale));
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    onSubmit(event);
  };

  // Capture before the generic product click router, which intentionally does
  // not know the visitor-specific `preview-only` action.
  submit.addEventListener("click", onSubmit, true);
  input.addEventListener("input", onInput, true);
  input.addEventListener("keydown", onKeydown, true);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    submit.removeEventListener("click", onSubmit, true);
    input.removeEventListener("input", onInput, true);
    input.removeEventListener("keydown", onKeydown, true);
    input.value = "";
    input.classList.toggle(
      "ds-base-input__field--only-placeholder",
      hadPlaceholderClass
    );
    wrapper?.classList.toggle(
      "ds-base-input__wrapper--loading-overlay",
      Boolean(wrapperHadLoadingClass)
    );
    for (const [name, value] of attributeSnapshot) {
      if (value === null) input.removeAttribute(name);
      else input.setAttribute(name, value);
    }
    input.setCustomValidity("");
    if (initialAriaInvalid === null) input.removeAttribute("aria-invalid");
    else input.setAttribute("aria-invalid", initialAriaInvalid);
    field.classList.toggle(
      "offer-visitors-prefill__field--error",
      initialFieldError
    );
    const generated = form.querySelectorAll<HTMLElement>(
      "[data-local-visitor-error]"
    );
    generated.forEach(node => node.remove());
    if (initialValue) input.value = initialValue;
    if (initialAction === undefined) submit.removeAttribute("data-local-action");
    else submit.dataset.localAction = initialAction;
    if (initialPrivate === null) submit.removeAttribute("data-private");
    else submit.setAttribute("data-private", initialPrivate);
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
