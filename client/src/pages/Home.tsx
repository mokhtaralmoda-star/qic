import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { X, ArrowUpRight } from "lucide-react";
import enMarkup from "@/lib/reference/en.html?raw";
import arMarkup from "@/lib/reference/ar.html?raw";
import enMenu from "@/lib/reference/en-menu.html?raw";
import arMenu from "@/lib/reference/ar-menu.html?raw";
import actionData from "@/lib/reference/snapshot-actions.json";

type Locale = "ar" | "en";
type MenuLink = { label: string; href: string };
type MenuGroup = { label: string; links: MenuLink[] };
type Actions = {
  groups: MenuGroup[];
  claims: MenuLink[];
  support?: MenuLink[];
};
type Panel =
  | "menu"
  | "claims"
  | "support"
  | "health-support"
  | "callback"
  | null;

const copy = {
  ar: {
    menu: "القائمة",
    claims: "المطالبات",
    support: "استفسارات عامة",
    "health-support": "التأمين الصحي الإلزامي",
    callback: "معاودة الاتصال",
    close: "إغلاق",
    contact: "التواصل مع قطر للتأمين",
    email: "البريد الإلكتروني",
    phone: "اتصل بنا",
    callbackNote:
      "لإرسال طلب معاودة الاتصال، يرجى التواصل مباشرةً مع قطر للتأمين. هذه النسخة للواجهة ولا تجمع بياناتك الشخصية.",
    language: "English",
    previous: "السابق",
    next: "التالي",
  },
  en: {
    menu: "Menu",
    claims: "Claims",
    support: "General questions",
    "health-support": "Mandatory health insurance",
    callback: "Request a callback",
    close: "Close",
    contact: "Contact Qatar Insurance Company",
    email: "Email",
    phone: "Call us",
    callbackNote:
      "Please contact QIC directly to request a callback. This interface recreation does not collect or submit your personal information.",
    language: "العربية",
    previous: "Previous",
    next: "Next",
  },
};

