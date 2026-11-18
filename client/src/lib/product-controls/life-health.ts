export type LifeHealthLocale = "ar" | "en";

export interface LifeHealthControlsContext {
  locale: LifeHealthLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type LifeClassicPreviewBranch = "plans" | "plus";

/** The public route handler branches at age 64; this is not a quote calculation. */
export const LIFE_CLASSIC_BRANCH_AGE = 64;

const COPY = {
  ar: {
    dateRequired: "املأ الحقل",
    phoneRequired: "أدخل رقم جوالك",
    boundary:
      "هذه معاينة محلية فقط؛ لم يتم إرسال عرض سعر أو رمز تحقق أو بيانات شخصية.",
  },
  en: {
    dateRequired: "Fill in the field",
    phoneRequired: "Enter your mobile number",
    boundary:
      "Local preview only; no quote, OTP, or personal data was submitted.",
  },
} as const;

type CleanupAction = () => void;

const installedRoots = new WeakMap<HTMLElement, CleanupAction>();

function rememberOnce(
  element: Element,
  key: string,
  restore: CleanupAction,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  let keys = seen.get(element);
  if (!keys) {
    keys = new Set<string>();
    seen.set(element, keys);
  }
  if (keys.has(key)) return;
  keys.add(key);
  actions.push(restore);
}

function rememberAttribute(
  element: Element,
  name: string,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const hadAttribute = element.hasAttribute(name);
  const oldValue = element.getAttribute(name);
  rememberOnce(
    element,
    `attribute:${name}`,
    () => {
      if (hadAttribute) element.setAttribute(name, oldValue ?? "");
      else element.removeAttribute(name);
    },
    seen,
    actions
  );
}

function rememberClass(
  element: Element,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldClassName = element.className;
  rememberOnce(
    element,
    "className",
    () => {
      element.className = oldClassName;
    },
    seen,
    actions
  );
}

function rememberProperty<T>(
  element: Element,
  key: string,
  read: () => T,
  restore: (value: T) => void,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldValue = read();
  rememberOnce(
    element,
    `property:${key}`,
    () => restore(oldValue),
    seen,
    actions
  );
}

function rememberHtml(
  element: Element,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldHtml = element.innerHTML;
  rememberOnce(
    element,
    "innerHTML",
    () => {
      element.innerHTML = oldHtml;
    },
    seen,
    actions
  );
}

function flowScope(root: HTMLElement): HTMLElement {
  if (
    root.matches(
      'main[data-product-id="life-health-flow-classic"], main[data-original-flow-product="life-health"]'
    )
  )
    return root;

  return (
    root.querySelector<HTMLElement>(
      'main[data-product-id="life-health-flow-classic"], main[data-original-flow-product="life-health"]'
    ) ?? root
  );
}

function parseLifeClassicDate(value: string): {
  year: number;
  month: number;
  day: number;
} | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  )
    return null;
  return { year, month, day };
}

/** Calculate age only for the source-backed branch preview; no customer data is stored. */
export function lifeClassicAgeAt(
  value: string,
  asOf = new Date()
): number | null {
  const parsed = parseLifeClassicDate(value);
  if (!parsed) return null;
  const year = asOf.getUTCFullYear();
  const month = asOf.getUTCMonth() + 1;
  const day = asOf.getUTCDate();
  let age = year - parsed.year;
  if (month < parsed.month || (month === parsed.month && day < parsed.day))
    age -= 1;
  return age >= 0 ? age : null;
}

/** Return the static public handler edge without claiming that plans were reached. */
export function lifeClassicPreviewBranch(
  value: string,
  asOf = new Date()
): LifeClassicPreviewBranch | null {
  const age = lifeClassicAgeAt(value, asOf);
  if (age === null) return null;
  return age <= LIFE_CLASSIC_BRANCH_AGE ? "plans" : "plus";
}

/**
 * The public validator's full-digit rule: 974 + a Qatar local number starting
 * with 3, 5, 6, or 7 and containing at least eight local digits. There is no
 * invented max length here because the public source published none.
 */
export function isLifeHealthQatarPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  if (!/^974[3567]/.test(digits)) return false;
  return digits.slice(3).length >= 8;
}

function errorListFor(
  field: HTMLInputElement,
  message: string,
  seen: WeakMap<Element, Set<string>>,
  restoreActions: CleanupAction[]
): void {
  const component = field.closest<HTMLElement>(
    '[data-test="InputDateQC"], [data-test="PhoneQC"]'
  );
  const baseInput = field.closest<HTMLElement>(".ds-base-input");
  if (!baseInput) return;

  const wrapper = baseInput.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  const label = baseInput.querySelector<HTMLElement>(".ds-base-input__label");
  if (wrapper) {
    rememberClass(wrapper, seen, restoreActions);
    wrapper.classList.add("ds-base-input__wrapper--error");
  }
  if (label) {
    rememberClass(label, seen, restoreActions);
    label.classList.add("ds-base-input__label--error");
  }
  rememberAttribute(field, "aria-invalid", seen, restoreActions);
  field.setAttribute("aria-invalid", "true");

  if (component?.matches('[data-test="PhoneQC"]')) {
    rememberClass(component, seen, restoreActions);
    component.classList.add("ds-base-phone-input--error");
  }

  let list = baseInput.querySelector<HTMLElement>("ul.ds-errors-list");
  if (!list) {
    list = baseInput.ownerDocument.createElement("ul");
    list.className = "ds-errors-list text-small-regular";
    baseInput.appendChild(list);
    const createdList = list;
    restoreActions.push(() => createdList.remove());
  } else {
    rememberHtml(list, seen, restoreActions);
  }

  list.textContent = "";
  const item = baseInput.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.setAttribute("data-test", "ErrorsListItem");
  item.textContent = message;
  list.appendChild(item);
}

