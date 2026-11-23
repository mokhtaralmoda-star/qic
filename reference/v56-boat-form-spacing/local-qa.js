window.v56BoatSpacingQA = async function (locale, width, phase = "spacing") {
  const checks = [],
    frames = [];
  const check = (name, pass, detail) =>
    checks.push({ name, pass: !!pass, ...(detail ? { detail } : {}) });
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const wait = async predicate => {
    for (let i = 0; i < 120; i++) {
      if (predicate()) return;
      await pause(65);
    }
    throw new Error("local ready timeout");
  };
  const frame = () => {
    const f = document.createElement("iframe");
    f.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:1100px;border:0`;
    document.body.append(f);
    frames.push(f);
    return f;
  };
  const ready = async (f, step) => {
    const selector =
      step === "boat-speed"
        ? '[data-product-id="boat-flow-speed"]'
        : `[data-local-boat-detail-route="${step}"]`;
    await wait(
      () =>
        f.contentWindow.location.pathname ===
          `/${locale}/boat-yacht-insurance/${step}` &&
        f.contentDocument?.querySelector(
          `main[data-original-flow-locale="${locale}"]${selector}`
        ) &&
        f.contentDocument
          .querySelector('link[data-original-flow-style="boat"]')
          ?.href.includes("e6cdd2e8658a") &&
        f.contentDocument.querySelector('link[data-original-flow-style="boat"]')
          ?.sheet
    );
    await f.contentDocument.fonts.ready;
    await pause(60);
  };
  const steps = [
    "boat-speed",
    "boat-name",
    "boat-registration",
    "boat-chassis",
    "boat-capacity",
    "boat-number-engines",
    "user-name",
    "user-id",
    "user-email",
  ];
  const fill = (f, key, value) => {
    const input =
      f.contentDocument.querySelector(`[data-local-boat-field="${key}"]`) ??
      f.contentDocument.querySelector("[data-local-speed-input]");
    input.focus();
    input.value = value;
    input.dispatchEvent(new f.contentWindow.Event("input", { bubbles: true }));
    return input;
  };
  try {
    const f = frame();
    if (phase === "spacing") {
      for (const step of steps) {
        f.src = `/${locale}/boat-yacht-insurance/${step}`;
        await ready(f, step);
        const d = f.contentDocument,
          w = f.contentWindow;
        const form =
          d.querySelector("main form[data-local-boat-field-form]") ??
          d.querySelector("main form.boxForm_step5");
        const button = [...form.children].find(e => e.matches("button.btn"));
        const group = button.previousElementSibling;
        const gap =
          button.getBoundingClientRect().top -
          group.getBoundingClientRect().bottom;
        const style = w.getComputedStyle(button);
        check(
          step + " 40px field/Proceed gap",
          gap === 40 && style.marginTop === "40px",
          { gap, marginTop: style.marginTop }
        );
        check(
          step + " unchanged button dimensions/color/radius",
          style.height === "80px" &&
            style.backgroundColor === "rgb(89, 39, 255)" &&
            style.borderRadius === "12px" &&
            button.getBoundingClientRect().width <= 416
        );
        check(
          step + " native 16px grid/enabled 80px inputs",
          w.getComputedStyle(group).gap === "16px" &&
            [...form.querySelectorAll("input.bigMainInp")].every(
              i => !i.disabled && w.getComputedStyle(i).height === "80px"
            )
        );
        check(
          step + " no overflow/provider resources",
          d.documentElement.scrollWidth <= width &&
            !w.performance
              .getEntriesByType("resource")
              .some(e => /qic\.online/.test(e.name))
        );
        if (step === "user-name") {
          const inputs = [...form.querySelectorAll(".placeholder-container")];
          const fieldGap =
            inputs[1].getBoundingClientRect().top -
            inputs[0].getBoundingClientRect().bottom;
          check("full-name actual inter-field gap16", fieldGap === 16, {
            fieldGap,
          });
        }
      }
      f.src = `/${locale}/boat-yacht-insurance/user-startdate`;
      await ready(f, "user-startdate");
      const d = f.contentDocument,
        button = d.querySelector("[data-local-boat-calendar-proceed]");
      const gap =
        button.getBoundingClientRect().top -
        d.querySelector(".vc-pane").getBoundingClientRect().bottom;
      check(
        "calendar keeps existing 40px, not80",
        gap === 40 &&
          f.contentWindow.getComputedStyle(button).marginTop === "0px",
        { gap }
      );
    } else {
      f.src = `/${locale}/boat-yacht-insurance/boat-speed`;
      await ready(f, "boat-speed");
      const w = f.contentWindow,
        originalPush = w.history.pushState;
      let pushes = 0;
      w.history.pushState = function (...args) {
        pushes++;
        return originalPush.apply(this, args);
      };
      const submit = () =>
        f.contentDocument
          .querySelector(
            "main form[data-local-boat-field-form],main form.boxForm_step5"
          )
          .requestSubmit();
      const clear = async input => {
        const d = f.contentDocument,
          group = input.closest(".placeholder-container");
        check(
          "native focus",
          d.activeElement === input &&
            !group.querySelector(".clearInput").hidden
        );
        group
          .querySelector(".clearInput")
          .dispatchEvent(
            new w.MouseEvent("mousedown", { bubbles: true, cancelable: true })
          );
        group.querySelector(".clearInput").click();
        check(
          "native clear retains input focus",
          input.value === "" && d.activeElement === input
        );
      };
      submit();
      check(
        "speed required blocks navigation",
        pushes === 0 &&
          !!f.contentDocument.querySelector(".placeholder-container.error")
      );
      let input = fill(f, "speed", "١٢٣٤");
      check("speed mask/normalization still123", input.value === "123");
      await clear(input);
      input = fill(f, "speed", "0");
      const beforeSpeed = pushes;
      input.dispatchEvent(
        new w.KeyboardEvent("keydown", {
          key: "Enter",
          bubbles: true,
          cancelable: true,
        })
      );
      await ready(f, "boat-name");
      check("speed Enter next once to name", pushes === beforeSpeed + 1);
      submit();
      check(
        "name required/error blocks",
        pushes === beforeSpeed + 1 &&
          !!f.contentDocument.querySelector(".placeholder-container.error")
      );
      input = fill(f, "name", "LOCAL TEST");
      check(
        "input resets name error",
        !f.contentDocument.querySelector(".placeholder-container.error")
      );
      await clear(input);
      input = fill(f, "name", "LOCAL TEST VESSEL");
      const beforeName = pushes;
      f.contentDocument.querySelector("main form > button.btn").click();
      await ready(f, "boat-registration");
      check("name click next once to registration", pushes === beforeName + 1);
      input = fill(f, "registration", "123");
      const beforeRegistration = pushes;
      submit();
      await ready(f, "boat-chassis");
      check(
        "registration next once to chassis",
        pushes === beforeRegistration + 1
      );
      check(
        "navigation preserves new gap40",
        f.contentDocument
          .querySelector("main form > .btn")
          .getBoundingClientRect().top -
          f.contentDocument
            .querySelector("main form > .groupInput")
            .getBoundingClientRect().bottom ===
          40
      );
      check(
        "local interaction no provider resources",
        !w.performance
          .getEntriesByType("resource")
          .some(e => /qic\.online/.test(e.name))
      );
    }
  } catch (error) {
    check("QA execution", false, String(error));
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
