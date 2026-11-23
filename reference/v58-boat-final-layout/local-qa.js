window.v58BoatFinalQA = async function (locale, width, phase = "layout") {
  const frames = [],
    checks = [],
    metrics = [];
  const check = (name, pass, detail) =>
    checks.push({
      name,
      pass: !!pass,
      ...(detail === undefined ? {} : { detail }),
    });
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const wait = async predicate => {
    for (let i = 0; i < 180; i++) {
      if (predicate()) return;
      await pause(50);
    }
    throw new Error("local page timeout");
  };
  const make = () => {
    const frame = document.createElement("iframe");
    frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:900px;border:0`;
    document.body.append(frame);
    frames.push(frame);
    return frame;
  };
  const ready = async (frame, route, lang = locale) => {
    await wait(
      () =>
        frame.contentWindow.location.pathname ===
          `/${lang}/boat-yacht-insurance/${route}` &&
        frame.contentDocument?.querySelector(
          `main[data-original-flow-locale="${lang}"][data-local-boat-detail-route="${route}"]`
        ) &&
        frame.contentDocument.querySelector(
          'link[data-original-flow-style="boat"]'
        )?.sheet
    );
    await frame.contentDocument.fonts.ready;
    await pause(60);
  };
  const load = async (frame, route, lang = locale) => {
    frame.src = `/${lang}/boat-yacht-insurance/${route}`;
    await ready(frame, route, lang);
  };
  const key = (frame, node, value) =>
    node.dispatchEvent(
      new frame.contentWindow.KeyboardEvent("keydown", {
        key: value,
        bubbles: true,
        cancelable: true,
      })
    );
  try {
    const f = make();
    if (phase === "layout") {
      for (const route of ["plan-tpl-commercialtype", "tpl-quote"]) {
        await load(f, route);
        const d = f.contentDocument,
          w = f.contentWindow,
          main = d.querySelector('main[data-product-id="boat-flow-details"]');
        const b = main.querySelector(".boxForm"),
          c = main.querySelector(".containerMini"),
          h = b.querySelector("h1");
        const css = w.getComputedStyle(b),
          title = w.getComputedStyle(h),
          mobile = width <= 550,
          medium = width <= 1220;
        const cb = c.getBoundingClientRect(),
          bb = b.getBoundingClientRect();
        metrics.push({
          route,
          container: cb.width,
          box: bb.width,
          padding: css.padding,
          heading: title.fontSize + "/" + title.lineHeight,
          marginTop: css.marginTop,
        });
        check(
          route + ": native544 container and direct form child",
          b.parentElement === c &&
            w.getComputedStyle(c).maxWidth === "544px" &&
            bb.width === cb.width &&
            cb.width <= 544 &&
            (mobile || cb.width === 544)
        );
        check(
          route + ": native centered container",
          Math.abs(
            cb.left + cb.width / 2 - d.documentElement.clientWidth / 2
          ) <= 1
        );
        check(
          route + ": exact Source responsive padding",
          css.padding ===
            (mobile ? "32px 16px" : medium ? "32px 40px" : "40px"),
          css.padding
        );
        check(
          route + ": exact Source heading type",
          title.fontSize === (medium ? "32px" : "40px") &&
            title.lineHeight === (medium ? "40px" : "48px") &&
            title.fontWeight === "500"
        );
        check(
          route + ": native white/radius24 and help in main",
          css.backgroundColor === "rgb(255, 255, 255)" &&
            css.borderRadius === "24px" &&
            main.contains(main.querySelector("[data-local-details-modal]")) &&
            main.contains(main.querySelector("[data-local-details-backdrop]"))
        );
        check(
          route + ": Source header/form sibling spacing",
          b.previousElementSibling?.classList.contains("headerBlock_rr") &&
            css.marginTop === (mobile ? "48px" : "72px"),
          css.marginTop
        );
        check(
          route + ": no progress or provider effects",
          !main.querySelector(".progress") &&
            !w.performance
              .getEntriesByType("resource")
              .some(entry => /qic\.online/.test(entry.name))
        );
        check(
          route + ": no horizontal overflow",
          d.documentElement.scrollWidth <= width &&
            bb.right <= d.documentElement.clientWidth + 1
        );
        if (route === "plan-tpl-commercialtype") {
          const grid = b.querySelector(".col-2-bg"),
            chips = [...grid.children],
            first = chips[0].getBoundingClientRect(),
            second = chips[1].getBoundingClientRect();
          check(
            route + ": native two labels and heading",
            h.textContent.trim() ===
              (locale === "ar" ? "إختر نوع المركب" : "Select Vessel Type") &&
              JSON.stringify(chips.map(x => x.textContent.trim())) ===
                JSON.stringify(
                  locale === "ar"
                    ? ["استخدام شخصي", "تجاري"]
                    : ["Personal Usage", "Commercial Usage"]
                )
          );
          check(
            route + ": Source16 gap and responsive columns",
            w.getComputedStyle(grid).gap === "16px" &&
              (mobile
                ? first.top < second.top &&
                  Math.abs(first.left - second.left) < 1
                : first.top === second.top &&
                  (locale === "ar"
                    ? first.left > second.left
                    : first.left < second.left))
          );
          check(
            route + ": native chip64/56 border/radius/type",
            chips.every(x => {
              const s = w.getComputedStyle(x);
              return (
                s.height === (mobile ? "56px" : "64px") &&
                s.border === "1px solid rgba(82, 108, 130, 0.2)" &&
                s.borderRadius === "12px" &&
                s.fontSize === "16px" &&
                s.lineHeight === "24px"
              );
            })
          );
          check(
            route + ": no invented options or Proceed",
            chips.length === 2 && !b.querySelector("input,button,img")
          );
        } else {
          const q = b.querySelector("[data-local-boat-quote]");
          check(
            route + ": quote title and native32/24 section gap",
            h.textContent.trim() ===
              (locale === "ar" ? "عرض السعر" : "Your Quote") &&
              w.getComputedStyle(q).gap === (mobile ? "24px" : "32px")
          );
          check(
            route + ": preserved five-section order",
            JSON.stringify([...q.children].map(x => x.dataset.localSection)) ===
              JSON.stringify([
                "information",
                "inclusive",
                "boat-info",
                "policy-owner",
                "checkout",
              ])
          );
          check(
            route + ": native cards and source accent",
            [...q.children].every(
              x =>
                w.getComputedStyle(x).border ===
                  "1px solid rgba(82, 108, 130, 0.2)" &&
                w.getComputedStyle(x).borderRadius === "16px"
            ) &&
              w.getComputedStyle(
                q.querySelector(".quote__info_boat"),
                "::after"
              ).backgroundColor === "rgb(119, 240, 233)"
          );
          check(
            route + ": three collapsed accordions",
            [...q.querySelectorAll(".accordion-header")].length === 3 &&
              [...q.querySelectorAll(".accordion-header")].every(
                x => x.getAttribute("aria-expanded") === "false"
              )
          );
          check(
            route + ": 550 price/total and local qualification",
            q.querySelector("[data-local-price]").dataset.localPrice ===
              "550" &&
              q.querySelector("[data-local-total-price]").dataset.localPrice ===
                "550" &&
              q.querySelector("[data-local-quote-reference]").textContent ===
                "LOCAL-TPL-QUOTE" &&
              q.querySelector("[data-local-price-note]").textContent.length >
                20 &&
              q
                .querySelector("[data-local-reference-note]")
                .textContent.includes("QIC")
          );
          check(
            route + ": no invented identity/payment fields",
            !q.querySelector("input") &&
              q.querySelector("[data-local-period]").textContent ===
                "No date" &&
              q.querySelector("[data-local-owner-list]").children.length === 0
          );
        }
      }
    } else {
      await load(f, "plan-tpl-commercialtype");
      let d = f.contentDocument,
        w = f.contentWindow,
        pushes = 0,
        previous = w.history.pushState;
      w.history.pushState = function (...args) {
        pushes++;
        return previous.apply(this, args);
      };
      d.querySelector('[data-local-boat-choice="0"]').click();
      await ready(f, "tpl-quote");
      check("personal click next exactly once in sent order", pushes === 1);
      const oldQuote = d.querySelector("[data-local-boat-quote]");
      for (const header of oldQuote.querySelectorAll(".accordion-header")) {
        header.click();
        await pause(30);
        const content =
          header.parentElement.querySelector(".accordion-content");
        check(
          "quote accordion click opens " + header.textContent.trim(),
          header.getAttribute("aria-expanded") === "true" &&
            !content.hidden &&
            w.getComputedStyle(content).display !== "none"
        );
        key(f, header, " ");
        await pause(30);
        check(
          "quote accordion Space closes " + header.textContent.trim(),
          header.getAttribute("aria-expanded") === "false" && content.hidden
        );
      }
      const noNavigation = pushes;
      for (const action of [
        "local-buy-now",
        "local-apple-pay",
        "local-payment-terms",
      ]) {
        oldQuote.querySelector(`[data-local-action="${action}"]`).click();
        await pause(60);
        check(
          action + " honest local boundary",
          pushes === noNavigation &&
            w.location.pathname.endsWith("/tpl-quote") &&
            !!d.querySelector(".qic-original-flow-status")
        );
      }
      const help = d.querySelector("[data-local-details-help]");
      help.click();
      await pause(60);
      const modal = d.querySelector("[data-local-details-modal]");
      check(
        "quote help independent body lock",
        !modal.hidden && d.body.style.overflow === "hidden"
      );
      key(f, modal, "Escape");
      await pause(60);
      check(
        "quote help Escape cleanup",
        modal.hidden && d.body.style.overflow !== "hidden"
      );
      d.querySelector("[data-local-details-back]").click();
      await ready(f, "plan-tpl-commercialtype");
      check(
        "quote native back to usage and cleanup",
        pushes === 2 && !oldQuote.hasAttribute("data-local-quote-active")
      );
      const commercial = d.querySelector('[data-local-boat-choice="1"]');
      key(f, commercial, "Enter");
      await ready(f, "tpl-quote");
      check(
        "commercial Enter next exactly once in preserved sent order",
        pushes === 3
      );
      d.querySelector("[data-local-details-help]").click();
      await pause(60);
      d.querySelector(".qic-original-flow-plans-language a").click();
      await ready(f, "tpl-quote", locale === "ar" ? "en" : "ar");
      check(
        "quote locale keeps shape and cleans help/body",
        f.contentDocument.querySelector(".containerMini > .boxForm") &&
          f.contentDocument.body.style.overflow !== "hidden"
      );
      await load(f, "plan-tpl-commercialtype");
      d = f.contentDocument;
      w = f.contentWindow;
      d.querySelector("[data-local-details-help]").click();
      await pause(50);
      key(f, d.querySelector("[data-local-details-modal]"), "Escape");
      await pause(50);
      check(
        "usage help opens and cleans",
        d.querySelector("[data-local-details-modal]").hidden &&
          d.body.style.overflow !== "hidden"
      );
      d.querySelector(".qic-original-flow-plans-language a").click();
      await ready(f, "plan-tpl-commercialtype", locale === "ar" ? "en" : "ar");
      check(
        "usage locale preserves corrected shape",
        !!f.contentDocument.querySelector(".containerMini > .boxForm")
      );
      await load(f, "plan-tpl-commercialtype");
      key(
        f,
        f.contentDocument.querySelector('[data-local-boat-choice="0"]'),
        " "
      );
      await ready(f, "tpl-quote");
      check("personal Space works", true);
      await load(f, "plan-tpl-commercialtype");
      f.contentDocument.querySelector("[data-local-details-back]").click();
      await ready(f, "plan-select");
      check(
        "usage native back keeps accepted plan704",
        f.contentDocument.querySelector(".containerMini > .boxForm") &&
          f.contentWindow.getComputedStyle(
            f.contentDocument.querySelector(".containerMini")
          ).maxWidth === "704px"
      );
      check(
        "no provider resources or leftover body lock",
        !f.contentWindow.performance
          .getEntriesByType("resource")
          .some(x => /qic\.online/.test(x.name)) &&
          f.contentDocument.body.style.overflow !== "hidden"
      );
    }
  } catch (error) {
    check("QA execution", false, String(error));
  } finally {
    frames.forEach(frame => frame.remove());
  }
  return {
    locale,
    width,
    phase,
    total: checks.length,
    passed: checks.filter(x => x.pass).length,
    failed: checks.filter(x => !x.pass),
    metrics,
    checks,
  };
};
