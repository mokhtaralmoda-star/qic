(async () => {
  if (!location.hostname.includes("manus.computer") && location.hostname !== "localhost") throw new Error("Local UI probe only");
  const results = [];
  for (const locale of ["ar", "en"]) for (const width of [1280, 375]) {
    const frame = document.createElement("iframe");
    frame.style.cssText = `position:fixed;inset:0 auto auto 0;width:${width}px;height:812px;border:0;z-index:100000;background:white`;
    frame.src = `/${locale}/life-classic/flow/plans`;
    document.body.append(frame);
    await new Promise((resolve, reject) => { frame.onload = resolve; frame.onerror = reject; });
    const doc = frame.contentDocument, win = frame.contentWindow;
    await new Promise((resolve, reject) => {
      if (doc.querySelector("[data-local-coverage-dialog]")) return resolve();
      const observer = new MutationObserver(() => { if (doc.querySelector("[data-local-coverage-dialog]")) { clearTimeout(timer); observer.disconnect(); resolve(); } });
      const timer = setTimeout(() => { observer.disconnect(); reject(new Error("Local flow render timeout")); }, 10000);
      observer.observe(doc.documentElement, { childList: true, subtree: true });
    });
    await doc.fonts.ready;
    const query = selector => doc.querySelector(selector);
    const box = element => { const r = element.getBoundingClientRect(), c = win.getComputedStyle(element); return { x:r.x, y:r.y, width:r.width, height:r.height, padding:c.padding, size:c.fontSize, lineHeight:c.lineHeight }; };
    const pageOverflow = doc.documentElement.scrollWidth - width;
    const dots = doc.querySelectorAll("[data-local-review-index]");
    dots[1].click();
    const secondSelected = dots[1].getAttribute("data-active") === "true";
    const open = query("[data-local-coverage-open]");
    open.click();
    const dialog = query("[data-local-coverage-dialog]");
    const close = query("[data-local-coverage-close]");
    const visibleTable = query(`[data-local-coverage-view="${width < 768 ? "mobile" : "desktop"}"]`);
    const row = { locale, width, pageOverflow, secondSelected, pageInputs:doc.querySelectorAll("input,textarea").length, referencePrices:[...doc.querySelectorAll("[data-reference-price]")].map(e=>e.dataset.referencePrice), panel:box(query(".qic-life-classic-coverage__root")), table:box(visibleTable), title:box(query(".plans__header")), close:box(query(".plans__close-button button")), focusClose:doc.activeElement===close, locked:doc.body.style.overflow === "hidden" };
    close.dispatchEvent(new win.KeyboardEvent("keydown", { key:"Escape", bubbles:true }));
    row.escapeClosed = dialog.hidden && doc.body.style.overflow !== "hidden" && doc.activeElement === open;
    results.push(row);
    frame.remove();
  }
  return results;
})();