function markProtectedField(
  field: HTMLInputElement | null,
  localField: "date-of-birth" | "phone",
  seen: WeakMap<Element, Set<string>>,
  restoreActions: CleanupAction[]
): void {
  if (!field) return;
  rememberProperty(
    field,
    "disabled",
    () => field.disabled,
    value => {
      field.disabled = value;
    },
    seen,
    restoreActions
  );
  rememberAttribute(field, "aria-disabled", seen, restoreActions);
  rememberAttribute(field, "data-local-field", seen, restoreActions);
  field.disabled = true;
  field.setAttribute("aria-disabled", "true");
  field.setAttribute("data-local-field", localField);
}

function markLocalPhoneField(
  field: HTMLInputElement | null,
  seen: WeakMap<Element, Set<string>>,
  restoreActions: CleanupAction[]
): void {
  if (!field) return;
  rememberProperty(
    field,
    "disabled",
    () => field.disabled,
    value => {
      field.disabled = value;
    },
    seen,
    restoreActions
  );
  rememberProperty(
    field,
    "readOnly",
    () => field.readOnly,
    value => {
      field.readOnly = value;
    },
    seen,
    restoreActions
  );
  [
    "aria-disabled",
    "data-local-field",
    "data-local-phone",
    "autocomplete",
    "data-private",
    "data-hj-suppress",
  ].forEach(name => rememberAttribute(field, name, seen, restoreActions));
  field.disabled = false;
  field.readOnly = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("data-local-field", "phone");
  // OriginalFlow's generic phone pass runs after this adapter and keys off
  // this marker; Home's pass already handled the same field before this call.
  field.setAttribute("data-local-phone", "true");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
}

export function isLifeClassicControlsRoute(route: string): boolean {
  const logical = route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(ar|en)\//, "");
  return (
    logical === "life-classic" || logical === "life-health-protection/flow"
  );
}

/**
 * Install the public Life Classic gate preview only. The source stops at a
 * protected Qatar-phone/DOB entry gate; this adapter enables only local phone
 * typing, never stores it, and never calls the protected lead/quote flow.
 */
export function installLifeHealthControls(
  root: HTMLElement,
  context: LifeHealthControlsContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  if (!isLifeClassicControlsRoute(context.route)) return () => {};

  const scope = flowScope(root);
  const gateButtons = Array.from(
    scope.querySelectorAll<HTMLElement>(
      '[data-original-flow-gate], [data-local-action="preview"]'
    )
  );
  if (gateButtons.length === 0) return () => {};

  const seen = new WeakMap<Element, Set<string>>();
  const restoreActions: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];

  const dateInput =
    scope.querySelector<HTMLInputElement>(
      'input[data-local-field="date-of-birth"]'
    ) ??
    scope.querySelector<HTMLInputElement>(
      '[data-test="InputDateQC"] input[data-test="InputQC"], [data-test="InputDateQC"] input'
    );
  const phoneInput =
    scope.querySelector<HTMLInputElement>('input[data-local-field="phone"]') ??
    scope.querySelector<HTMLInputElement>(
      'input[data-local-phone], input[data-test="PhoneQC-input"], [data-test="PhoneQC"] input'
    );
  const phoneComponent = phoneInput?.closest<HTMLElement>(
    '[data-test="PhoneQC"]'
  );

  markProtectedField(dateInput, "date-of-birth", seen, restoreActions);
  markLocalPhoneField(phoneInput, seen, restoreActions);
  if (phoneComponent) {
    rememberAttribute(phoneComponent, "data-local-field", seen, restoreActions);
    rememberAttribute(
      phoneComponent,
      "data-local-prefix",
      seen,
      restoreActions
    );
    phoneComponent.setAttribute("data-local-field", "phone");
    phoneComponent.setAttribute("data-local-prefix", "+974");
  }

  gateButtons.forEach(button => {
    rememberAttribute(
      button,
      "data-local-non-submitting",
      seen,
      restoreActions
    );
    button.setAttribute("data-local-non-submitting", "true");
  });

  const showEmptyValidation = () => {
    const copy = COPY[context.locale];
    if (!dateInput?.value.trim())
      if (dateInput)
        errorListFor(dateInput, copy.dateRequired, seen, restoreActions);
    if (!phoneInput?.value.trim())
      if (phoneInput)
        errorListFor(phoneInput, copy.phoneRequired, seen, restoreActions);
  };

  const handleGate = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const gate = target.closest<HTMLElement>(
      '[data-original-flow-gate], [data-local-action="preview"]'
    );
    if (!gate || !scope.contains(gate)) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    showEmptyValidation();

    const hasDate = Boolean(dateInput?.value.trim());
    const hasPhone = Boolean(phoneInput?.value.trim());
    if (!hasDate || !hasPhone) return;

    // A valid-looking local preview still cannot claim a quote. The branch is
    // exposed only in a boundary notice; navigate() is deliberately unused.
    const branch = dateInput ? lifeClassicPreviewBranch(dateInput.value) : null;
    const suffix = branch ? ` (${branch})` : "";
    context.onNotice(`${COPY[context.locale].boundary}${suffix}`);
  };

  const handleSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !scope.contains(form)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    showEmptyValidation();
  };

  root.addEventListener("click", handleGate, true);
  root.addEventListener("submit", handleSubmit, true);
  listenerRemovals.push(() =>
    root.removeEventListener("click", handleGate, true)
  );
  listenerRemovals.push(() =>
    root.removeEventListener("submit", handleSubmit, true)
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    for (let index = restoreActions.length - 1; index >= 0; index -= 1)
      restoreActions[index]();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}

