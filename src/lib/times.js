// Times to show for a gig. A wedding marked "No chuppah" never shows a chuppah time,
// even if one was typed before the switch (kept, in case it's switched back).
export const liveTimes = (g) => (g.times || []).filter((t) => !(g.with_chuppah === false && /chuppah|חופה/i.test(t.label || '')))
