export type CarCompletionLocale = "ar" | "en";

export type CarCompletionControlsContext = {
  locale: CarCompletionLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

const PLATE_MAX_LENGTH = 8;
const installedRoots = new WeakMap<HTMLElement, () => void>();

const copy = {
  ar: {
    plateRequired: "أدخل رقم اللوحة.",
    plateFormat: "يقبل المصدر أحرفاً لاتينية وأرقاماً بطول لا يتجاوز 8 خانات.",
    plateTypeUnavailable:
      "خيارات نوع اللوحة مرتبطة ببيانات نوع السيارة واستعمالها وقت التشغيل؛ لم تُعرض خيارات غير موثقة.",
    lookupDisabled:
      "تم إيقاف البحث والإرسال المحليين. لم تُرسل بيانات اللوحة إلى الخدمة الأصلية.",
  },
  en: {
    plateRequired: "Enter a plate number.",
    plateFormat:
      "The source accepts Latin letters and digits with a maximum length of 8 characters.",
    plateTypeUnavailable:
      "Plate-type options depend on the vehicle type and usage at runtime; no unverified options are shown.",
    lookupDisabled:
      "Local lookup and submission are disabled. No plate data was sent to the original service.",
  },
} as const;

function cleanRoute(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

function mainFor(root: HTMLElement): HTMLElement | null {
  const selector =
    'main[data-original-flow-product="car"][data-product-id="car-flow-plate-number"]';
  const main = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  return main &&
    (main.dataset.sourceProvenance === "observed" ||
      main.dataset.sourceTemplateRecovered === "true")
    ? main
    : null;
}

export function isCarCompletionPlateNumberRoute(route: string): boolean {
  return cleanRoute(route) === "car-insurance/flow/plate-number";
}

/** Matches the source PlateNumberInput mask before the source max(8) validator. */
export function normalizeCarPlate(value: string): string {
  return value.replace(/[^A-Za-z0-9]/g, "").slice(0, PLATE_MAX_LENGTH);
}

export function isValidCarPlate(value: string): boolean {
  return /^[A-Za-z0-9]{1,8}$/.test(value);
}

function plateInput(main: HTMLElement): HTMLInputElement | null {
  return main.querySelector<HTMLInputElement>(
    'input[data-test="plate-number"], [data-source-component="PlateNumberInput"] input[data-test="platenumber-input"]'
  );
}

function plateTypeInput(main: HTMLElement): HTMLInputElement | null {
  return main.querySelector<HTMLInputElement>(
    '[data-source-component="BaseSelectQC"] input[data-test="plate-type-input"]'
  );
}

function setPlateValidity(
  input: HTMLInputElement,
  locale: CarCompletionLocale
): boolean {
  const value = input.value.trim();
  if (!value) {
    input.setCustomValidity(copy[locale].plateRequired);
    input.setAttribute("aria-invalid", "true");
    return false;
  }
  if (!isValidCarPlate(value)) {
    input.setCustomValidity(copy[locale].plateFormat);
    input.setAttribute("aria-invalid", "true");
    return false;
  }
  input.setCustomValidity("");
  input.removeAttribute("aria-invalid");
  return true;
}

function setNotice(main: HTMLElement, text: string): void {
  const notice = main.querySelector<HTMLElement>(
    "[data-local-car-completion-notice]"
  );
  if (!notice) return;
  notice.textContent = text;
  notice.hidden = false;
}

/**
 * Installs only local behavior for the recovered plate-number template.
 * It never imports the source app, calls a service, reads storage, or submits a form.
 */
export function installCarCompletionControls(
  root: HTMLElement,
  context: CarCompletionControlsContext
): () => void {
  if (!isCarCompletionPlateNumberRoute(context.route)) return () => {};

  installedRoots.get(root)?.();
  const main = mainFor(root);
  if (!main) return () => {};

  const notify = (text: string): void => {
    setNotice(main, text);
    context.onNotice(text);
  };

  const listeners: Array<() => void> = [];
  const add = (type: string, handler: EventListener) => {
    main.addEventListener(type, handler, true);
    listeners.push(() => main.removeEventListener(type, handler, true));
  };

  const input = plateInput(main);
  const typeInput = plateTypeInput(main);
  if (typeInput) {
    typeInput.disabled = true;
    typeInput.setAttribute("aria-disabled", "true");
  }
  const setFocus = (focused: boolean) => {
    input?.classList.toggle("ds-base-input__field--focus", focused);
    input
      ?.closest(".ds-base-input")
      ?.querySelector(".ds-base-input__wrapper")
      ?.classList.toggle("ds-base-input__wrapper--focus", focused);
  };
  if (input) {
    add("input", (event: Event) => {
      if (event.target !== input) return;
      const normalized = normalizeCarPlate(input.value);
      if (input.value !== normalized) input.value = normalized;
      setPlateValidity(input, context.locale);
    });
    add("blur", (event: Event) => {
      if (event.target === input) {
        setFocus(false);
        setPlateValidity(input, context.locale);
      }
    });
    add("focus", (event: Event) => {
      if (event.target === input) {
        setFocus(true);
        input.setCustomValidity("");
        input.removeAttribute("aria-invalid");
      }
    });
  }

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;

    const language = target.closest<HTMLElement>(
      "[data-original-flow-language]"
    );
    if (language && main.contains(language)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const nextLocale = language.getAttribute("data-original-flow-language");
      if (nextLocale === "ar" || nextLocale === "en") {
        context.navigate(`/${nextLocale}/${cleanRoute(context.route)}`);
      }
      return;
    }

    const back = target.closest<HTMLElement>("[data-original-flow-back]");
    if (back && main.contains(back)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const previous = back.getAttribute("data-original-flow-back");
      if (previous) context.navigate(previous);
      return;
    }

    if (
      typeInput &&
      (target === typeInput ||
        target.closest('[data-test="plate-type-input-root"]'))
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notify(copy[context.locale].plateTypeUnavailable);
      return;
    }

    const lookup = target.closest<HTMLElement>(
      '[data-local-action="plate-number-lookup"]'
    );
    if (lookup && main.contains(lookup)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const valid = input ? setPlateValidity(input, context.locale) : false;
      notify(
        valid
          ? copy[context.locale].lookupDisabled
          : input?.value
            ? copy[context.locale].plateFormat
            : copy[context.locale].plateRequired
      );
    }
  };
  add("click", onClick as EventListener);

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !main.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const valid = input ? setPlateValidity(input, context.locale) : false;
    notify(
      valid
        ? copy[context.locale].lookupDisabled
        : input?.value
          ? copy[context.locale].plateFormat
          : copy[context.locale].plateRequired
    );
  };
  add("submit", onSubmit as EventListener);

  const cleanup = () => {
    listeners.reverse().forEach(remove => remove());
    if (input) {
      input.setCustomValidity("");
      input.removeAttribute("aria-invalid");
      setFocus(false);
    }
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