export type LifeClassicRecoveredPlanId = "plus" | "classic";

const RECOVERED_PLANS_COPY = {
  ar: {
    selected:
      "تم اختيار الخطة في معاينة محلية فقط؛ لم يبدأ عرض سعر ولم تُرسل بيانات.",
  },
  en: {
    selected:
      "Plan selected in local preview only; no quote started and no data was sent.",
  },
} as const;

const installedRecoveredPlanRoots = new WeakMap<HTMLElement, CleanupAction>();

export function isLifeHealthRecoveredPlansRoute(route: string): boolean {
  const logical = route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(ar|en)\//, "");
  return logical === "life-classic/coverage";
}

/**
 * Install only the recovered public plan-comparison controls. The source page
 * proves the two plan options and their order, but does not prove a safe local
 * quote transition; selection therefore stays a local visual state.
 */
export function installLifeHealthRecoveredPlansControls(
  root: HTMLElement,
  context: LifeHealthControlsContext
): () => void {
  const previous = installedRecoveredPlanRoots.get(root);
  if (previous) previous();

  if (!isLifeHealthRecoveredPlansRoute(context.route)) return () => {};

  const scope =
    root.querySelector<HTMLElement>(
      'main[data-original-flow-product="life-health"][data-source-template-recovered="true"]'
    ) ?? root;
  const planButtons = Array.from(
    scope.querySelectorAll<HTMLButtonElement>(
      'button[data-local-action="preview-plan"][data-plan-id]'
    )
  );
  const planColumns = Array.from(
    scope.querySelectorAll<HTMLElement>(".recovered-plan-column[data-plan-id]")
  );
  if (planButtons.length === 0 || planColumns.length === 0) return () => {};

  const seen = new WeakMap<Element, Set<string>>();
  const restoreActions: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];

  const setSelected = (selected: LifeClassicRecoveredPlanId) => {
    planColumns.forEach(column => {
      const isSelected = column.getAttribute("data-plan-id") === selected;
      rememberAttribute(column, "data-selected", seen, restoreActions);
      column.setAttribute("data-selected", String(isSelected));
    });
    planButtons.forEach(button => {
      const isSelected = button.dataset.planId === selected;
      rememberAttribute(button, "aria-pressed", seen, restoreActions);
      button.setAttribute("aria-pressed", String(isSelected));
    });
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const planButton = target.closest<HTMLButtonElement>(
      'button[data-local-action="preview-plan"][data-plan-id]'
    );
    if (planButton && scope.contains(planButton)) {
      const planId = planButton.dataset.planId;
      if (planId !== "plus" && planId !== "classic") return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setSelected(planId);
      context.onNotice(RECOVERED_PLANS_COPY[context.locale].selected);
      return;
    }

    const back = target.closest<HTMLElement>(
      '[data-local-action="back-preview"][data-local-back-route]'
    );
    if (back && scope.contains(back)) {
      const route = back.dataset.localBackRoute;
      if (!route) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      context.navigate(route);
      return;
    }

    const language = target.closest<HTMLAnchorElement>(
      "a[data-original-flow-language][data-local-target-route]"
    );
    if (language && scope.contains(language)) {
      const locale = language.dataset.originalFlowLanguage;
      const targetRoute = language.dataset.localTargetRoute;
      if ((locale !== "ar" && locale !== "en") || !targetRoute) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      context.navigate(`/${locale}/${targetRoute}`);
    }
  };

  root.addEventListener("click", handleClick, true);
  listenerRemovals.push(() =>
    root.removeEventListener("click", handleClick, true)
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    for (let index = restoreActions.length - 1; index >= 0; index -= 1)
      restoreActions[index]();
    installedRecoveredPlanRoots.delete(root);
  };

  installedRecoveredPlanRoots.set(root, cleanup);
  return cleanup;
}
