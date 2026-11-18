export type VisitorLocale = "ar" | "en";
export type VisitorCoverageCleanup = () => void;
const templates = import.meta.glob<string>(
  "./source-ui/visitors-native-*.html",
  { eager: true, query: "?raw", import: "default" }
);
const installedRoots = new WeakMap<HTMLElement, VisitorCoverageCleanup>();

/** Bind the two exact public coverage dialogs, with the native localized shells. */
export function installVisitorCoverageControls(
  root: HTMLElement,
  locale: VisitorLocale
): VisitorCoverageCleanup {
  installedRoots.get(root)?.();
  const main = root.matches('main[data-product-id="visitors"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="visitors"]');
  if (!main) return () => {};
  const triggers = Array.from(
    main.querySelectorAll<HTMLButtonElement>(".visitors-covers-card__button")
  ).slice(0, 2);
  let opened: HTMLElement | null = null;
  let trigger: HTMLElement | null = null;
  let previousOverflow = "";
  const close = () => {
    if (!opened) return;
    opened.remove();
    opened = null;
    document.body.style.overflow = previousOverflow;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  };
  const listeners = triggers.map((button, index) => {
    const kind = index === 0 ? "health" : "belongings";
    button.type = "button";
    button.dataset.localAction = "visitor-coverage";
    button.setAttribute("aria-haspopup", "dialog");
    const open = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      close();
      const markup =
        templates[`./source-ui/visitors-native-${kind}-${locale}.html`];
      if (!markup) return;
      const holder = document.createElement("div");
      holder.innerHTML = markup;
      holder
        .querySelectorAll("script,iframe,object,embed,form")
        .forEach(node => node.remove());
      const source = holder.firstElementChild as HTMLElement | null;
      if (!source) return;
      opened = source;
      trigger = button;
      source.dataset.localVisitorModal = "";
      source.dir = locale === "ar" ? "rtl" : "ltr";
      source.lang = locale;
      const dialog =
        source.querySelector<HTMLElement>(".ds-modal__root") ?? source;
      dialog.tabIndex = -1;
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      const title = source.querySelector<HTMLElement>(".modal-content__title");
      if (title) {
        title.id = `visitors-${locale}-${kind}-title`;
        dialog.setAttribute("aria-labelledby", title.id);
      }
      source.addEventListener(
        "click",
        e => {
          const target = e.target;
          if (
            target instanceof Element &&
            target.closest(
              ".ds-modal__backdrop,.ds-modal__close-btn,.ds-modal__footer-close"
            )
          ) {
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        },
        true
      );
      source.addEventListener("keydown", e => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          close();
          return;
        }
        if (e.key !== "Tab") return;
        const fields = Array.from(
          source.querySelectorAll<HTMLElement>(
            'a[href],button:not([disabled]),[tabindex="0"]'
          )
        ).filter(node => node.getClientRects().length);
        if (!fields.length) {
          e.preventDefault();
          return;
        }
        if (
          e.shiftKey &&
          (document.activeElement === fields[0] ||
            document.activeElement === dialog)
        ) {
          e.preventDefault();
          fields.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === fields.at(-1)) {
          e.preventDefault();
          fields[0].focus();
        }
      });
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      main.append(source);
      dialog.focus({ preventScroll: true });
    };
    button.addEventListener("click", open);
    return { button, open };
  });
  const cleanup = () => {
    close();
    listeners.forEach(({ button, open }) =>
      button.removeEventListener("click", open)
    );
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
