/**
 * Local-only behavior for the captured retirement offer form.
 *
 * The public retirement page exposes one inline personalized-offer form. The
 * anonymous capture shows same-page validation only; it does not show a quote
 * result, plan selector, next route, OTP, payment, or submission response.
 * This adapter therefore enables only the ordinary native fields and keeps
 * every quote action local and non-submitting.
 */

export type RetirementLocale = "ar" | "en";

export type RetirementControlsContext = {
  locale: RetirementLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

export type RetirementValidationField = "full-name" | "phone" | "privacy";

export type RetirementOfferValidation = {
  fullName: string | null;
  phone: string | null;
  privacy: string | null;
  firstInvalid: RetirementValidationField | null;
  valid: boolean;
};

export type RetirementRecoveredStep =
  | "inline-offer"
  | "inline-offer-validation";

export type RetirementSourceField = {
  id: "full-name" | "phone" | "email" | "privacy-consent";
  label: Readonly<Record<RetirementLocale, string>>;
  type: "text" | "checkbox";
  required: boolean;
  inputMode?: "text" | "numeric" | "email";
  sourceRule: "required" | "presence-only" | "none";
};

/** Exact public field order and attributes recovered from the inline source form. */
export const RETIREMENT_SOURCE_FIELD_ORDER: readonly RetirementSourceField[] =
  Object.freeze([
    {
      id: "full-name",
      label: Object.freeze({ ar: "الإسم الكامل *", en: "Full name *" }),
      type: "text",
      required: true,
      inputMode: "text",
      sourceRule: "required",
    },
    {
      id: "phone",
      label: Object.freeze({ ar: "+974 0000 0000", en: "+974 0000 0000" }),
      type: "text",
      required: true,
      inputMode: "numeric",
      sourceRule: "presence-only",
    },
    {
      id: "email",
      label: Object.freeze({ ar: "البريد الإلكتروني", en: "Email" }),
      type: "text",
      required: false,
      inputMode: "email",
      sourceRule: "none",
    },
    {
      id: "privacy-consent",
      label: Object.freeze({
        ar: "أقر بأن شركة كيو إل إم لتأمينات الحياة والتأمين الصحي ش.م.ع.ق (كيو إل إم) هي المزود لوثيقة التأمين/المنتج المشار إليه، وأوافق على قيام شركة قطر للتأمين بمشاركة بياناتي الشخصية مع شركة كيو إل إم لأغراض الاشتراك.",
        en: "I acknowledge that QLM Life & Medical Insurance Company Q.P.S.C. (QLM) is the provider of this insurance policy/product and consent to QIC sharing my personal data with QLM for subscription purposes",
      }),
      type: "checkbox",
      required: true,
      sourceRule: "required",
    },
  ]);

/** Only public same-page states are registered; no downstream route is inferred. */
export const RETIREMENT_RECOVERED_SCREENS: Readonly<
  Record<RetirementLocale, readonly RetirementRecoveredStep[]>
> = Object.freeze({
  ar: Object.freeze(["inline-offer", "inline-offer-validation"] as const),
  en: Object.freeze(["inline-offer"] as const),
});

/** Exact public Arabic empty-click copy; English empty-state copy was not observed. */
export const RETIREMENT_EMPTY_VALIDATION_COPY: Readonly<
  Record<
    RetirementLocale,
    Readonly<Record<RetirementValidationField, string | null>>
  >
> = Object.freeze({
  ar: Object.freeze({
    "full-name": "املأ الحقل",
    phone: "أدخل رقم جوالك",
    privacy: "يرجى الموافقة على الشروط للمتابعة",
  }),
  en: Object.freeze({
    "full-name": null,
    phone: null,
    privacy: null,
  }),
});

export const RETIREMENT_NOT_SENT_NOTICE: Readonly<
  Record<RetirementLocale, string>
> = Object.freeze({
  ar: "هذه معاينة محلية فقط؛ لم يتم إرسال طلب عرض السعر.",
  en: "This is a local preview only; no quote request was sent.",
});

/**
 * Validate only the fields and rules visible in the captured source.
 *
 * The email is deliberately not validated: it is optional and no separate
 * email error was observed in the source click. The phone rule is deliberately
 * presence-only here because the public SSR markup exposes numeric input and a
 * +974 display but no accepted regex, minLength, or maxLength.
 */
export function validateRetirementOffer(
  input: {
    fullName?: string | null;
    phone?: string | null;
    email?: string | null;
    privacyAgreed?: boolean;
  },
  locale: RetirementLocale
): RetirementOfferValidation {
  const copy = RETIREMENT_EMPTY_VALIDATION_COPY[locale];
  const fullNameMissing = !(input.fullName ?? "").trim();
  const phoneMissing = !(input.phone ?? "").trim();
  const privacyMissing = input.privacyAgreed !== true;
  const firstInvalid: RetirementValidationField | null = fullNameMissing
    ? "full-name"
    : phoneMissing
      ? "phone"
      : privacyMissing
        ? "privacy"
        : null;

  return {
    fullName: fullNameMissing ? copy["full-name"] : null,
    phone: phoneMissing ? copy.phone : null,
    privacy: privacyMissing ? copy.privacy : null,
    firstInvalid,
    valid: firstInvalid === null,
  };
}

type RetirementField = HTMLInputElement;
type CleanupAction = () => void;

const installedRoots = new WeakMap<HTMLElement, CleanupAction>();

function emptyCleanup(): () => void {
  return () => {};
}

function retirementScope(root: HTMLElement): HTMLElement {
  if (
    root.matches(
      'main[data-product-id="retirement"], main[data-original-flow-product="retirement"]'
    )
  )
    return root;
  return (
    root.querySelector<HTMLElement>(
      'main[data-product-id="retirement"], main[data-original-flow-product="retirement"]'
    ) ?? root
  );
}

function rememberAttribute(
  element: Element,
  name: string,
  restores: CleanupAction[]
): void {
  const present = element.hasAttribute(name);
  const value = element.getAttribute(name);
  restores.push(() => {
    if (present) element.setAttribute(name, value ?? "");
    else element.removeAttribute(name);
  });
}

function rememberClass(element: Element, restores: CleanupAction[]): void {
  const className = element.className;
  restores.push(() => {
    element.className = className;
  });
}

function rememberProperty<T>(
  read: () => T,
  write: (value: T) => void,
  restores: CleanupAction[]
): void {
  const value = read();
  restores.push(() => write(value));
}

function configureInput(
  field: RetirementField,
  restores: CleanupAction[],
  phone: boolean
): void {
  rememberProperty(
    () => field.disabled,
    value => {
      field.disabled = value;
    },
    restores
  );
  rememberProperty(
    () => field.readOnly,
    value => {
      field.readOnly = value;
    },
    restores
  );
  rememberProperty(
    () => field.value,
    value => {
      field.value = value;
    },
    restores
  );
  rememberAttribute(field, "aria-disabled", restores);
  rememberAttribute(field, "aria-invalid", restores);
  rememberAttribute(field, "aria-describedby", restores);
  rememberAttribute(field, "autocomplete", restores);
  rememberAttribute(field, "data-private", restores);
  rememberAttribute(field, "data-hj-suppress", restores);
  rememberAttribute(field, "dir", restores);
  rememberClass(field, restores);

  const wrapper = field.closest<HTMLElement>(".ds-base-input__wrapper");
  if (wrapper) {
    rememberClass(wrapper, restores);
    wrapper.classList.remove(
      "ds-base-input__wrapper--disabled",
      "ds-base-input__wrapper--loading-overlay"
    );
  }

  field.disabled = false;
  field.readOnly = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");

  if (!phone) return;

  rememberProperty(
    () => field.type,
    value => {
      field.type = value;
    },
    restores
  );
  rememberProperty(
    () => field.inputMode,
    value => {
      field.inputMode = value;
    },
    restores
  );
  rememberAttribute(field, "maxlength", restores);

  // The source uses a text input with numeric inputmode and a visible
  // +974 0000 0000 placeholder. Do not add an unobserved maxLength or regex.
  field.type = "text";
  field.inputMode = "numeric";
  field.dir = "ltr";
  field.removeAttribute("maxlength");
  field.classList.remove("ds-base-input__field--only-placeholder");
}

function configureCheckbox(
  field: RetirementField,
  restores: CleanupAction[]
): void {
  rememberProperty(
    () => field.disabled,
    value => {
      field.disabled = value;
    },
    restores
  );
  rememberProperty(
    () => field.checked,
    value => {
      field.checked = value;
    },
    restores
  );
  rememberAttribute(field, "aria-disabled", restores);
  rememberAttribute(field, "aria-invalid", restores);
  rememberAttribute(field, "aria-describedby", restores);
  rememberAttribute(field, "name", restores);
  rememberAttribute(field, "autocomplete", restores);
  rememberAttribute(field, "data-private", restores);
  rememberAttribute(field, "data-hj-suppress", restores);
  rememberClass(field, restores);

  field.disabled = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("name", "privacyPolicyAgreed");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
}

function fieldRoot(field: RetirementField): HTMLElement | null {
  return field.closest<HTMLElement>(
    '[data-test="InputQC-root"], [data-test="PhoneQC-input-root"], [data-test="InputEmailQC-input-root"]'
  );
}

function addInputError(
  field: RetirementField,
  message: string | null,
  errorId: string,
  errorNodes: HTMLElement[]
): void {
  field.setAttribute("aria-invalid", "true");
  const root = fieldRoot(field);
  const wrapper = field.closest<HTMLElement>(".ds-base-input__wrapper");
  const phoneGroup = field.closest<HTMLElement>('[data-test="PhoneQC"]');
  const label = root?.querySelector<HTMLElement>(
    '[data-test="InputQC-label"], [data-test="InputEmailQC-input-label"]'
  );

  wrapper?.classList.add("ds-base-input__wrapper--error");
  if (phoneGroup) phoneGroup.classList.add("ds-base-phone-input--error");
  if (label && root?.matches('[data-test="InputQC-root"]'))
    label.classList.add("ds-base-input__label--error");

  if (!message || !root) return;
  const list = root.ownerDocument.createElement("ul");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.localRetirementError = errorId;
  list.id = errorId;
  const item = root.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.dataset.test = "ErrorsListItem";
  item.textContent = message;
  list.appendChild(item);
  root.appendChild(list);
  errorNodes.push(list);

  const describedBy = field.getAttribute("aria-describedby") ?? "";
  if (!describedBy.split(/\s+/).includes(errorId))
    field.setAttribute("aria-describedby", `${describedBy} ${errorId}`.trim());
}

function addPrivacyError(
  field: RetirementField,
  formButtons: HTMLElement | null,
  message: string | null,
  errorNodes: HTMLElement[]
): void {
  field.setAttribute("aria-invalid", "true");
  field.classList.add("ds-base-checkbox__input--error");
  if (!message || !formButtons) return;

  const span = field.ownerDocument.createElement("span");
  span.className = "form-wrapper__buttons-text-error text-small-regular";
  span.dataset.localRetirementError = "privacy";
  span.id = "retirement-privacy-error";
  span.textContent = message;
  const policy = formButtons.querySelector<HTMLElement>(
    ".form-wrapper__policy-agreements"
  );
  formButtons.insertBefore(span, policy ?? formButtons.firstChild);
  errorNodes.push(span);
  field.setAttribute("aria-describedby", span.id);
}

/** Install local-only retirement controls and return an idempotent cleanup. */
export function installRetirementControls(
  root: HTMLElement,
  context: RetirementControlsContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const scope = retirementScope(root);
  const fullName = scope.querySelector<RetirementField>(
    '[data-local-field="full-name"], input[data-test="InputQC"]'
  );
  const phone = scope.querySelector<RetirementField>(
    '[data-local-field="phone"], input[data-test="PhoneQC-input"]'
  );
  const email = scope.querySelector<RetirementField>(
    '[data-local-field="email"], input[data-test="InputEmailQC-input"]'
  );
  const privacy = scope.querySelector<RetirementField>(
    '[data-local-field="privacy-consent"], input[data-test="CheckboxQC"]'
  );
  const quoteButtons = Array.from(
    scope.querySelectorAll<HTMLButtonElement>(
      'button[data-local-action="quote"]'
    )
  );
  const formButtons =
    privacy?.closest<HTMLElement>(".form-wrapper__buttons") ?? null;

  if (!fullName && !phone && !email && !privacy && quoteButtons.length === 0)
    return emptyCleanup();

  const restores: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];
  const errorNodes: HTMLElement[] = [];
  const staticErrorNodes = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-retirement-error]")
  ).map(node => ({
    node,
    parent: node.parentElement,
    nextSibling: node.nextSibling,
  }));
  const removeStaticErrorNodes = (key?: string) => {
    staticErrorNodes.forEach(record => {
      if (!key || record.node.dataset.localRetirementError === key)
        record.node.remove();
    });
  };
  const restoreStaticErrorNodes = () => {
    staticErrorNodes.forEach(record => {
      if (!record.parent || record.node.isConnected) return;
      record.parent.insertBefore(
        record.node,
        record.nextSibling && record.nextSibling.parentNode === record.parent
          ? record.nextSibling
          : null
      );
    });
  };
  let cleaned = false;

  if (fullName) configureInput(fullName, restores, false);
  if (phone) configureInput(phone, restores, true);
  if (email) configureInput(email, restores, false);
  if (privacy) configureCheckbox(privacy, restores);

  const initialErrorClasses: Array<{
    element: Element;
    className: string;
  }> = [];
  const rememberErrorClass = (element: Element | null) => {
    if (!element) return;
    initialErrorClasses.push({ element, className: element.className });
    restores.push(() => {
      element.className =
        initialErrorClasses.find(record => record.element === element)
          ?.className ?? element.className;
    });
  };
  if (fullName) {
    rememberErrorClass(fieldRoot(fullName));
    rememberErrorClass(
      fieldRoot(fullName)?.querySelector('[data-test="InputQC-label"]') ?? null
    );
  }
  if (phone) {
    rememberErrorClass(fieldRoot(phone));
    rememberErrorClass(phone.closest('[data-test="PhoneQC"]'));
    rememberErrorClass(
      phone
        .closest('[data-test="PhoneQC"]')
        ?.querySelector('[data-test="PhoneQC-country-select"]') ?? null
    );
  }
  if (privacy) rememberErrorClass(privacy);

  const clearErrors = () => {
    while (errorNodes.length) errorNodes.pop()?.remove();
    removeStaticErrorNodes();
    [fullName, phone, email, privacy].forEach(field => {
      if (!field) return;
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    });
    fullName
      ?.closest<HTMLElement>(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--error");
    phone
      ?.closest<HTMLElement>(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--error");
    phone
      ?.closest<HTMLElement>('[data-test="PhoneQC"]')
      ?.classList.remove("ds-base-phone-input--error");
    phone
      ?.closest<HTMLElement>('[data-test="PhoneQC"]')
      ?.querySelector<HTMLElement>('[data-test="PhoneQC-country-select"]')
      ?.classList.remove("ds-country-select--error");
    fullName
      ?.closest<HTMLElement>('[data-test="InputQC-root"]')
      ?.querySelector<HTMLElement>('[data-test="InputQC-label"]')
      ?.classList.remove("ds-base-input__label--error");
    privacy?.classList.remove("ds-base-checkbox__input--error");
  };

  const clearFieldError = (field: RetirementField | null) => {
    if (!field) return;
    const staticErrorKey =
      field === fullName
        ? "full-name"
        : field === phone
          ? "phone"
          : field === privacy
            ? "privacy"
            : undefined;
    removeStaticErrorNodes(staticErrorKey);
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
    field
      .closest<HTMLElement>(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--error");
    field
      .closest<HTMLElement>('[data-test="PhoneQC"]')
      ?.classList.remove("ds-base-phone-input--error");
    field
      .closest<HTMLElement>('[data-test="PhoneQC"]')
      ?.querySelector<HTMLElement>('[data-test="PhoneQC-country-select"]')
      ?.classList.remove("ds-country-select--error");
    field
      .closest<HTMLElement>('[data-test="InputQC-root"]')
      ?.querySelector<HTMLElement>('[data-test="InputQC-label"]')
      ?.classList.remove("ds-base-input__label--error");
    if (field === privacy)
      field.classList.remove("ds-base-checkbox__input--error");
    for (let index = errorNodes.length - 1; index >= 0; index -= 1) {
      const node = errorNodes[index];
      if (
        (field === privacy &&
          node.dataset.localRetirementError === "privacy") ||
        (field !== privacy && node.parentElement === fieldRoot(field))
      ) {
        node.remove();
        errorNodes.splice(index, 1);
      }
    }
  };

  const addListener = (
    target: EventTarget,
    type: string,
    listener: EventListener
  ) => {
    target.addEventListener(type, listener);
    listenerRemovals.push(() => target.removeEventListener(type, listener));
  };
  if (fullName) addListener(fullName, "input", () => clearFieldError(fullName));
  if (phone) addListener(phone, "input", () => clearFieldError(phone));
  if (email) addListener(email, "input", () => clearFieldError(email));
  if (privacy) addListener(privacy, "change", () => clearFieldError(privacy));

  const handleQuoteClick: EventListener = event => {
    const mouseEvent = event as MouseEvent;
    const target = mouseEvent.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>(
      'button[data-local-action="quote"]'
    );
    if (!button || !scope.contains(button)) return;

    event.preventDefault();
    event.stopPropagation();

    clearErrors();
    const validation = validateRetirementOffer(
      {
        fullName: fullName?.value,
        phone: phone?.value,
        email: email?.value,
        privacyAgreed: privacy?.checked === true,
      },
      context.locale
    );

    if (fullName && validation.fullName)
      addInputError(
        fullName,
        validation.fullName,
        `retirement-${context.locale}-full-name-error`,
        errorNodes
      );
    if (phone && validation.phone)
      addInputError(
        phone,
        validation.phone,
        `retirement-${context.locale}-phone-error`,
        errorNodes
      );
    if (privacy)
      addPrivacyError(privacy, formButtons, validation.privacy, errorNodes);

    const firstInvalid =
      validation.firstInvalid === "full-name"
        ? fullName
        : validation.firstInvalid === "phone"
          ? phone
          : validation.firstInvalid === "privacy"
            ? privacy
            : null;
    firstInvalid?.focus({ preventScroll: true });
    if (validation.valid)
      context.onNotice(RETIREMENT_NOT_SENT_NOTICE[context.locale]);
  };
  scope.addEventListener("click", handleQuoteClick, true);
  listenerRemovals.push(() =>
    scope.removeEventListener("click", handleQuoteClick, true)
  );

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    while (errorNodes.length) errorNodes.pop()?.remove();
    restoreStaticErrorNodes();
    for (let index = restores.length - 1; index >= 0; index -= 1)
      restores[index]();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
