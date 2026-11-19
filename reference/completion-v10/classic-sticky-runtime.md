# Classic sticky runtime — 2026-11-19 23:15 UTC

Public source: https://qic.online/ar/life-classic. Isolated read-only browser, direct hard load, hydration allowed for four seconds, viewport 1280×1100 CSS pixels, DPR 1. No fields typed, no values read, no controls submitted, no storage/session/network APIs inspected.

At scrollY=0, `.offer-life-classic__form` is visible/absolute at x80 y156 w370 h368. `.form-wrapper` x104 y180 w322 h320; DOB and PhoneQC each occur once.

At scrollY=1, the hero class no longer occurs; `.main__form-wrapper` appears inside `.main__form`, visible/block, position sticky, viewport top156, x64 w344 h368. `.form-wrapper` is now x88 y180 w296. Both DOB/phone are the SAME DOM nodes as at the top, confirmed by node references/WeakMap identity.

At scrollY=400 and 1000, the same wrapper remains at viewport top156 and both same field nodes remain visible under it. At 1000, plans section spans document y1176–2372. At return scrollY=0, the same form and fields move back to the hero; sticky wrapper class is removed.

The earlier claim that the form disappeared after scrolling was a selector error: `.offer-life-classic__form` disappears because that class is removed during Teleport, not because its form/fields are removed. The public JS inference in D3KWQXgO.js (width>1087, scrollY>=0.1, same node between heroTarget/stickyTarget) is now supported by live DOM evidence. Keep the source-shaped local node move; do not create a second form or invent a fixed full-page overlay.
