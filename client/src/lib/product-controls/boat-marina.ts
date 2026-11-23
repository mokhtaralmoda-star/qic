import type { BoatProductControlContext } from "./boat";
import { installAccidentsQuoteHelpPhone } from "./accidents-quote-help-phone";

export const BOAT_MARINA_ROUTE = "boat-yacht-insurance/boat-marina";

export function boatMarinaPath(locale: "ar" | "en"): string {
  return `/${locale}/${BOAT_MARINA_ROUTE}`;
}

/** Native boat-marina DOM, with transient UI only and no provider transport. */
export function installBoatMarinaControls(
  root: HTMLElement,
  context: BoatProductControlContext
): () => void {
  const selector = 'main[data-product-id="boat-flow-marina"]';
  const main = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!main) return () => {};

  const initialMarkup = main.innerHTML;
  const doc = main.ownerDocument;
  const viewport = doc.documentElement;
  const previousViewport = viewport.getAttribute("data-local-boat-marina");
  viewport.setAttribute("data-local-boat-marina", context.locale);
  const modal = main.querySelector<HTMLElement>("[data-local-marina-modal]");
  const backdrop = main.querySelector<HTMLElement>(
    "[data-local-marina-backdrop]"
  );
  const back = main.querySelector<HTMLElement>("[data-local-marina-back]");
  const phone = modal
    ? installAccidentsQuoteHelpPhone(modal, context.locale)
    : null;
  const choices = Array.from(
    main.querySelectorAll<HTMLInputElement>("input[data-local-marina-choice]")
  );
  choices.forEach(choice => (choice.disabled = false));
  let open = false;
  let disposed = false;
  let focusBefore: HTMLElement | null = null;
  let overflow = "";
  let overflowPriority = "";

  const closeHelp = (restoreFocus = true): void => {
    if (!open) return;
    open = false;
    if (modal) modal.hidden = true;
    if (backdrop) backdrop.hidden = true;
    phone?.reset();
    if (overflow)
      doc.body.style.setProperty("overflow", overflow, overflowPriority);
    else doc.body.style.removeProperty("overflow");
    if (restoreFocus && focusBefore?.isConnected)
      focusBefore.focus({ preventScroll: true });
    focusBefore = null;
  };
  const openHelp = (): void => {
    if (disposed || open || !modal || !backdrop) return;
    open = true;
    focusBefore =
      doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
    overflow = doc.body.style.getPropertyValue("overflow");
    overflowPriority = doc.body.style.getPropertyPriority("overflow");
    doc.body.style.setProperty("overflow", "hidden");
    phone?.reset();
    modal.hidden = false;
    backdrop.hidden = false;
    modal.querySelector<HTMLElement>("[data-local-marina-close]")?.focus();
  };
  const selectChoice = (choice: HTMLInputElement): void => {
    if (disposed) return;
    choices.forEach(peer => {
      peer.checked = peer === choice;
      peer.nextElementSibling?.setAttribute(
        "aria-pressed",
        String(peer === choice)
      );
    });
    context.onNotice(
      context.locale === "ar"
        ? "تم اختيار المارينا محلياً فقط. الخطوة التالية في الأصل هي مادة الهيكل؛ لم تُنقل هذه الخطوة بعد، ولم يُرسل طلب أو رقم هاتف."
        : "Marina selected locally only. The original next step is hull material; that screen has not been transferred yet. No request or phone number was sent."
    );
  };
  const stop = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
  };
  const onClick = (event: MouseEvent): void => {
    if (disposed || !(event.target instanceof Element)) return;
    const target = event.target;
    if (target.closest("[data-local-marina-back], [data-local-marina-home]")) {
      const anchor = target.closest("a");
      if (
        anchor &&
        (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)
      )
        return;
      stop(event);
      closeHelp(false);
      context.navigate(`/${context.locale}/boat-yacht-insurance`);
      return;
    }
    if (target.closest("[data-local-marina-help]")) {
      stop(event);
      openHelp();
      return;
    }
    if (
      target.closest("[data-local-marina-close], [data-local-marina-backdrop]")
    ) {
      stop(event);
      closeHelp();
      return;
    }
    if (target.closest("[data-local-marina-whatsapp]")) {
      stop(event);
      context.onNotice(
        context.locale === "ar"
          ? "هذه معاينة محلية؛ لم تُفتح محادثة أو يُرسل طلب إلى الشركة."
          : "This is a local preview; no chat or company request was opened."
      );
      return;
    }
    const chip = target.closest<HTMLElement>(".form_radio_btn");
    const choice = chip?.querySelector<HTMLInputElement>(
      "input[data-local-marina-choice]"
    );
    if (choice && choices.includes(choice)) {
      stop(event);
      selectChoice(choice);
    }
  };
  const onSubmit = (event: SubmitEvent): void => {
    if (
      !(event.target instanceof Element) ||
      !event.target.matches("[data-local-marina-help-form]")
    )
      return;
    stop(event);
    if (phone?.validate())
      context.onNotice(
        context.locale === "ar"
          ? "معاينة محلية فقط؛ لم يُرسل الرقم ولم يُطلب اتصال من الشركة."
          : "Local preview only; the phone was not sent and no company callback was requested."
      );
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (disposed || event.isComposing || !(event.target instanceof Element))
      return;
    if (event.key === "Escape" && open) {
      stop(event);
      closeHelp();
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target.closest<HTMLElement>(
      ".form_radio_btn label, [data-local-marina-back], [data-local-marina-close]"
    );
    if (!target) return;
    stop(event);
    target.click();
  };
  const trapFocus = (event: KeyboardEvent): void => {
    if (!open || !modal || event.key !== "Tab") return;
    const items = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), [tabindex="0"]'
      )
    ).filter(item => item.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0],
      last = items[items.length - 1];
    if (event.shiftKey && doc.activeElement === first) {
      stop(event);
      last.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      stop(event);
      first.focus();
    }
  };

  back?.setAttribute("role", "button");
  main.addEventListener("click", onClick, true);
  main.addEventListener("submit", onSubmit, true);
  main.addEventListener("keydown", onKeyDown, true);
  doc.addEventListener("keydown", trapFocus, true);
  return () => {
    if (disposed) return;
    disposed = true;
    closeHelp(false);
    main.removeEventListener("click", onClick, true);
    main.removeEventListener("submit", onSubmit, true);
    main.removeEventListener("keydown", onKeyDown, true);
    doc.removeEventListener("keydown", trapFocus, true);
    phone?.dispose();
    choices.forEach(choice => (choice.checked = false));
    main.innerHTML = initialMarkup;
    if (previousViewport === null)
      viewport.removeAttribute("data-local-boat-marina");
    else viewport.setAttribute("data-local-boat-marina", previousViewport);
    focusBefore = null;
  };
}
