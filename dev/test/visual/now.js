'use strict';
// The clock every picture and every paper is made at: 10:37:05 PM (India) on the last day the TEST data has an entry.
// The lifecycle test dates its last cash count "today", so a fixed date here would, after the next run of that test,
// leave an entry dated after the clock the pictures show.
module.exports = function picturesNow(A) {
  const last = A.store
    .map((r) => r.d)
    .filter((d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d))
    .sort()
    .pop();
  return new Date((last || '2026-12-14') + 'T22:37:05+05:30');
};
