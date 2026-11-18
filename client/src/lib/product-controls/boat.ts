import { qatarPhoneDigits } from "../local-phone";
import { sourcePhoneError } from "../source-phone-rules";

export type BoatLocale = "ar" | "en";
export type BoatPlan = "comprehensive" | "third_party_liability";

export type BoatProductControlContext = {
  locale: BoatLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

export const BOAT_POLICY_WORDINGS: Record<BoatPlan, string> = {
  comprehensive: "https://qic.online/pdf/PleasureOwn_Wordings.pdf",
  third_party_liability: "https://qic.online/pdf/PleasureTP_Wordings.pdf",
};

const previewNotice = {
  ar: "معاينة محلية — لم يتم إرسال طلب فعلي",
  en: "Local preview — no request was sent",
} as const;

/**
 * Converts the public Qatar phone presentation to the canonical source digits.
 * The value stays in memory and is never written to a URL or storage.
 */
export function normalizeBoatPhone(value: string): string {
  const subscriber = qatarPhoneDigits(value);
  return subscriber ? `974${subscriber}` : "";
}

export function isValidBoatPhone(value: string): boolean {
  return /^974[3567][0-9]{7}$/.test(normalizeBoatPhone(value));
}

export function boatPhoneError(
  locale: BoatLocale,
  value: string
): string {
  if (!normalizeBoatPhone(value))
    return locale === "ar" ? "أدخل رقم جوالك" : "Enter your mobile number";
  return sourcePhoneError("boat", locale, value);
}

export function boatPlanForTabIndex(index: number): BoatPlan {
  return index === 1 ? "third_party_liability" : "comprehensive";
}

export function boatPolicyHref(plan: BoatPlan): string {
  return BOAT_POLICY_WORDINGS[plan];
}

function boatPreviewMessage(locale: BoatLocale): string {
  return previewNotice[locale];
}

function tabPlan(tab: HTMLButtonElement): BoatPlan {
  return boatPlanForTabIndex(tab.dataset.test === "TabQC-1" ? 1 : 0);
}

function findPhone(button: HTMLButtonElement): HTMLInputElement | null {
  const form = button.closest<HTMLElement>(
    ".form-wrapper, [data-local-demo-form], .offer-visitors-prefill"
  );
  return (
    form?.querySelector<HTMLInputElement>('input[data-test="PhoneQC-input"]') ??
    form?.querySelector<HTMLInputElement>('input[data-local-field="phone"]') ??
    null
  );
}

function clearPhoneError(phone: HTMLInputElement): void {
  const wrapper = phone.closest<HTMLElement>(".ds-base-phone-input");
  wrapper?.querySelectorAll("[data-boat-phone-error]").forEach(node => node.remove());
  phone.removeAttribute("aria-invalid");
  phone.setCustomValidity("");
  wrapper?.classList.remove("ds-base-phone-input--error");
  phone
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--error");
}

function showPhoneError(
  phone: HTMLInputElement,
  locale: BoatLocale,
  message: string
): void {
  clearPhoneError(phone);
  phone.setAttribute("aria-invalid", "true");
  phone.setCustomValidity(message);
  const wrapper = phone.closest<HTMLElement>(".ds-base-phone-input");
  wrapper?.classList.add("ds-base-phone-input--error");
  phone
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--error");
  if (!wrapper) return;
  const errors = document.createElement("ul");
  errors.className = "ds-errors-list text-small-regular";
  errors.dataset.boatPhoneError = "true";
  const item = document.createElement("li");
  item.className = "ds-errors-list__item";
  item.textContent = message;
  errors.append(item);
  wrapper.append(errors);
  // Do not focus a source field that is still unavailable in a fallback DOM.
  if (!phone.disabled) phone.focus({ preventScroll: true });
}

function setPhoneSourcePresentation(phone: HTMLInputElement): () => void {
  const previous = {
    disabled: phone.disabled,
    readOnly: phone.readOnly,
    type: phone.type,
    inputMode: phone.inputMode,
    maxLength: phone.maxLength,
    required: phone.required,
    attributes: new Map(
      [
        "aria-disabled",
        "data-local-field",
        "data-local-preview",
        "autocomplete",
        "data-private",
        "data-hj-suppress",
      ].map(name => [name, phone.getAttribute(name)])
    ),
  };
  phone.disabled = false;
  phone.readOnly = false;
  phone.type = "tel";
  phone.inputMode = "tel";
  phone.required = true;
  phone.removeAttribute("aria-disabled");
  phone.setAttribute("data-local-field", "phone");
  phone.setAttribute("data-local-preview", "editable-no-submit");
  phone.setAttribute("autocomplete", "off");
  phone.setAttribute("data-private", "true");
  phone.setAttribute("data-hj-suppress", "");
  return () => {
    phone.disabled = previous.disabled;
    phone.readOnly = previous.readOnly;
    phone.type = previous.type;
    phone.inputMode = previous.inputMode;
    phone.maxLength = previous.maxLength;
    phone.required = previous.required;
    previous.attributes.forEach((value, name) => {
      if (value === null) phone.removeAttribute(name);
      else phone.setAttribute(name, value);
    });
    clearPhoneError(phone);
  };
}

function updatePolicyLink(root: HTMLElement, plan: BoatPlan): void {
  const link = root.querySelector<HTMLAnchorElement>(
    "section#includes-block a.landing-includes__downloads-btn"
  );
  if (!link) return;
  link.href = boatPolicyHref(plan);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.dataset.boatPlan = plan;
}

function selectBoatPlan(root: HTMLElement, tab: HTMLButtonElement): boolean {
  const panelId = tab.dataset.localPanel ?? tab.getAttribute("aria-controls");
  const selectedPanel = panelId ? document.getElementById(panelId) : null;
  if (!selectedPanel || !root.contains(selectedPanel)) return false;
  const group = selectedPanel.dataset.localTabPanel;
  if (!group) return false;
  root.querySelectorAll<HTMLElement>("[data-local-tab-panel]").forEach(panel => {
    if (panel.dataset.localTabPanel === group) panel.hidden = panel !== selectedPanel;
  });
  root.querySelectorAll<HTMLButtonElement>("[data-test^=\"TabQC-\"]").forEach(peer => {
    const peerPanel = document.getElementById(
      peer.dataset.localPanel ?? peer.getAttribute("aria-controls") ?? ""
    );
    if (!peerPanel || peerPanel.dataset.localTabPanel !== group) return;
    const selected = peer === tab;
    peer.classList.toggle("ds-tab--active", selected);
    peer.classList.toggle("active", selected);
    peer.setAttribute("aria-selected", String(selected));
    peer.tabIndex = selected ? 0 : -1;
  });
  updatePolicyLink(root, tabPlan(tab));
  return true;
}

/**
 * Installs only the public boat landing interactions observed in the saved
 * source flow. It never submits, navigates to the protected boat-marina
 * continuation, persists a phone value, or creates a quote/payment result.
 */
export function installBoatProductControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  const main =
    root.matches('main[data-product-id="boat"]')
      ? root
      : root.querySelector<HTMLElement>('main[data-product-id="boat"]');
  if (!main) return () => {};

  const phones = Array.from(
    main.querySelectorAll<HTMLInputElement>('input[data-test="PhoneQC-input"]')
  );
  const restorePhones = phones.map(setPhoneSourcePresentation);
  const tabs = Array.from(
    main.querySelectorAll<HTMLButtonElement>("[data-test^=\"TabQC-\"]")
  );
  const tabSnapshot = tabs.map(tab => ({
    tab,
    ariaSelected: tab.getAttribute("aria-selected"),
    tabIndex: tab.tabIndex,
    className: tab.className,
  }));
  const panels = Array.from(
    main.querySelectorAll<HTMLElement>("[data-local-tab-panel]")
  ).map(panel => ({ panel, hidden: panel.hidden }));
  const link = main.querySelector<HTMLAnchorElement>(
    "section#includes-block a.landing-includes__downloads-btn"
  );
  const previousLink = link
    ? {
        href: link.getAttribute("href"),
        target: link.getAttribute("target"),
        rel: link.getAttribute("rel"),
        boatPlan: link.getAttribute("data-boat-plan"),
      }
    : null;

  const selected =
    tabs.find(tab => tab.getAttribute("aria-selected") === "true") ?? tabs[0];
  if (selected) updatePolicyLink(main, tabPlan(selected));

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const tab = target.closest<HTMLButtonElement>("button[data-test^=\"TabQC-\"]");
    if (tab && main.contains(tab)) {
      if (selectBoatPlan(main, tab)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    const quote = target.closest<HTMLButtonElement>(
      'button[data-local-action="quote"]'
    );
    if (!quote || !main.contains(quote)) return;
    event.preventDefault();
    event.stopPropagation();
    const phone = findPhone(quote);
    if (!phone) return;
    if (!normalizeBoatPhone(phone.value)) {
      showPhoneError(phone, context.locale, boatPhoneError(context.locale, phone.value));
      return;
    }
    if (!isValidBoatPhone(phone.value)) {
      showPhoneError(phone, context.locale, boatPhoneError(context.locale, phone.value));
      return;
    }
    clearPhoneError(phone);
    context.onNotice(boatPreviewMessage(context.locale));
  };
  const onInput = (event: Event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && phones.includes(target))
      clearPhoneError(target);
  };

  // Capture is intentional: Home's generic quote/tab handler must not turn the
  // protected source continuation into a local quote or invented route.
  main.addEventListener("click", onClick, true);
  main.addEventListener("input", onInput);

  return () => {
    main.removeEventListener("click", onClick, true);
    main.removeEventListener("input", onInput);
    phones.forEach((phone, index) => restorePhones[index]?.());
    tabSnapshot.forEach(snapshot => {
      snapshot.tab.setAttribute("class", snapshot.className);
      if (snapshot.ariaSelected === null)
        snapshot.tab.removeAttribute("aria-selected");
      else snapshot.tab.setAttribute("aria-selected", snapshot.ariaSelected);
      snapshot.tab.tabIndex = snapshot.tabIndex;
    });
    panels.forEach(snapshot => (snapshot.panel.hidden = snapshot.hidden));
    if (link && previousLink) {
      if (previousLink.href === null) link.removeAttribute("href");
      else link.setAttribute("href", previousLink.href);
      if (previousLink.target === null) link.removeAttribute("target");
      else link.setAttribute("target", previousLink.target);
      if (previousLink.rel === null) link.removeAttribute("rel");
      else link.setAttribute("rel", previousLink.rel);
      if (previousLink.boatPlan === null) link.removeAttribute("data-boat-plan");
      else link.setAttribute("data-boat-plan", previousLink.boatPlan);
    }
  };
}
