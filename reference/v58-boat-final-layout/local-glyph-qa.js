window.v58BoatGlyphQA = async function (locale, width) {
  const checks = [],
    check = (name, pass, detail) =>
      checks.push({
        name,
        pass: !!pass,
        ...(detail === undefined ? {} : { detail }),
      });
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const frame = document.createElement("iframe");
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:900px;border:0`;
  document.body.append(frame);
  let clone;
  try {
    frame.src = `/${locale}/boat-yacht-insurance/tpl-quote`;
    for (let i = 0; i < 180; i++) {
      if (
        frame.contentDocument?.querySelector(
          'main[data-local-boat-detail-route="tpl-quote"] [data-local-quote-active="true"]'
        ) &&
        frame.contentDocument.querySelector(
          'link[data-original-flow-style="boat"]'
        )?.sheet
      )
        break;
      await pause(50);
    }
    const d = frame.contentDocument,
      w = frame.contentWindow,
      q = d.querySelector('[data-local-quote-active="true"]');
    if (!q) throw new Error("local quote timeout");
    await d.fonts.ready;
    const { BOAT_TPL_QUOTE_GLYPHS: g, installBoatTplQuote } = await import(
      "/src/lib/product-controls/boat-tpl-quote.ts"
    );
    const fixture = await (
      await fetch(
        "/@fs/home/ubuntu/qichome/reference/v58-boat-final-layout/source-quote-glyphs.json"
      )
    ).json();
    const arrows = [...q.querySelectorAll(".accordion-header > .icon svg")];
    check("three native chevrons, not duplicate", arrows.length === 3);
    arrows.forEach((svg, index) => {
      check(
        "chevron " + index + " exact Source viewport/path/fill",
        svg.getAttribute("viewBox") === fixture.accordion.viewBox &&
          svg.getAttribute("width") === "20" &&
          svg.getAttribute("height") === "20" &&
          svg.firstElementChild.getAttribute("d") === fixture.accordion.d &&
          svg.firstElementChild.getAttribute("fill-rule") === "evenodd" &&
          svg.firstElementChild.getAttribute("clip-rule") === "evenodd" &&
          svg.firstElementChild.getAttribute("fill-opacity") === "0.8"
      );
      check(
        "chevron " + index + " actually drawable",
        svg.getBBox().width > 0 && svg.getBBox().height > 0
      );
    });
    const copy = q.querySelector("svg.quote__btn-copy");
    check(
      "copy exact Source16 viewport and path",
      copy.getAttribute("viewBox") === fixture.copy.viewBox &&
        copy.getAttribute("width") === "16" &&
        copy.children.length === 1 &&
        copy.firstElementChild.getAttribute("d") === fixture.copy.d &&
        copy.firstElementChild.getAttribute("fill") === fixture.copy.fill
    );
    check(
      "copy actually drawable",
      copy.getBBox().width > 0 && copy.getBBox().height > 0
    );
    const boat = q.querySelector('[data-local-section="information"] use');
    for (let i = 0; i < 100 && boat.getBBox().width === 0; i++) await pause(50);
    check(
      "boat reference backed by local exact Source asset",
      boat.getAttribute("href") === g.boatSpriteHref &&
        boat.closest("svg").getAttribute("viewBox") === "0 0 24 24"
    );
    check(
      "boat actually drawable",
      boat.getBBox().width > 0 && boat.getBBox().height > 0,
      { width: boat.getBBox().width, height: boat.getBBox().height }
    );
    let nav = 0;
    const oldPush = w.history.pushState;
    w.history.pushState = function (...args) {
      nav++;
      return oldPush.apply(this, args);
    };
    const header = arrows[0].closest(".accordion-header");
    arrows[0].firstElementChild.dispatchEvent(
      new w.MouseEvent("click", { bubbles: true, cancelable: true })
    );
    await pause(50);
    check(
      "click SVG path toggles owning accordion without navigation",
      header.getAttribute("aria-expanded") === "true" && nav === 0
    );
    check(
      "native chevron rotates after opening",
      w.getComputedStyle(header.querySelector(".icon")).transform !== "none"
    );
    header.dispatchEvent(
      new w.KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      })
    );
    await pause(50);
    check(
      "accordion Enter closes and cleanup retains one glyph",
      header.getAttribute("aria-expanded") === "false" &&
        header.querySelectorAll(".icon svg").length === 1
    );
    const originalClipboard = Object.getOwnPropertyDescriptor(
        w.navigator,
        "clipboard"
      ),
      copied = [];
    Object.defineProperty(w.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async value => {
          copied.push(value);
        },
      },
    });
    try {
      copy.firstElementChild.dispatchEvent(
        new w.MouseEvent("click", { bubbles: true, cancelable: true })
      );
      await pause(60);
      const action = copy.closest("[data-local-action]");
      action.dispatchEvent(
        new w.KeyboardEvent("keydown", {
          key: "Enter",
          bubbles: true,
          cancelable: true,
        })
      );
      await pause(60);
      action.dispatchEvent(
        new w.KeyboardEvent("keydown", {
          key: " ",
          bubbles: true,
          cancelable: true,
        })
      );
      await pause(60);
      check(
        "copy path/Enter/Space each copy only LOCAL reference to stub",
        copied.length === 3 &&
          copied.every(value => value === "LOCAL-TPL-QUOTE") &&
          nav === 0,
        copied
      );
    } finally {
      if (originalClipboard)
        Object.defineProperty(w.navigator, "clipboard", originalClipboard);
      else delete w.navigator.clipboard;
    }
    check(
      "quote price/total qualification and Source shell unchanged",
      q.querySelector("[data-local-price]").dataset.localPrice === "550" &&
        q.querySelector("[data-local-total-price]").dataset.localPrice ===
          "550" &&
        q
          .querySelector("[data-local-reference-note]")
          .textContent.includes("QIC") &&
        q
          .closest(".boxForm")
          .parentElement.classList.contains("containerMini") &&
        w.getComputedStyle(q.closest(".containerMini")).maxWidth === "544px"
    );
    clone = q.cloneNode(true);
    clone.removeAttribute("data-local-quote-active");
    clone
      .querySelectorAll(".accordion-header > .icon")
      .forEach(node => node.replaceChildren());
    clone.querySelector("svg.quote__btn-copy").replaceChildren();
    clone.querySelector("use").setAttribute("href", "#boat");
    d.body.append(clone);
    const initial = clone.innerHTML;
    for (let cycle = 0; cycle < 2; cycle++) {
      const dispose = installBoatTplQuote(clone, {
        locale,
        values: {},
        onNotice: () => {},
      });
      check(
        "install cycle" + cycle + " creates only expected source glyphs",
        clone.querySelectorAll(".accordion-header > .icon svg").length === 3 &&
          clone.querySelector("svg.quote__btn-copy").children.length === 1 &&
          clone.querySelector("use").getAttribute("href") === g.boatSpriteHref
      );
      dispose();
      dispose();
      check(
        "cleanup cycle" + cycle + " restores exact initial markup",
        clone.innerHTML === initial &&
          !clone.hasAttribute("data-local-quote-active")
      );
    }
    check(
      "no provider resource or body lock",
      !w.performance
        .getEntriesByType("resource")
        .some(entry => /qic\.online/.test(entry.name)) &&
        d.body.style.overflow !== "hidden"
    );
  } catch (error) {
    check("QA execution", false, String(error));
  } finally {
    clone?.remove();
    frame.remove();
  }
  return {
    locale,
    width,
    total: checks.length,
    passed: checks.filter(x => x.pass).length,
    failed: checks.filter(x => !x.pass),
    checks,
  };
};
