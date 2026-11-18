import { formatQatarPhone, qatarPhoneDigits } from "../local-phone";

export type HomeProductControlContext = {
  locale: "ar" | "en";
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

const HOME_ROOT_SELECTOR = 'main[data-product-id="home"]';
const PHONE_SELECTOR =
  'input[data-test="PhoneQC-input"], input[data-local-field="phone"]';
const PHONE_COMPONENT_SELECTOR = ".ds-base-phone-input";
const PHONE_WRAPPER_SELECTOR = ".ds-base-input__wrapper";
const PHONE_COUNTRY_SELECTOR = ".ds-base-phone-input__country-select";
const COVERAGE_TABS_SELECTOR = ".landing-includes .ds-tab";
const COVERAGE_PANELS_SELECTOR =
  ".landing-includes .landing-includes__wrapper[data-local-tab-panel]";

const PHONE_PLACEHOLDER = "+974 0000 0000";
const PHONE_MAX_LENGTH = 14;

const copy = {
  ar: "أدخل رقم جوالك",
  en: "Enter your mobile number",
} as const;

function within<T extends Element>(
  root: HTMLElement,
  selector: string
): T | null {
  if (root.matches(selector)) return root as unknown as T;
  return root.querySelector<T>(selector);
}

function captureAttributes(
  element: Element,
  names: readonly string[]
): Map<string, string | null> {
  return new Map(names.map(name => [name, element.getAttribute(name)]));
}

function restoreAttributes(
  element: Element,
  attributes: Map<string, string | null>
): void {
  attributes.forEach((value, name) => {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  });
}

/**
 * The public home validator normalizes the Qatar prefix before checking the
 * local subscriber digits. This helper deliberately exposes only that local,
 * non-persistent normalization for focused tests and parent integrations.
 */
export function normalizeHomePhone(value: string): string {
  return qatarPhoneDigits(value);
}

export function formatHomePhone(value: string): string {
  return formatQatarPhone(value);
}

export function homePhoneError(locale: "ar" | "en"): string {
  return copy[locale];
}

export function homeCoveragePanelId(
  locale: "ar" | "en",
  index: number
): string {
  return `home-${locale}-tab-${index}`;
}

function findHomePhone(root: HTMLElement): HTMLInputElement | null {
  const main = within<HTMLElement>(root, HOME_ROOT_SELECTOR) ?? root;
  return main.querySelector<HTMLInputElement>(PHONE_SELECTOR);
}

type HomePhoneController = {
  showBlankError: () => void;
  cleanup: () => void;
};

function installHomePhone(
  root: HTMLElement,
  phone: HTMLInputElement,
  locale: "ar" | "en"
): HomePhoneController {
  const phoneComponent = phone.closest<HTMLElement>(PHONE_COMPONENT_SELECTOR);
  const inputRoot = phone.closest<HTMLElement>(".ds-base-input");
  const inputWrapper = phone.closest<HTMLElement>(PHONE_WRAPPER_SELECTOR);
  const countrySelect = phone
    .closest<HTMLElement>(PHONE_COMPONENT_SELECTOR)
    ?.querySelector<HTMLElement>(PHONE_COUNTRY_SELECTOR);

  const originalPhoneAttributes = captureAttributes(phone, [
    "data-local-field",
    "aria-disabled",
    "aria-invalid",
    "autocomplete",
    "dir",
    "inputmode",
    "maxlength",
    "placeholder",
    "required",
    "data-private",
    "data-hj-suppress",
    "data-country-lock",
  ]);
  const originalType = phone.type;
  const originalDisabled = phone.disabled;
  const originalReadOnly = phone.readOnly;
  const originalValue = phone.value;

  const originalCountryAttributes = countrySelect
    ? captureAttributes(countrySelect, [
        "aria-disabled",
        "tabindex",
        "data-country-lock",
      ])
    : null;

  phone.setAttribute("data-local-field", "phone");
  phone.type = "text";
  phone.inputMode = "numeric";
  phone.placeholder = PHONE_PLACEHOLDER;
  phone.maxLength = PHONE_MAX_LENGTH;
  phone.required = true;
  phone.autocomplete = "off";
  phone.dir = "ltr";
  phone.disabled = false;
  phone.readOnly = false;
  phone.removeAttribute("aria-disabled");
  phone.setAttribute("data-private", "true");
  phone.setAttribute("data-hj-suppress", "");
  phone.removeAttribute("aria-invalid");
  phone.setCustomValidity("");

  // The source country control is a locked Qatar selector, not a local
  // country dropdown. Keep its original DS classes and make its lock explicit
  // without adding any invented options.
  if (countrySelect) {
    countrySelect.setAttribute("aria-disabled", "true");
    countrySelect.tabIndex = -1;
    countrySelect.setAttribute("data-country-lock", "");
  }

  let errorList: HTMLUListElement | null = null;
  let createdErrorList = false;
  const existingErrorList =
    phoneComponent?.querySelector<HTMLUListElement>("ul.ds-errors-list") ??
    null;
  const existingErrorText = existingErrorList?.textContent ?? null;
  const existingErrorHidden = existingErrorList?.hidden ?? false;
  const originalPhoneClass = phoneComponent?.className ?? null;
  const originalWrapperClass = inputWrapper?.className ?? null;
  const originalCountryClass = countrySelect?.className ?? null;

  const clearError = () => {
    phoneComponent?.classList.remove("ds-base-phone-input--error");
    inputWrapper?.classList.remove("ds-base-input__wrapper--error");
    countrySelect?.classList.remove(
      "ds-base-phone-input__country-select--error"
    );
    phone.removeAttribute("aria-invalid");
    phone.setCustomValidity("");
    if (createdErrorList && errorList) {
      errorList.remove();
      errorList = null;
    } else if (existingErrorList) {
      existingErrorList.hidden = existingErrorHidden;
      existingErrorList.textContent = existingErrorText;
    }
  };

  const showBlankError = () => {
    phoneComponent?.classList.add("ds-base-phone-input--error");
    inputWrapper?.classList.add("ds-base-input__wrapper--error");
    countrySelect?.classList.add("ds-base-phone-input__country-select--error");
    phone.setAttribute("aria-invalid", "true");
    phone.setCustomValidity(homePhoneError(locale));

    errorList = errorList ?? existingErrorList;
    if (!errorList) {
      errorList = phone.ownerDocument.createElement("ul");
      errorList.className = "ds-errors-list text-small-regular";
      errorList.setAttribute("data-v-71767c25", "");
      errorList.setAttribute("data-v-aef2441b", "");
      errorList.setAttribute("data-local-home-phone-error", "");
      const errorItem = phone.ownerDocument.createElement("li");
      errorItem.className = "ds-errors-list__item";
      errorItem.setAttribute("data-v-71767c25", "");
      errorItem.setAttribute("data-test", "ErrorsListItem");
      errorList.append(errorItem);
      if (inputRoot) inputRoot.insertAdjacentElement("afterend", errorList);
      else phoneComponent?.append(errorList);
      createdErrorList = true;
    }
    const errorItem = errorList.querySelector<HTMLElement>(
      '[data-test="ErrorsListItem"]'
    );
    if (errorItem) errorItem.textContent = homePhoneError(locale);
    else errorList.textContent = homePhoneError(locale);
    errorList.hidden = false;
  };

  const onInput = () => {
    phone.value = formatHomePhone(phone.value);
    clearError();
  };
  const onBlur = () => {
    phone.value = formatHomePhone(phone.value);
  };

  phone.addEventListener("input", onInput);
  phone.addEventListener("blur", onBlur);

  return {
    showBlankError,
    cleanup: () => {
      phone.removeEventListener("input", onInput);
      phone.removeEventListener("blur", onBlur);
      clearError();
      if (errorList && createdErrorList) errorList.remove();
      if (phoneComponent && originalPhoneClass !== null)
        phoneComponent.className = originalPhoneClass;
      if (inputWrapper && originalWrapperClass !== null)
        inputWrapper.className = originalWrapperClass;
      if (countrySelect && originalCountryClass !== null)
        countrySelect.className = originalCountryClass;
      if (countrySelect && originalCountryAttributes)
        restoreAttributes(countrySelect, originalCountryAttributes);
      restoreAttributes(phone, originalPhoneAttributes);
      phone.type = originalType;
      phone.disabled = originalDisabled;
      phone.readOnly = originalReadOnly;
      phone.value = originalValue;
    },
  };
}

type TabSnapshot = {
  element: HTMLButtonElement;
  className: string;
  attributes: Map<string, string | null>;
  tabIndex: number;
};

type PanelSnapshot = {
  element: HTMLElement;
  className: string;
  attributes: Map<string, string | null>;
  hidden: boolean;
};

function installCoverageTabs(
  root: HTMLElement,
  locale: "ar" | "en"
): {
  tabs: HTMLButtonElement[];
  panels: HTMLElement[];
  activate: (tab: HTMLButtonElement) => void;
  cleanup: () => void;
} {
  const tabs = Array.from(
    root.querySelectorAll<HTMLButtonElement>(COVERAGE_TABS_SELECTOR)
  );
  const panels = Array.from(
    root.querySelectorAll<HTMLElement>(COVERAGE_PANELS_SELECTOR)
  );
  const tabSnapshots: TabSnapshot[] = tabs.map(element => ({
    element,
    className: element.className,
    attributes: captureAttributes(element, [
      "aria-controls",
      "aria-selected",
      "role",
      "data-local-panel",
    ]),
    tabIndex: element.tabIndex,
  }));
  const panelSnapshots: PanelSnapshot[] = panels.map(element => ({
    element,
    className: element.className,
    attributes: captureAttributes(element, ["aria-hidden", "role"]),
    hidden: element.hidden,
  }));

  const panelForTab = (tab: HTMLButtonElement, index: number) => {
    const explicitId =
      tab.dataset.localPanel || tab.getAttribute("aria-controls") || "";
    const expectedId = explicitId || homeCoveragePanelId(locale, index);
    const byId = expectedId
      ? root.ownerDocument.getElementById(expectedId)
      : null;
    if (byId && root.contains(byId)) return byId as HTMLElement;
    return panels[index] ?? null;
  };

  const activate = (tab: HTMLButtonElement) => {
    const index = tabs.indexOf(tab);
    if (index < 0) return;
    const selectedPanel = panelForTab(tab, index);
    if (!selectedPanel) return;
    const group = selectedPanel.dataset.localTabPanel;
    const relatedPanels = group
      ? panels.filter(panel => panel.dataset.localTabPanel === group)
      : panels;
    const relatedTabs = tabs.filter(candidate => {
      const candidatePanel = panelForTab(candidate, tabs.indexOf(candidate));
      return !group || candidatePanel?.dataset.localTabPanel === group;
    });

    relatedPanels.forEach(panel => {
      const selected = panel === selectedPanel;
      panel.hidden = !selected;
      panel.setAttribute("aria-hidden", String(!selected));
      panel.setAttribute("role", "tabpanel");
    });
    relatedTabs.forEach(candidate => {
      const selected = candidate === tab;
      const candidatePanel = panelForTab(candidate, tabs.indexOf(candidate));
      candidate.classList.toggle("ds-tab--active", selected);
      candidate.classList.toggle("ds-tab--solid", true);
      candidate.setAttribute("aria-selected", String(selected));
      candidate.setAttribute("role", "tab");
      candidate.tabIndex = selected ? 0 : -1;
      if (candidatePanel?.id) {
        candidate.setAttribute("aria-controls", candidatePanel.id);
        candidate.dataset.localPanel = candidatePanel.id;
      }
    });
  };

  return {
    tabs,
    panels,
    activate,
    cleanup: () => {
      tabSnapshots.forEach(snapshot => {
        snapshot.element.className = snapshot.className;
        snapshot.element.tabIndex = snapshot.tabIndex;
        restoreAttributes(snapshot.element, snapshot.attributes);
      });
      panelSnapshots.forEach(snapshot => {
        snapshot.element.className = snapshot.className;
        snapshot.element.hidden = snapshot.hidden;
        restoreAttributes(snapshot.element, snapshot.attributes);
      });
    },
  };
}

/**
 * Install only the observed public home interactions. The installer never
 * stores or transmits the phone and deliberately lets an already-mounted
 * generic boundary handler decide what to do with a complete phone number.
 */
export function installHomeControls(
  root: HTMLElement,
  context: HomeProductControlContext
): () => void {
  const homeRoot = within<HTMLElement>(root, HOME_ROOT_SELECTOR);
  if (!homeRoot) return () => {};

  const phone = findHomePhone(homeRoot);
  const phoneController = phone
    ? installHomePhone(homeRoot, phone, context.locale)
    : null;
  const tabs = installCoverageTabs(homeRoot, context.locale);

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const tab = target.closest<HTMLButtonElement>(COVERAGE_TABS_SELECTOR);
    if (tab && homeRoot.contains(tab)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      tabs.activate(tab);
      return;
    }

    const cta = target.closest<HTMLElement>(
      '.offer-home__form [data-local-action="demo"], .offer-home__form button.ds-base-button--primary'
    );
    if (!cta || !homeRoot.contains(cta) || !phone) return;
    if (normalizeHomePhone(phone.value).length > 0) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    phoneController?.showBlankError();
    phone.focus();
  };

  homeRoot.addEventListener("click", onClick, true);

  return () => {
    homeRoot.removeEventListener("click", onClick, true);
    phoneController?.cleanup();
    tabs.cleanup();
  };
}
