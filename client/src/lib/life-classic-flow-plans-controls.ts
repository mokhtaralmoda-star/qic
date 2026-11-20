export interface LifeClassicFlowPlansContext {
  locale: "ar" | "en";
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export function isLifeClassicFlowPlansRoute(route: string): boolean {
  return (
    route
      .split(/[?#]/, 1)[0]
      .replace(/^\/+|\/+$/g, "")
      .replace(/^(ar|en)\//, "") === "life-classic/flow/plans"
  );
}

const installed = new WeakMap<HTMLElement, () => void>();

/** Local reference presentation only. No lead, identity, underwriting or purchase. */
export function installLifeClassicFlowPlansControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicFlowPlansRoute(context.route)) return () => {};
  const scope = root.matches('main[data-product-id="life-classic-flow-plans"]')
    ? root
    : root.querySelector<HTMLElement>(
        'main[data-product-id="life-classic-flow-plans"]'
      );
  if (!scope) return () => {};
  const restores: (() => void)[] = [];
  const seen = new WeakMap<Element, Set<string>>();
  const attribute = (
    element: HTMLElement,
    name: string,
    value: string | null
  ) => {
    let names = seen.get(element);
    if (!names) {
      names = new Set();
      seen.set(element, names);
    }
    if (!names.has(name)) {
      names.add(name);
      const old = element.getAttribute(name);
      restores.push(() =>
        old === null
          ? element.removeAttribute(name)
          : element.setAttribute(name, old)
      );
    }
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  };
  const slides = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-review-slide]")
  );
  const dots = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-review-index]")
  );
  let activeIndex = 0;
  const showReview = (index: number) => {
    if (!Number.isInteger(index) || index < 0 || index >= slides.length) return;
    activeIndex = index;
    slides.forEach((slide, position) => {
      attribute(slide, "hidden", position === index ? null : "");
      attribute(slide, "aria-hidden", String(position !== index));
    });
    dots.forEach((dot, position) => {
      attribute(dot, "aria-current", position === index ? "true" : "false");
      attribute(dot, "aria-pressed", String(position === index));
      attribute(dot, "data-active", String(position === index));
    });
  };
  if (slides.length) showReview(0);
  const dialog = scope.querySelector<HTMLElement>(
    "[data-local-coverage-dialog]"
  );
  let returnFocus: HTMLElement | null = null;
  const closeCoverage = () => {
    if (!dialog) return;
    attribute(dialog, "hidden", "");
    attribute(dialog, "aria-hidden", "true");
    returnFocus?.focus();
    returnFocus = null;
  };
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const click = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    const back = target.closest("[data-local-classic-back]");
    if (back) {
      stop(event);
      context.navigate(`/${context.locale}/life-classic`);
      return;
    }
    const choice = target.closest<HTMLElement>("[data-local-plan-choice]");
    if (choice) {
      const plan = choice.dataset.localPlanChoice;
      if (plan !== "plus" && plan !== "classic") return;
      stop(event);
      scope
        .querySelectorAll<HTMLElement>("[data-local-plan-choice]")
        .forEach(button =>
          attribute(
            button,
            "aria-pressed",
            String(button.dataset.localPlanChoice === plan)
          )
        );
      context.onNotice(
        context.locale === "ar"
          ? `تم اختيار ${plan === "plus" ? "بلس" : "كلاسيك"} في المعاينة فقط؛ السعر مرجعي وليس عرضاً حياً، ولم يبدأ طلب تأمين.`
          : `${plan === "plus" ? "Plus" : "Classic"} selected in preview only; this reference price is not a live quote and no insurance application was started.`
      );
      return;
    }
    const dot = target.closest<HTMLElement>("[data-local-review-index]");
    if (dot) {
      stop(event);
      showReview(Number(dot.dataset.localReviewIndex));
      return;
    }
    const open = target.closest<HTMLElement>("[data-local-coverage-open]");
    if (open) {
      stop(event);
      if (!dialog) {
        // No source lazy modal or working public wording PDF was recovered.
        // Show the public coverage list, without inventing a route or wording.
        scope
          .querySelector<HTMLElement>(".select-plan-card__covers")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
        context.onNotice(
          context.locale === "ar"
            ? "التغطيات المرجعية ظاهرة في بطاقتي بلس وكلاسيك. نافذة تفاصيل التغطية الأصلية ونص الوثيقة لم يُستعادا بعد؛ لا تتوفر وثيقة أو تغطية حية هنا."
            : "Reference coverages are shown in the Plus and Classic cards. The original coverage-details modal and policy wording have not yet been recovered; no live policy or coverage is available here."
        );
        return;
      }
      returnFocus = open;
      attribute(dialog, "hidden", null);
      attribute(dialog, "aria-hidden", "false");
      dialog.querySelector<HTMLElement>("[data-local-coverage-close]")?.focus();
      return;
    }
    if (target.closest("[data-local-coverage-close]") || target === dialog) {
      stop(event);
      closeCoverage();
    }
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && dialog && !dialog.hasAttribute("hidden")) {
      stop(event);
      closeCoverage();
      return;
    }
    if (dialog && !dialog.hasAttribute("hidden") && event.key === "Tab") {
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]')
      ).filter(
        element =>
          !element.hasAttribute("hidden") && !element.hasAttribute("disabled")
      );
      if (controls.length) {
        const current = controls.indexOf(
          root.ownerDocument.activeElement as HTMLElement
        );
        if (event.shiftKey && current <= 0) {
          event.preventDefault();
          controls[controls.length - 1].focus();
        } else if (
          !event.shiftKey &&
          (current === -1 || current === controls.length - 1)
        ) {
          event.preventDefault();
          controls[0].focus();
        }
      }
      return;
    }
    if (
      !(event.target instanceof Element) ||
      !event.target.closest("[data-local-review-index]")
    )
      return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    stop(event);
    const forward =
      event.key === (context.locale === "ar" ? "ArrowLeft" : "ArrowRight");
    showReview(
      (activeIndex + (forward ? 1 : -1) + slides.length) % slides.length
    );
    dots[activeIndex]?.focus();
  };
  root.addEventListener("click", click, true);
  root.addEventListener("keydown", keydown);
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("click", click, true);
    root.removeEventListener("keydown", keydown);
    for (let i = restores.length - 1; i >= 0; i--) restores[i]();
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
