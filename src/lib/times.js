// Times to show for a gig. A wedding marked "No chuppah" never shows a chuppah time,
// even if one was typed before the switch (kept, in case it's switched back).
export const liveTimes = (g) => (g.times || []).filter((t) => !(g.with_chuppah === false && /chuppah|חופה/i.test(t.label || '')))

// In Hebrew (right to left) keep "4:45 PM" in that order. The marks are invisible.
export const ltr = (s) => (typeof document !== 'undefined' && document.documentElement.dataset.rtl ? `\u2066${s}\u2069` : s)
