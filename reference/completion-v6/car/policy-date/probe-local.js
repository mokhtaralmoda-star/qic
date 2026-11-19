(async () => {
  if (location.origin === 'https://qic.online') throw new Error('Local preview only');
  const results = [];
  for (const locale of ['ar', 'en']) {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'width:375px;height:850px;position:fixed;top:0;left:0;z-index:99999;border:0';
    iframe.src = `/${locale}/car-insurance/flow/policy-date`;
    document.body.append(iframe);
    const waitFor = async predicate => {
      for (let i = 0; i < 100; i++) {
        if (predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      throw new Error('Local page not ready');
    };
    try {
      await waitFor(() => iframe.contentDocument?.querySelector('[data-local-calendar-overlay="month"]'));
      const d = iframe.contentDocument;
      const w = iframe.contentWindow;
      const c = d.querySelector('.ds-base-calendar');
      const rect = e => e.getBoundingClientRect();
      const row = c.querySelector('.dp__calendar_row');
      const cells = [...row.children];
      const result = {locale, noOverflow: d.documentElement.scrollWidth <= 375, direction: w.getComputedStyle(row).direction, firstDayCorrectSide: locale === 'ar' ? rect(cells[0]).left > rect(cells[6]).left : rect(cells[0]).left < rect(cells[6]).left, fullWidth: Math.abs(rect(c).width - rect(d.querySelector('[data-local-action="runtime-submit"]')).width) < 1, descriptionAfter: rect(d.querySelector('.description-wrapper')).top >= rect(c).bottom};
      c.querySelector('[data-local-calendar-overlay="month"]').click();
      result.months = c.querySelectorAll('[data-local-overlay-month]').length;
      result.activeMonth = !!c.querySelector('.dp__overlay_cell_active');
      c.querySelector('[data-local-overlay-back]').click();
      c.querySelector('[data-local-calendar-overlay="year"]').click();
      result.years = c.querySelectorAll('[data-local-overlay-year]').length;
      c.querySelector('[data-local-overlay-back]').click();
      d.querySelector('[data-local-action="runtime-submit"]').click();
      await waitFor(() => iframe.contentWindow.location.pathname.endsWith('/quote') && iframe.contentDocument.querySelector('.quote'));
      result.localQuoteNotice = iframe.contentDocument.body.textContent.includes(locale === 'ar' ? 'لم يُرسل أي طلب' : 'no policy, quote, or service request was sent');
      results.push(result);
    } finally { iframe.remove(); }
  }
  return results;
})()
