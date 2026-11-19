(async () => {
  const host = document.createElement('div');
  host.id = 'visitor-source-defect-probe';
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:white;overflow:auto;display:flex;flex-wrap:wrap;gap:8px';
  document.body.append(host);
  const results = [];
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  for (const locale of ['ar', 'en']) {
    for (const width of [375, 1280]) {
      const frame = document.createElement('iframe');
      frame.style.cssText = `width:${width}px;height:810px;flex:none;border:1px solid #ddd`;
      frame.src = `/${locale}/visitors`;
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, {once:true}));
      host.append(frame);
      await loaded;
      const w = frame.contentWindow;
      const d = frame.contentDocument;
      for (let n = 0; n < 150 && !d.querySelector('.ds-country-select[aria-controls]'); n++) await sleep(50);
      const main = d.querySelector('main[data-product-id=visitors]');
      const b = d.querySelector('.offer-visitors-prefill__button');
      const phone = d.querySelector('.offer-visitors-prefill__phone input');
      const mask = d.querySelector('.ds-base-input__input-placeholder');
      const trigger = d.querySelector('.ds-country-select');
      let unexpectedFetches = 0;
      const oldFetch = w.fetch;
      w.fetch = (...args) => { unexpectedFetches++; return oldFetch.apply(w, args); };
      trigger.click();
      await sleep(80);
      const menu = d.querySelector('.ds-country-select__dropdown');
      const mr = menu?.getBoundingClientRect();
      const ar = d.querySelector('.ds-base-input__wrapper')?.getBoundingClientRect();
      const rowCount = menu?.querySelectorAll('.ds-base-dropdown__option').length;
      const menuStyle = menu && w.getComputedStyle(menu);
      menu?.querySelector('[data-local-country-iso=ae]')?.click();
      phone.value = '+97112';
      phone.dispatchEvent(new w.Event('input', {bubbles:true}));
      const countrySelected = trigger.dataset.localCountryIso;
      const prefixKept = phone.value.startsWith('+971');
      const sourceFocusActive = d.querySelector('.offer-visitors-prefill__form').classList.contains('offer-visitors-prefill__form--focused');
      phone.value = '';
      phone.dispatchEvent(new w.Event('input', {bubbles:true}));
      phone.blur();
      trigger.click();
      d.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
      results.push({
        locale, width, noOverflow:d.documentElement.scrollWidth <= width,
        dir:main?.getAttribute('dir'),
        button:{background:w.getComputedStyle(b).backgroundColor, height:b.getBoundingClientRect().height, arrow:!!b.querySelector('svg'), disabled:b.disabled},
        maskVisible:mask && w.getComputedStyle(mask).display !== 'none',
        genericPhoneOverride:!!d.querySelector('[data-client-phone]'),
        countryRows:rowCount, menu:{width:mr?.width,height:mr?.height,background:menuStyle?.backgroundColor,left:mr?.left,anchorLeft:ar?.left,inside:mr && mr.left >= 0 && mr.right <= width},
        countrySelected,prefixKept,sourceFocusActive,
        escapeClosed:!d.querySelector('.ds-country-select__dropdown'),
        unexpectedFetches
      });
      w.fetch = oldFetch;
    }
  }
  host.remove();
  return results;
})()
