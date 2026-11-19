(async () => {
  if (!location.hostname.endsWith("manus.computer") && location.hostname !== "localhost") throw new Error("Local preview only");
  document.querySelector("#classic-local-qa-frame")?.remove();
  const frame = document.createElement("iframe");
  frame.id = "classic-local-qa-frame";
  frame.style.cssText = "position:fixed;left:0;top:0;height:1000px;border:0;background:white;z-index:2147483646";
  frame.width = "1534";
  document.body.append(frame);
  const loaded = () => new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Preview load timeout")), 10000);
    frame.onload = () => { clearTimeout(timeout); resolve(); };
  });
  const ready = async () => {
    const doc = frame.contentDocument;
    await new Promise((resolve, reject) => {
      const isReady = () => !!doc.querySelector('input[data-local-phone-owner="life-classic"]');
      if (isReady()) return resolve();
      const timeout = setTimeout(() => { observer.disconnect(); reject(new Error("Classic mount timeout")); }, 10000);
      const observer = new MutationObserver(() => { if (isReady()) { clearTimeout(timeout); observer.disconnect(); resolve(); } });
      observer.observe(doc, { subtree: true, childList: true, attributes: true });
    });
    await doc.fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 400));
  };
  const rectangle = el => el ? Object.fromEntries(["x", "y", "width", "height", "right"].map(key => [key, el.getBoundingClientRect()[key]])) : null;
  const results = [];
  for (const locale of ["ar", "en"]) {
    const onload = loaded();
    frame.src = `/${locale}/life-classic`;
    await onload;
    await ready();
    const win = frame.contentWindow, doc = frame.contentDocument;
    for (const width of [1534, 1280, 640, 375]) {
      frame.style.width = `${width}px`;
      await new Promise(resolve => setTimeout(resolve, 400));
      const list = doc.querySelector('.feedback[data-v-cc15341a] .feedback__list');
      const cards = [...list.querySelectorAll(".feedback__item")].filter(el => win.getComputedStyle(el).display !== "none");
      const rects = cards.map(rectangle);
      let overlaps = 0;
      for (let a = 0; a < rects.length; a++) for (let b = a + 1; b < rects.length; b++) {
        const r = rects[a], s = rects[b];
        if (Math.min(r.right, s.right) - Math.max(r.x, s.x) > 0.5 && Math.min(r.y + r.height, s.y + s.height) - Math.max(r.y, s.y) > 0.5) overlaps++;
      }
      const date = doc.querySelector('[data-test="InputDateQC"]');
      const phone = doc.querySelector('[data-test="PhoneQC"] input');
      win.scrollTo(0, 400);
      await new Promise(resolve => setTimeout(resolve, 50));
      results.push({locale, viewport: win.innerWidth, cards: cards.length, order: cards.map(el => el.dataset.feedbackSourceOrder), overlaps,
        horizontalOverflow: doc.documentElement.scrollWidth - win.innerWidth,
        date: {direction: win.getComputedStyle(date.querySelector(".ds-base-input")).direction, icon: rectangle(date.querySelector("svg")), label: rectangle(date.querySelector(".ds-base-input__label")), numericDirection: win.getComputedStyle(date.querySelector("input")).direction},
        sticky: !!phone.closest(".main__form-wrapper"), samePhone: doc.querySelector('[data-test="PhoneQC"] input') === phone});
      win.scrollTo(0, 0);
    }
  }
  frame.style.width = "375px";
  frame.style.left = "400px";
  return results;
})()
