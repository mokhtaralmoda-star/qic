(() => {
  // Read only rendered UI. No app stores, cookies, browser storage, network or form actions.
  const body = document.body.cloneNode(true);
  body.querySelectorAll('script,noscript,iframe,object,embed,input[type="hidden"],textarea[name="g-recaptcha-response"],.grecaptcha-badge,.toasts,#download-banner-container').forEach(node => node.remove());
  body.querySelectorAll('input,textarea').forEach(field => {
    field.removeAttribute('value');
    field.removeAttribute('checked');
    field.removeAttribute('aria-valuenow');
    if (field.tagName === 'TEXTAREA') field.textContent = '';
    field.setAttribute('data-private', 'true');
  });
  body.querySelectorAll('.details-car__content-title,.details-car__content-desc-row span,.car-info-tile__plate,.insured-summary,.customer-summary').forEach(node => node.textContent = '');
  // Calendar-only privacy: visible dates are calendar choices, never keep user's selection/end date.
  body.querySelectorAll('.description-wrapper__text').forEach(node => node.textContent = '');
  body.querySelectorAll('[aria-selected]').forEach(node => node.setAttribute('aria-selected', 'false'));
  body.querySelectorAll('.dp__active_date,.dp__overlay_cell_active,.dp__range_start,.dp__range_end').forEach(node => {
    node.classList.remove('dp__active_date','dp__overlay_cell_active','dp__range_start','dp__range_end');
  });
  const amountSelectors = '.plan-card__price-value,.compare-plans__plan-price-value,.core-plans__installments-price,.plan-card__coins,.plan-card__price-prefix,[data-test="plans-car-value"] span';
  const amountRoots = [...body.querySelectorAll(amountSelectors)];
  amountRoots.forEach(root => {
    root.setAttribute('data-local-runtime-value', 'omitted');
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.nodeValue = walk.currentNode.nodeValue.replace(/[0-9\u0660-\u0669\u06f0-\u06f9]+(?:[,.\s][0-9\u0660-\u0669\u06f0-\u06f9]+)*/g, '—');
  });
  const text = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  while (text.nextNode()) text.currentNode.nodeValue = text.currentNode.nodeValue.replace(/\b\d{7,}\b/g, '');
  const blockedAttribute = /^(?:on|data-(?!v-|test$|private$|local-runtime-value$))/i;
  body.querySelectorAll('*').forEach(node => {
    for (const attribute of [...node.attributes]) {
      if (blockedAttribute.test(attribute.name) || ['action','formaction','formmethod','method','enctype','nonce','integrity'].includes(attribute.name)) node.removeAttribute(attribute.name);
    }
    if (node.hasAttribute('href')) {
      try { const url = new URL(node.getAttribute('href'), location.href); node.setAttribute('href', url.origin + url.pathname + url.hash); }
      catch { node.removeAttribute('href'); }
    }
  });
  const sheets = [...document.querySelectorAll('link[rel="stylesheet"][href]')]
    .map(node => new URL(node.href, location.href))
    .filter(url => url.protocol === 'https:' && /(?:^|\.)static\.qic\.online$/.test(url.hostname))
    .map(url => `<link rel="stylesheet" href="${url.href}">`).join('');
  const lang = location.pathname.startsWith('/ar/') ? 'ar' : 'en';
  const html = `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">${sheets}</head>${body.outerHTML}</html>`;
  return { sourceUrl: location.origin + location.pathname, html, sanitized: true, inputValuesRemoved: true, quoteAmountsRemoved: true, noBrowserStateRead: true };
})()