export default function Home() {
  const [location, navigate] = useLocation();
  const locale: Locale = location.startsWith("/en") ? "en" : "ar";
  const text = copy[locale];
  const actions = (actionData as Record<Locale, Actions>)[locale];
  const [panel, setPanel] = useState<Panel>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const closedNav = useRef<string>("");
  const markup = locale === "ar" ? arMarkup : enMarkup;
  const official = (path: string) => `https://qic.online/${locale}${path}`;

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("rtl", locale === "ar");
    document.body.dir = locale === "ar" ? "rtl" : "ltr";
    closedNav.current =
      root.current?.querySelector("nav.navbar")?.outerHTML ?? "";
    document.title =
      locale === "ar"
        ? "شركة قطر للتأمين | الصفحة الرئيسية"
        : "Qatar Insurance Company | Homepage";
    setPanel(null);
  }, [locale]);

  useLayoutEffect(() => {
    const nav = root.current?.querySelector("nav.navbar");
    if (nav && closedNav.current) {
      nav.outerHTML =
        panel === "menu"
          ? locale === "ar"
            ? arMenu
            : enMenu
          : closedNav.current;
      root.current
        ?.querySelectorAll<HTMLElement>("[data-qic-action='language']")
        .forEach(button => {
          button.title = text.language;
          button.setAttribute("aria-label", text.language);
        });
    }
    document.body.classList.toggle("overflow-hidden", panel === "menu");
    return () => {
      document.body.classList.remove("overflow-hidden");
    };
  }, [panel, locale, text.language]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const carouselStates = new Map<
      HTMLElement,
      {
        active: number;
        count: number;
        activate: (index: number) => void;
        paused: boolean;
      }
    >();
    const cleanups: (() => void)[] = [];

    element
      .querySelectorAll<HTMLElement>("[data-qic-carousel]")
      .forEach(container => {
        const wrapper = container.querySelector<HTMLElement>(".swiper-wrapper");
        if (!wrapper) return;
        const slides = Array.from(wrapper.children).filter(
          node =>
            node instanceof HTMLElement &&
            node.classList.contains("swiper-slide")
        ) as HTMLElement[];
        if (!slides.length) return;
        const state = {
          active: 0,
          count: slides.length,
          paused: false,
          activate: (_index: number) => {},
        };
        state.activate = index => {
          const next = (index + slides.length) % slides.length;
          state.active = next;
          wrapper.style.transform = "none";
          slides.forEach((slide, i) => {
            slide.style.display = i === next ? "" : "none";
            slide.classList.toggle("swiper-slide-active", i === next);
            slide.classList.toggle(
              "swiper-slide-prev",
              i === (next - 1 + slides.length) % slides.length
            );
            slide.classList.toggle(
              "swiper-slide-next",
              i === (next + 1) % slides.length
            );
            slide.setAttribute("aria-hidden", i === next ? "false" : "true");
          });
          container
            .querySelectorAll<HTMLElement>(".swiper-pagination-bullet")
            .forEach((bullet, i) => {
              bullet.classList.toggle(
                "swiper-pagination-bullet-active",
                i === next
              );
              bullet.setAttribute(
                "aria-current",
                i === next ? "true" : "false"
              );
            });
        };
        const capturedIndex = Array.from(
          container.querySelectorAll(".swiper-pagination-bullet")
        ).findIndex(bullet =>
          bullet.classList.contains("swiper-pagination-bullet-active")
        );
        state.activate(Math.max(0, capturedIndex));
        carouselStates.set(container, state);
        const pause = () => {
          state.paused = true;
        };
        const resume = () => {
          state.paused = false;
        };
        container.addEventListener("mouseenter", pause);
        container.addEventListener("mouseleave", resume);
        container.addEventListener("focusin", pause);
        container.addEventListener("focusout", resume);
        let pointerStart: { x: number; y: number } | null = null;
        let swiped = false;
        const pointerDown = (event: PointerEvent) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          pointerStart = { x: event.clientX, y: event.clientY };
          swiped = false;
          pause();
        };
        const pointerUp = (event: PointerEvent) => {
          if (!pointerStart) return;
          const dx = event.clientX - pointerStart.x;
          const dy = event.clientY - pointerStart.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            swiped = true;
            const forward = locale === "ar" ? dx > 0 : dx < 0;
            state.activate(state.active + (forward ? 1 : -1));
          }
          pointerStart = null;
          resume();
        };
        const pointerCancel = () => {
          pointerStart = null;
          resume();
        };
        const suppressSwipeClick = (event: MouseEvent) => {
          if (swiped) {
            event.preventDefault();
            event.stopPropagation();
            swiped = false;
          }
        };
        container.addEventListener("pointerdown", pointerDown);
        container.addEventListener("pointerup", pointerUp);
        container.addEventListener("pointercancel", pointerCancel);
        container.addEventListener("click", suppressSwipeClick, true);
        cleanups.push(() => {
          container.removeEventListener("mouseenter", pause);
          container.removeEventListener("mouseleave", resume);
          container.removeEventListener("focusin", pause);
          container.removeEventListener("focusout", resume);
          container.removeEventListener("pointerdown", pointerDown);
          container.removeEventListener("pointerup", pointerUp);
          container.removeEventListener("pointercancel", pointerCancel);
          container.removeEventListener("click", suppressSwipeClick, true);
        });
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const interval = window.setInterval(
            () => {
              if (!state.paused && !document.hidden)
                state.activate(state.active + 1);
            },
            container.dataset.qicCarousel === "offers" ? 6500 : 7200
          );
          cleanups.push(() => window.clearInterval(interval));
        }
      });

    const openPanel = (name: Exclude<Panel, null>, trigger: HTMLElement) => {
      lastTrigger.current = trigger;
      setAnchorRect(trigger.getBoundingClientRect());
      setPanel(current => (current === name ? null : name));
    };
    const productSwiper = element.querySelector<HTMLElement>(
      ".offer-main__bottom .swiper"
    );
    const updateProductAlignment = () => {
      const wrapper =
        productSwiper?.querySelector<HTMLElement>(".swiper-wrapper");
      if (!productSwiper || !wrapper) return;
      const totalWidth = Array.from(wrapper.children).reduce((total, child) => {
        const el = child as HTMLElement;
        const style = getComputedStyle(el);
        return (
          total +
          el.getBoundingClientRect().width +
          parseFloat(style.marginLeft || "0") +
          parseFloat(style.marginRight || "0")
        );
      }, 0);
      wrapper.style.justifyContent =
        totalWidth <= productSwiper.clientWidth ? "center" : "flex-start";
    };
    updateProductAlignment();
    const resizeObserver = new ResizeObserver(updateProductAlignment);
    if (productSwiper) resizeObserver.observe(productSwiper);
    cleanups.push(() => resizeObserver.disconnect());
    const articleSwiper = element.querySelector<HTMLElement>(".rss .swiper");
    const updateArticleBullets = () => {
      if (!articleSwiper) return;
      const maxScroll = articleSwiper.scrollWidth - articleSwiper.clientWidth;
      const bullets = element.querySelectorAll(
        ".rss__swiper-pagination .swiper-pagination-bullet"
      );
      const index = Math.round(
        (Math.abs(articleSwiper.scrollLeft) / Math.max(1, maxScroll)) *
          (bullets.length - 1)
      );
      bullets.forEach((bullet, i) =>
        bullet.classList.toggle("swiper-pagination-bullet-active", i === index)
      );
    };
    articleSwiper?.addEventListener("scroll", updateArticleBullets);
    cleanups.push(() =>
      articleSwiper?.removeEventListener("scroll", updateArticleBullets)
    );
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      const trigger = target.closest<HTMLElement>(
        "[data-qic-action], [data-qic-slide]"
      );
      if (!trigger || !element.contains(trigger)) return;
      const slideAction = trigger.dataset.qicSlide;
      if (slideAction !== undefined) {
        const container = trigger.closest<HTMLElement>("[data-qic-carousel]");
        if (!container) {
          const rss = trigger.closest<HTMLElement>(".rss");
          const scroller = rss?.querySelector<HTMLElement>(".swiper");
          if (!scroller) return;
          event.preventDefault();
          const direction = locale === "ar" ? -1 : 1;
          const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;
          if (slideAction === "next" || slideAction === "prev")
            scroller.scrollBy({
              left:
                direction *
                (slideAction === "next" ? 1 : -1) *
                Math.min(scroller.clientWidth, 560),
              behavior: reducedMotion ? "instant" : "smooth",
            });
          else {
            const count = rss!.querySelectorAll(
              ".swiper-pagination-bullet"
            ).length;
            scroller.scrollTo({
              left:
                (direction *
                  (scroller.scrollWidth - scroller.clientWidth) *
                  Number(slideAction)) /
                Math.max(1, count - 1),
              behavior: reducedMotion ? "instant" : "smooth",
            });
          }
          return;
        }
        const state = carouselStates.get(container);
        if (!state) return;
        event.preventDefault();
        state.activate(
          slideAction === "next"
            ? state.active + 1
            : slideAction === "prev"
              ? state.active - 1
              : Number(slideAction)
        );
        return;
      }
      const action = trigger.dataset.qicAction;
      if (
        trigger instanceof HTMLAnchorElement &&
        trigger.hasAttribute("href") &&
        action !== "language"
      )
        return;
      event.preventDefault();
      if (action === "language") {
        navigate(locale === "ar" ? "/en" : "/ar");
        window.scrollTo({ top: 0, behavior: "instant" });
      } else if (action === "renew") {
        window.open(
          official("/insurance-renewal"),
          "_blank",
          "noopener,noreferrer"
        );
      } else if (action === "login") {
        window.open(
          official("/account/login"),
          "_blank",
          "noopener,noreferrer"
        );
      } else if (action === "reads") {
        window.open(official("/blog"), "_blank", "noopener,noreferrer");
      } else if (
        ["menu", "claims", "support", "health-support", "callback"].includes(
          action ?? ""
        )
      ) {
        openPanel(action as Exclude<Panel, null>, trigger);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        (event.key === "Enter" || event.key === " ") &&
        target.matches(
          "[role='button'][data-qic-action], [role='button'][data-qic-slide]"
        )
      ) {
        event.preventDefault();
        target.click();
      }
    };
    const languageButton = element.querySelector<HTMLElement>(
      "[data-qic-action='language']"
    );
    if (languageButton) {
      languageButton.setAttribute("aria-label", text.language);
      languageButton.title = text.language;
    }
    element.addEventListener("click", onClick);
    element.addEventListener("keydown", onKey);
    return () => {
      cleanups.forEach(cleanup => cleanup());
      element.removeEventListener("click", onClick);
      element.removeEventListener("keydown", onKey);
    };
  }, [locale, navigate, text.language]);

  useEffect(() => {
    const modal = dialog.current;
    if (panel === "callback") {
      if (modal && !modal.open) modal.showModal();
    } else if (modal?.open) modal.close();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    const outside = (event: MouseEvent) => {
      if (
        !(event.target as Element).closest(
          ".qic-local-popover, .qic-local-dialog, .navbar__menu, [data-qic-action]"
        )
      )
        setPanel(null);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("click", outside);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("click", outside);
    };
  }, [panel]);

  const closePanel = () => {
    setPanel(null);
    lastTrigger.current?.focus();
  };
  const popoverLinks: MenuLink[] =
    panel === "claims"
      ? actions.claims
      : panel === "health-support"
        ? [
            {
              label: locale === "ar" ? "البريد الإلكتروني" : "Email",
              href: "mailto:medicalinsurance@qic.com.qa",
            },
            {
              label: locale === "ar" ? "تأمين الزائرين" : "Visitors insurance",
              href: official("/visitors"),
            },
            { label: text.phone, href: "tel:8000742" },
          ]
        : [
            { label: "info@qic.com.qa", href: "mailto:info@qic.com.qa" },
            { label: text.contact, href: official("/contacts") },
            { label: text.phone, href: "tel:8000742" },
          ];

  return (
    <>
      <div
        ref={root}
        key={locale}
        className="qic-reference-page"
        dangerouslySetInnerHTML={{ __html: markup }}
      />
      {panel && !["menu", "callback"].includes(panel) && (
        <div
          className="qic-local-popover"
          role="menu"
          aria-label={text[panel]}
          style={{
            top: anchorRect
              ? Math.min(anchorRect.bottom + 8, window.innerHeight - 300)
              : 80,
            left: anchorRect
              ? Math.max(16, Math.min(anchorRect.left, window.innerWidth - 292))
              : 16,
          }}
        >
          {popoverLinks.map(link => (
            <a
              key={link.href}
              role="menuitem"
              href={link.href}
              target={link.href.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              onClick={closePanel}
            >
              {link.label}
              <ArrowUpRight size={18} />
            </a>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className="qic-local-dialog qic-local-callback"
        onCancel={closePanel}
        onClick={event => {
          if (event.target === event.currentTarget) closePanel();
        }}
      >
        <div className="qic-local-dialog-content">
          <div className="qic-local-dialog-heading">
            <img src="/qic-logo.svg" alt="QIC" />
            <button aria-label={text.close} onClick={closePanel}>
              <X size={24} />
            </button>
          </div>
          <section>
            <h2>{text.callback}</h2>
            <p>{text.callbackNote}</p>
            <a
              className="qic-local-primary"
              href={official("/contacts")}
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.contact}
              <ArrowUpRight size={18} />
            </a>
            <a className="qic-local-phone" href="tel:8000742" dir="ltr">
              8 000 742
            </a>
          </section>
        </div>
      </dialog>
    </>
  );
}
