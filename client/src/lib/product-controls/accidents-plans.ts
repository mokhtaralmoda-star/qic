import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import {
  ACCIDENTS_PLANS_COPY,
  ACCIDENTS_PLAN_OPTIONS,
  formatAccidentsPlanPrice,
  type AccidentsPlanPrice,
} from "./accidents-plans-data";

export {
  ACCIDENTS_PLAN_700_GROUPS,
  ACCIDENTS_PLAN_OPTIONS,
} from "./accidents-plans-data";
export {
  accidentsPlanCopy,
  formatAccidentsPlanPrice,
} from "./accidents-plans-data";

const PLANS_PATH = (locale: AccidentsLocale): string =>
  `/${locale}/personal-accident-insurance/payment-select-plan`;

export function accidentsPlansPath(locale: AccidentsLocale): string {
  return PLANS_PATH(locale);
}

export function accidentsPlansBackPath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/user-contacts`;
}

function planPrice(value: string | undefined): AccidentsPlanPrice | null {
  const parsed = Number(value);
  return parsed === 700 || parsed === 400 || parsed === 200 ? parsed : null;
}

type AccordionRef = {
  item: HTMLElement;
  header: HTMLElement;
  arrow: HTMLElement;
  content: HTMLElement;
  timer: ReturnType<typeof setTimeout> | null;
};

type AttributeSnapshot = {
  present: boolean;
  value: string | null;
};

function attributeSnapshot(element: Element, name: string): AttributeSnapshot {
  return {
    present: element.hasAttribute(name),
    value: element.getAttribute(name),
  };
}

function restoreAttribute(
  element: Element,
  name: string,
  snapshot: AttributeSnapshot
): void {
  if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
  else element.removeAttribute(name);
}

function pageScope(root: HTMLElement): HTMLElement | null {
  if (
    root.matches(
      ".pab-payment-select-plan, [data-product-id='accidents-flow-payment-select-plan']"
    )
  )
    return root;
  return root.querySelector<HTMLElement>(
    ".pab-payment-select-plan, [data-product-id='accidents-flow-payment-select-plan']"
  );
}

function selectedRadio(
  radios: readonly HTMLInputElement[]
): HTMLInputElement | null {
  return radios.find(radio => radio.checked) ?? radios[0] ?? null;
}

function renderPrice(value: number): string {
  return formatAccidentsPlanPrice(value);
}

/**
 * Install the safe local adapter for the captured payment-select-plan screen.
 * It does not dispatch a quote action, use storage, persist a scheme code, or
 * navigate to the known-but-untransferred quote route.
 */
export function installAccidentsPlansControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const scope = pageScope(root);
  const form = scope?.querySelector<HTMLFormElement>("form.boxForm_step5");
  const groups = form?.querySelector<HTMLElement>(".selectPlan_pab");
  const unavailable = form?.querySelector<HTMLElement>(
    "[data-plan-unavailable]"
  );
  const radios = Array.from(
    form?.querySelectorAll<HTMLInputElement>(
      'input[type="radio"][name="policyPrice"]'
    ) ?? []
  );
  const proceed = form?.querySelector<HTMLButtonElement>(
    '[data-local-action="accidents-plans-continue"], button.mainBtn'
  );
  const back = scope?.querySelector<HTMLElement>(".return_rr");

  if (
    !scope ||
    !form ||
    !groups ||
    !unavailable ||
    radios.length !== 3 ||
    !proceed
  )
    return () => {};

  const initialMarkup = form.innerHTML;
  const initialRadioState = radios.map(radio => ({
    radio,
    checked: radio.checked,
    defaultChecked: radio.defaultChecked,
  }));
  const backSnapshot = back
    ? {
        tabIndex: back.tabIndex,
        role: attributeSnapshot(back, "role"),
      }
    : null;
  const accordionRefs: AccordionRef[] = [];
  Array.from(groups.querySelectorAll<HTMLElement>(".accordion-item")).forEach(
    item => {
      const header = item.querySelector<HTMLElement>(".accordion-header");
      const arrow = item.querySelector<HTMLElement>(".icon");
      const content = item.querySelector<HTMLElement>(".accordion-content");
      if (header && arrow && content)
        accordionRefs.push({ item, header, arrow, content, timer: null });
    }
  );
  let selected: AccidentsPlanPrice =
    planPrice(selectedRadio(radios)?.dataset.planPrice) ?? 700;
  let activeContext: AccidentsControlContext | null = context;
  let disposed = false;

  const setAccordionAttributes = (
    ref: AccordionRef,
    expanded: boolean
  ): void => {
    ref.header.setAttribute("aria-expanded", String(expanded));
    ref.arrow.setAttribute("aria-hidden", String(!expanded));
  };

  const closeAccordion = (ref: AccordionRef): void => {
    if (ref.timer) {
      clearTimeout(ref.timer);
      ref.timer = null;
    }
    setAccordionAttributes(ref, false);
    ref.content.style.display = "none";
  };

  const toggleAccordion = (ref: AccordionRef): void => {
    const expanded = ref.header.getAttribute("aria-expanded") === "true";
    if (expanded) {
      setAccordionAttributes(ref, false);
      if (!ref.timer) {
        ref.timer = setTimeout(() => {
          ref.content.style.display = "none";
          ref.timer = null;
        }, 10);
      }
      return;
    }

    if (ref.timer) {
      clearTimeout(ref.timer);
      ref.timer = null;
    }
    setAccordionAttributes(ref, true);
    ref.content.style.removeProperty("display");
  };

  const resetAccordions = (): void => {
    accordionRefs.forEach(closeAccordion);
  };

  const renderSelectedPlan = (price: AccidentsPlanPrice): void => {
    selected = price;
    radios.forEach(radio => {
      radio.checked = planPrice(radio.dataset.planPrice) === selected;
    });
    groups.dataset.selectedPlan = String(selected);
    groups.setAttribute("aria-hidden", String(selected !== 700));
    unavailable.setAttribute("aria-hidden", String(selected === 700));
    if (selected === 700) {
      groups.style.removeProperty("display");
      unavailable.style.display = "none";
    } else {
      resetAccordions();
      groups.style.display = "none";
      unavailable.style.removeProperty("display");
    }
  };

  const goBack = (): void => {
    const current = activeContext;
    if (!current) return;
    current.navigate(accidentsPlansBackPath(current.locale));
  };

  const submitBoundary = (): void => {
    const current = activeContext;
    if (!current) return;
    const copy = ACCIDENTS_PLANS_COPY[current.locale];
    current.onNotice(
      selected === 700 ? copy.quoteBoundary : copy.quoteBoundaryUnavailable
    );
  };

  const onClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const header = target.closest<HTMLElement>(".accordion-header");
    const accordion = header
      ? accordionRefs.find(ref => ref.header === header)
      : null;
    if (accordion) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(accordion);
      return;
    }

    const radio = target.closest<HTMLInputElement>(
      'input[type="radio"][name="policyPrice"]'
    );
    if (radio && radios.includes(radio)) {
      // Let the native radio default action run; the change handler owns the
      // resulting plan state and blocks generic flow listeners.
      event.stopImmediatePropagation();
      return;
    }

    const label = target.closest<HTMLLabelElement>("label[for]");
    if (label && form.contains(label)) {
      event.stopImmediatePropagation();
      return;
    }

    if (back?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      goBack();
      return;
    }

    if (proceed.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      submitBoundary();
    }
  };

  const onChange = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !radios.includes(target))
      return;
    event.stopImmediatePropagation();
    const next = planPrice(target.dataset.planPrice);
    if (next !== null) renderSelectedPlan(next);
  };

  const onSubmit = (event: SubmitEvent): void => {
    if (event.target !== form) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    submitBoundary();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!(event.target instanceof Element)) return;
    const header = event.target.closest<HTMLElement>(".accordion-header");
    const accordion = header
      ? accordionRefs.find(ref => ref.header === header)
      : null;
    if (accordion && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(accordion);
      return;
    }
    if (
      back?.contains(event.target) &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      goBack();
    }
  };

  back?.setAttribute("role", "button");
  if (back) back.tabIndex = 0;
  proceed.type = "button";
  proceed.dataset.localAction = "accidents-plans-continue";
  proceed.setAttribute("aria-disabled", "false");
  radios.forEach(radio => {
    radio.autocomplete = "off";
    radio.dataset.localPlanReference = radio.value;
  });
  accordionRefs.forEach(ref => {
    ref.header.tabIndex = 0;
    ref.header.setAttribute("role", "button");
    setAccordionAttributes(ref, false);
    ref.content.style.display = "none";
  });
  renderSelectedPlan(selected);

  root.addEventListener("click", onClick, true);
  root.addEventListener("change", onChange, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("keydown", onKeyDown, true);

  return () => {
    if (disposed) return;
    disposed = true;
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("change", onChange, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("keydown", onKeyDown, true);

    accordionRefs.forEach(ref => {
      if (ref.timer) clearTimeout(ref.timer);
      ref.timer = null;
      setAccordionAttributes(ref, false);
      ref.content.style.display = "none";
      ref.header.removeAttribute("role");
      ref.header.removeAttribute("tabindex");
    });
    initialRadioState.forEach(({ radio, checked, defaultChecked }) => {
      radio.checked = false;
      radio.defaultChecked = false;
      radio.checked = checked;
      radio.defaultChecked = defaultChecked;
    });
    if (back && backSnapshot) {
      back.tabIndex = backSnapshot.tabIndex;
      restoreAttribute(back, "role", backSnapshot.role);
    }
    activeContext = null;
    selected = 700;
    form.innerHTML = initialMarkup;
  };
}
