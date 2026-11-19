(async () => {
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const waitFor = async fn => { for (let i = 0; i < 120; i++) { const value = fn(); if (value) return value; await delay(50); } throw new Error("Local Classic probe timed out"); };
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:white;overflow:auto";
  document.body.append(box);
  const results = [];
  try {
    for (const locale of ["ar", "en"]) for (const width of [375, 1280]) {
      const frame = document.createElement("iframe");
      frame.style.cssText = `width:${width}px;height:860px;border:0`;
      frame.src = `${location.origin}/${locale}/life-classic`;
      box.replaceChildren(frame);
      const doc = await waitFor(() => { const doc = frame.contentDocument; return doc?.querySelector('input[data-local-phone-owner="life-classic"]') ? doc : null; });
      const win = frame.contentWindow;
      const dob = doc.querySelector('[data-test="InputDateQC"] input');
      const phone = doc.querySelector('[data-test="PhoneQC"] input');
      const quote = doc.querySelector('[data-original-flow-gate]');
      const initial = { dobEnabled: !dob.disabled, phoneEnabled: !phone.disabled, errors: doc.querySelectorAll('.ds-errors-list__item').length, mask: [...doc.querySelectorAll('[data-test="PhoneQC"] .ds-base-input__input-placeholder-letter')].filter(x => !x.classList.contains('ds-base-input__input-placeholder-letter--hidden')).map(x => x.textContent).join('') };
      dob.click();
      const menu = await waitFor(() => doc.querySelector('.dp__menu[role="dialog"]'));
      const rect = menu.getBoundingClientRect();
      const calendar = { month: menu.querySelector('[data-dp-element="overlay-month"]')?.textContent.trim(), year: menu.querySelector('[data-dp-element="overlay-year"]')?.textContent.trim(), rows: menu.querySelectorAll('.dp__calendar_row').length, direction: win.getComputedStyle(menu).direction, noOverflow: rect.left >= -1 && rect.right <= width + 1, focusMenu: doc.activeElement === menu };
      menu.querySelector('[data-dp-element="overlay-month"]').click();
      await delay(30);
      const months = [...menu.querySelectorAll('[aria-label="Month picker overlay"] .dp__overlay_col')];
      const monthCount = months.length;
      menu.querySelector('[aria-label="Toggle overlay"]').click();
      menu.querySelector('[data-dp-element="overlay-year"]').click();
      await delay(30);
      const years = [...menu.querySelectorAll('[aria-label="Year picker overlay"] .dp__overlay_col')];
      const yearRange = { count: years.length, first: years[0]?.textContent.trim(), last: years.at(-1)?.textContent.trim() };
      years.find(y => y.textContent.trim() === "1992").click();
      menu.querySelector('[data-dp-element="overlay-month"]').click();
      [...menu.querySelectorAll('[aria-label="Month picker overlay"] .dp__overlay_col')][1].click();
      menu.querySelector('[id="dp-1992-02-29"]').click();
      await delay(30);
      const selected = { closed: !doc.querySelector('.dp__menu[role="dialog"]'), dateFormat: /^\d{2}\/\d{2}\/\d{4}$/.test(dob.value) };
      quote.click();
      const emptyPhoneErrors = doc.querySelectorAll('.ds-errors-list__item').length;
      phone.value = "55555555";
      phone.dispatchEvent(new win.Event("input", { bubbles: true }));
      const corrected = { errors: doc.querySelectorAll('.ds-errors-list__item').length, phoneFormat: /^\+974 \d{4} \d{4}$/.test(phone.value) };
      quote.click();
      await delay(60);
      const notice = [...doc.querySelectorAll('p,[role="status"],[role="alert"]')].some(x => x.textContent.includes("لم يتم إرسال عرض سعر") || x.textContent.includes("no quote, OTP"));
      const sameRoute = win.location.pathname === `/${locale}/life-classic`;
      const oldDob = dob, oldPhone = phone;
      const language = doc.querySelector('[data-original-flow-language]');
      if (language) {
        language.click();
        await waitFor(() => win.location.pathname.startsWith(locale === "ar" ? "/en/" : "/ar/"));
        await waitFor(() => !oldDob.isConnected);
      }
      const clearedOnLocale = language ? oldDob.value === "" && oldPhone.value === "" : null;
      results.push({ locale, width, initial, calendar, monthCount, yearRange, selected, emptyPhoneErrors, corrected, notice, sameRoute, clearedOnLocale });
      box.replaceChildren();
    }
    return results;
  } finally { box.remove(); }
})()
