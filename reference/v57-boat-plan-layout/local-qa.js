window.v57BoatPlanQA = async function (locale, width, phase = "layout") {
  const checks = [],
    frames = [];
  const check = (name, pass, detail) =>
    checks.push({ name, pass: !!pass, ...(detail ? { detail } : {}) });
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const wait = async predicate => {
    for (let i = 0; i < 140; i++) {
      if (predicate()) return;
      await pause(55);
    }
    throw new Error("local ready timeout");
  };
  const frame = () => {
    const f = document.createElement("iframe");
    f.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:900px;border:0`;
    document.body.append(f);
    frames.push(f);
    return f;
  };
  const ready = async (f, step = "plan-select", lang = locale) => {
    await wait(
      () =>
        f.contentWindow.location.pathname ===
          `/${lang}/boat-yacht-insurance/${step}` &&
        f.contentDocument?.querySelector(
          `main[data-original-flow-locale="${lang}"][data-local-boat-detail-route="${step}"]`
        ) &&
        f.contentDocument
          .querySelector('link[data-original-flow-style="boat"]')
          ?.href.includes("c18d42aa21b9") &&
        f.contentDocument.querySelector('link[data-original-flow-style="boat"]')
          ?.sheet
    );
    await f.contentDocument.fonts.ready;
    await pause(60);
  };
  try {
    const f = frame();
    f.src = `/${locale}/boat-yacht-insurance/plan-select`;
    await ready(f);
    if (phase === "layout") {
      const d = f.contentDocument,
        w = f.contentWindow,
        m = d.querySelector("main");
      const box = m.querySelector(".boxForm"),
        container = m.querySelector(".containerMini"),
        grid = m.querySelector(".gridSelect");
      const cards = [...grid.children],
        mobile = width <= 550;
      const first = cards[0].getBoundingClientRect(),
        second = cards[1].getBoundingClientRect();
      const buttons = [...m.querySelectorAll("[data-local-boat-plan]")];
      check(
        "source704 container includes boxForm",
        box.parentElement === container &&
          w.getComputedStyle(container).maxWidth === "704px" &&
          box.getBoundingClientRect().width ===
            container.getBoundingClientRect().width &&
          (mobile || container.getBoundingClientRect().width === 704),
        {
          containerWidth: container.getBoundingClientRect().width,
          boxWidth: box.getBoundingClientRect().width,
        }
      );
      check(
        "source two columns24/8 gap and locale order",
        grid.children.length === 2 &&
          w.getComputedStyle(grid).gap === (mobile ? "8px" : "24px") &&
          Math.abs(first.width - second.width) < 1 &&
          (locale === "ar"
            ? first.left > second.left
            : first.left < second.left)
      );
      check(
        "source card color/radius/padding",
        cards.every(c => {
          const s = w.getComputedStyle(c);
          return (
            s.backgroundColor === "rgb(241, 244, 246)" &&
            s.borderRadius === "24px" &&
            s.padding === (mobile ? "0px 24px 9px" : "0px 32px 32px")
          );
        })
      );
      check(
        "source white box padding40/24",
        w.getComputedStyle(box).padding === (mobile ? "24px 8px" : "40px 32px")
      );
      check(
        "source titles and no price/progress/inputs",
        m.querySelector("h1").textContent.trim() ===
          (locale === "ar"
            ? "المسؤولية تجاه الغير"
            : "Compare Plans & Select") &&
          !m.querySelector(
            ".progress, .quote, form[data-local-boat-field-form]"
          ) &&
          cards[0].querySelector(".title").textContent ===
            (locale === "ar"
              ? "المسؤولية تجاه الغير"
              : "Third Parties Liabilities")
      );
      check(
        "four native top/bottom buttons56",
        buttons.length === 4 &&
          buttons.every(b => w.getComputedStyle(b).height === "56px")
      );
      check(
        "TPL source border/radius/224 or135",
        buttons
          .filter(b => b.dataset.localBoatPlan === "tpl")
          .every(b => {
            const s = w.getComputedStyle(b);
            return (
              s.display === "flex" &&
              s.border === "1px solid rgb(89, 39, 255)" &&
              s.borderRadius === "16px" &&
              (mobile
                ? b.getBoundingClientRect().width <= 135
                : b.getBoundingClientRect().width === 224)
            );
          })
      );
      check(
        "comprehensive source purple/236 or135",
        buttons
          .filter(b => b.dataset.localBoatPlan === "comprehensive")
          .every(
            b =>
              w.getComputedStyle(b).backgroundColor === "rgb(89, 39, 255)" &&
              (mobile
                ? b.getBoundingClientRect().width <= 135
                : b.getBoundingClientRect().width === 236)
          )
      );
      const rows = cards.map(c => [
        ...c.querySelectorAll(".comparePlans_content > div"),
      ]);
      check(
        "nine source rows/assets each, one plus eight grey TPL",
        rows.every(r => r.length === 9) &&
          rows[0].filter(r => r.querySelector("img").src.includes("-grey."))
            .length === 8 &&
          rows[1].every(r => !r.querySelector("img").src.includes("-grey.")) &&
          [...m.querySelectorAll(".comparePlans_content img")].every(
            i => i.complete && i.naturalWidth > 0
          )
      );
      check(
        "source benefit gap40/margins54-40",
        cards.every(c => {
          const s = w.getComputedStyle(
            c.querySelector(".comparePlans_content")
          );
          return (
            s.gap === "40px" &&
            s.marginTop === "54px" &&
            s.marginBottom === "40px"
          );
        })
      );
      check(
        "paired first icon starts aligned",
        Math.abs(
          rows[0][0].getBoundingClientRect().top -
            rows[1][0].getBoundingClientRect().top
        ) < 1
      );
      check(
        "no overflow/no provider resource",
        d.documentElement.scrollWidth <= width &&
          !w.performance
            .getEntriesByType("resource")
            .some(r => /qic\.online/.test(r.name))
      );
      w.scrollTo(0, 320);
      await pause(90);
      check(
        "source sticky header_line after300",
        [...m.querySelectorAll(".comparePlans_header")].every(
          h =>
            h.classList.contains("header_line") &&
            w.getComputedStyle(h).position === "sticky"
        )
      );
      w.scrollTo(0, 0);
      await pause(90);
      check("header_line removed at top", !m.querySelector(".header_line"));
    } else {
      const w = f.contentWindow,
        push = w.history.pushState;
      let pushes = 0;
      w.history.pushState = function (...args) {
        pushes++;
        return push.apply(this, args);
      };
      for (let index = 0; index < 2; index++) {
        if (index) {
          f.src = `/${locale}/boat-yacht-insurance/plan-select`;
          await ready(f);
        }
        const win = f.contentWindow,
          original = win.history.pushState;
        let count = 0;
        win.history.pushState = function (...args) {
          count++;
          return original.apply(this, args);
        };
        const comp = f.contentDocument.querySelectorAll(
          '[data-local-boat-plan="comprehensive"]'
        )[index];
        comp.click();
        await wait(() =>
          f.contentDocument.querySelector(".qic-original-flow-status")
        );
        check(
          "comprehensive boundary top/bottom" + index,
          win.location.pathname.endsWith("/plan-select") &&
            !!f.contentDocument.querySelector(".qic-original-flow-status") &&
            count === 0
        );
        const tpl = f.contentDocument.querySelectorAll(
          '[data-local-boat-plan="tpl"]'
        )[index];
        if (index)
          tpl.dispatchEvent(
            new win.KeyboardEvent("keydown", {
              key: " ",
              bubbles: true,
              cancelable: true,
            })
          );
        else tpl.click();
        await ready(f, "plan-tpl-commercialtype");
        check("TPL next once top/bottom" + index, count === 1);
      }
      f.src = `/${locale}/boat-yacht-insurance/plan-select`;
      await ready(f);
      const helpDoc = f.contentDocument,
        helpWin = f.contentWindow;
      helpDoc.querySelector("[data-local-details-help]").click();
      await wait(
        () => !helpDoc.querySelector("[data-local-details-modal]").hidden
      );
      check(
        "help independent and body locked",
        helpWin.location.pathname.endsWith("/plan-select") &&
          helpDoc.body.style.overflow === "hidden"
      );
      helpDoc.querySelector("[data-local-details-modal]").dispatchEvent(
        new helpWin.KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        })
      );
      await wait(
        () => helpDoc.querySelector("[data-local-details-modal]").hidden
      );
      check(
        "Escape cleans up help/body",
        helpDoc.body.style.overflow !== "hidden"
      );
      f.contentDocument
        .querySelector(".qic-original-flow-plans-language a")
        .click();
      await ready(f, "plan-select", locale === "ar" ? "en" : "ar");
      check(
        "language preserves corrected plan shape",
        !!f.contentDocument.querySelector(".containerMini > .boxForm")
      );
      f.src = `/${locale}/boat-yacht-insurance/plan-select`;
      await ready(f);
      f.contentDocument.querySelector("[data-local-details-back]")?.click();
      await ready(f, "user-email");
      check("native back to email", true);
      check(
        "no local input/provider effects",
        !f.contentWindow.performance
          .getEntriesByType("resource")
          .some(r => /qic\.online/.test(r.name))
      );
    }
  } catch (e) {
    check("QA execution", false, String(e));
  } finally {
    frames.forEach(f => f.remove());
  }
  return {
    locale,
    width,
    phase,
    total: checks.length,
    passed: checks.filter(c => c.pass).length,
    failed: checks.filter(c => !c.pass),
    checks,
  };
};
