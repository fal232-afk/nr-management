// Song-list templates (spec: "Song list structure"). Order is fixed; every slot is optional.
// kind: 'song' = one pick · 'set' = several songs · 'tune' = pick a niggun for fixed words

export const CHUPPAH = [
  ['opening', 'Opening', 'song', 'As the guests settle and the chuppah begins'],
  ['chosson_walk', 'Chosson walk-down', 'song', 'The chosson walks down to the chuppah'],
  ['baruch_haba_1', 'Baruch Haba', 'tune', 'Short welcome as the chosson arrives'],
  ['mi_adir', 'Mi Adir', 'tune', 'Sung as the chosson reaches the chuppah'],
  ['between', 'In-between songs', 'set', 'Usually 2–3 songs before the kallah comes'],
  ['kallah_walk', 'Kallah walk-down', 'song', 'The kallah walks down'],
  ['baruch_haba_2', 'Barucha Haba', 'tune', 'Short welcome as the kallah arrives'],
  ['mi_bon_siach', 'Mi Bon Siach', 'tune', 'As the kallah reaches the chuppah'],
  ['after_mbs', 'Songs after Mi Bon Siach', 'set', 'Optional, before the brachos'],
  ['im_eshkacheich', 'Im Eshkacheich', 'tune', 'After the brachos, before the glass'],
  ['more', 'More songs', 'set', 'Optional: Shir Hamaalos, songs about Yerushalayim'],
  ['exit', 'Exit song', 'song', 'After the glass breaks. Od Yishama unless you choose another'],
]
const CHUPPAH_ON = ['mi_adir', 'mi_bon_siach', 'im_eshkacheich', 'exit']

export const MOMENTS = {
  Wedding: [
    ['kabbolas_ponim', 'Kabbolas Ponim', 'Background songs while guests arrive', false],
    ['chuppah', 'Chuppah', '', true],
    ['meal_1', 'Meal before first dance', 'Soft background songs', false],
    ['first_dance', 'First dance', 'The main dancing set', true],
    ['meal_2', 'Meal between dances', 'Soft background songs', false],
    ['second_dance', 'Second dance', 'Usually more upbeat', true],
    ['kumzitz', 'Kumzitz', 'Slow, heartfelt songs to close the night', false],
  ],
  'Bar mitzvah': [['entrance', 'Entrance', '', true], ['dancing', 'Dancing', '', true], ['meal', 'Meal / background', '', false], ['special', 'Special moments', 'Speeches, candle-lighting, surprises', false]],
  Concert: [['set_1', 'Set 1', '', true], ['set_2', 'Set 2', '', false], ['encore', 'Encore', '', false]],
  _default: [['main', 'Main set', '', true], ['background', 'Background', '', false]],
}

// Build a fresh song list for a gig. sample=true fills a few picks for the demo.
export function buildSlots(eventType, withChuppah, sample = false) {
  const moments = (MOMENTS[eventType] || MOMENTS._default).filter(([k]) => k !== 'chuppah' || withChuppah !== false)
  const slots = []
  moments.forEach(([key, label, hint, on]) => {
    if (key === 'chuppah') {
      CHUPPAH.forEach(([k, l, kind, h]) => slots.push({ id: k, moment: 'chuppah', label: l, kind, hint: h, enabled: CHUPPAH_ON.includes(k), items: [] }))
    } else {
      slots.push({ id: key, moment: key, label, kind: 'set', hint, enabled: on, items: [], isMoment: true })
    }
  })
  if (sample) {
    const put = (id, titles) => { const s = slots.find((x) => x.id === id); if (s) s.items = titles.map((t) => ({ title: t })) }
    put('mi_adir', ['Classic tune']); put('mi_bon_siach', ['Kallah’s family tune']); put('im_eshkacheich', ['Traditional'])
    put('exit', ['Od Yishama']); put('first_dance', ['Grandfather’s niggun', 'Od Yishama medley']); put('second_dance', ['Kol Sasson'])
  }
  return slots
}

export const TUNE_OPTIONS = ['Classic tune', 'Slow, heartfelt version', 'Upbeat version']
