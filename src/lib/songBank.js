// NR song bank — sample data. Artist credits are from public listings; YouTube entries are search links
// (paste a real video link to play it inside the app). Tracks are made-up demo audio, not the real songs.
// Lyrics are only included for traditional / scripture texts.

const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
const T = (f) => `./tracks/${f}.mp3`

export const LYRICS = {
  mi_adir: 'מִי אַדִּיר עַל הַכֹּל\nמִי בָּרוּךְ עַל הַכֹּל\nמִי גָּדוֹל עַל הַכֹּל\nהוּא יְבָרֵךְ אֶת הֶחָתָן וְאֶת הַכַּלָּה',
  mi_bon_siach: 'מִי בּוֹן שִׂיחַ\nמִי בָּרוּךְ עַל הַכֹּל\nמִי גָּדוֹל עַל הַכֹּל\nהוּא יְבָרֵךְ אֶת הֶחָתָן וְאֶת הַכַּלָּה',
  im_eshkacheich: 'אִם אֶשְׁכָּחֵךְ יְרוּשָׁלָיִם תִּשְׁכַּח יְמִינִי\nתִּדְבַּק לְשׁוֹנִי לְחִכִּי אִם לֹא אֶזְכְּרֵכִי\nאִם לֹא אַעֲלֶה אֶת יְרוּשָׁלַיִם עַל רֹאשׁ שִׂמְחָתִי',
  od_yishama: 'עוֹד יִשָּׁמַע בְּעָרֵי יְהוּדָה וּבְחוּצוֹת יְרוּשָׁלָיִם\nקוֹל שָׂשׂוֹן וְקוֹל שִׂמְחָה\nקוֹל חָתָן וְקוֹל כַּלָּה',
  baruch_haba: 'בָּרוּךְ הַבָּא בְּשֵׁם ה׳\nבֵּרַכְנוּכֶם מִבֵּית ה׳',
  shir_hamaalos: 'שִׁיר הַמַּעֲלוֹת\nבְּשׁוּב ה׳ אֶת שִׁיבַת צִיּוֹן הָיִינוּ כְּחֹלְמִים\nאָז יִמָּלֵא שְׂחוֹק פִּינוּ וּלְשׁוֹנֵנוּ רִנָּה',
  katonti: 'קָטֹנְתִּי מִכֹּל הַחֲסָדִים\nוּמִכָּל הָאֱמֶת\nאֲשֶׁר עָשִׂיתָ אֶת עַבְדֶּךָ',
  ani_maamin: 'אֲנִי מַאֲמִין בֶּאֱמוּנָה שְׁלֵמָה בְּבִיאַת הַמָּשִׁיחַ\nוְאַף עַל פִּי שֶׁיִּתְמַהְמֵהַּ\nעִם כָּל זֶה אֲחַכֶּה לּוֹ בְּכָל יוֹם שֶׁיָּבוֹא',
  yiboneh: 'יִבָּנֶה הַמִּקְדָּשׁ עִיר צִיּוֹן תְּמַלֵּא\nוְשָׁם נָשִׁיר שִׁיר חָדָשׁ\nוּבִרְנָנָה נַעֲלֶה',
  siman_tov: 'סִימָן טוֹב וּמַזָּל טוֹב\nיְהֵא לָנוּ וּלְכָל יִשְׂרָאֵל',
}

// [id, title, hebrew, artist, moments, track, lyricsKey, key]
const RAW = [
  ['s_mi_adir_classic', 'Mi Adir (classic)', 'מי אדיר', 'Traditional', ['mi_adir'], 'mi-adir-classic-d', 'mi_adir', 'D'],
  ['s_shomer_yisroel', 'Shomer Yisroel (as Mi Adir)', 'שומר ישראל', 'Dov Hoffman · comp. Yossi Green', ['mi_adir', 'chosson_walk'], null, 'mi_adir', 'Em'],
  ['s_al_aleh', 'Al Aleh (as Mi Adir)', 'על עלה', 'comp. Yossi Green', ['mi_adir'], null, 'mi_adir', 'Am'],
  ['s_kerachem', 'Kerachem (as Mi Adir)', 'כרחם', 'Simcha Leiner', ['mi_adir'], null, 'mi_adir', 'Dm'],
  ['s_mbs_classic', 'Mi Bon Siach (classic)', 'מי בון שיח', 'Traditional', ['mi_bon_siach'], 'mi-adir-classic-d', 'mi_bon_siach', 'D'],
  ['s_proik', 'Proik (as Mi Bon Siach)', 'פרויק', 'MBD · comp. R’ Bentzion Shenker', ['mi_bon_siach'], null, 'mi_bon_siach', 'Gm'],
  ['s_lmaancha', 'L’maancha (as Mi Bon Siach)', 'למענך', 'Eitan Katz', ['mi_bon_siach', 'kallah_walk'], 'chuppah-walk-am', 'mi_bon_siach', 'Am'],
  ['s_heyma', 'Heyma (as Mi Bon Siach)', 'המה', 'Shalsheles Junior', ['mi_bon_siach'], null, 'mi_bon_siach', 'Cm'],
  ['s_pnei_lelbon', 'Pnei Lelbon', 'פני ללבון', 'R’ Moshe Goldman', ['mi_bon_siach', 'kallah_walk'], 'slow-niggun-em', 'mi_bon_siach', 'Em'],
  ['s_ime_shwekey', 'Im Eshkacheich', 'אם אשכחך', 'Yaakov Shwekey', ['im_eshkacheich'], null, 'im_eshkacheich', 'Bm'],
  ['s_ime_green', 'Im Eshkochaich', 'אם אשכחך', 'comp. Yehuda Green', ['im_eshkacheich'], 'slow-niggun-em', 'im_eshkacheich', 'Em'],
  ['s_od_yishama', 'Od Yishama', 'עוד ישמע', 'Traditional', ['exit', 'first_dance'], 'od-yishama-bb', 'od_yishama', 'Bb'],
  ['s_od_yishoma_ms', 'Od Yishoma', 'עוד ישמע', 'Mordechai Shapiro', ['exit', 'second_dance'], 'od-yishama-bb', 'od_yishama', 'C'],
  ['s_od_yishama_razel', 'Od Yishama', 'עוד ישמע', 'Aharon Razel', ['exit', 'kumzitz'], null, 'od_yishama', 'G'],
  ['s_baruch_haba', 'Baruch Haba', 'ברוך הבא', 'Traditional', ['baruch_haba_1', 'baruch_haba_2'], null, 'baruch_haba', 'D'],
  ['s_maskil', 'Maskil L’Dovid', 'משכיל לדוד', 'Isaac Honig', ['chosson_walk', 'kallah_walk'], 'chuppah-walk-am', null, 'Am'],
  ['s_ani_maamin', 'Ani Maamin', 'אני מאמין', 'R’ Moshe Goldman', ['chosson_walk', 'between', 'kumzitz'], 'slow-niggun-em', 'ani_maamin', 'Em'],
  ['s_boee_beshalom', 'Bo’ee Beshalom', 'בואי בשלום', 'Yaakov Shwekey', ['kallah_walk'], 'chuppah-walk-am', null, 'Am'],
  ['s_kol_beramah', 'Kol Beramah', 'קול ברמה', 'Simcha Leiner', ['between', 'kallah_walk'], null, null, 'Fm'],
  ['s_pischi_li', 'Pischi Li', 'פתחי לי', 'Simcha Leiner', ['between', 'kallah_walk'], null, null, 'Gm'],
  ['s_birkas_habonim', 'Birkas Habonim', 'ברכת הבנים', 'Ohad Moskowitz', ['between', 'opening'], null, null, 'Dm'],
  ['s_tfilat_hashla', 'Tfilat Hashla', 'תפילת השל״ה', 'Yaakov Shwekey', ['between', 'after_mbs'], 'slow-niggun-em', null, 'Em'],
  ['s_katonti', 'Katonti', 'קטנתי', 'Yonatan Razel', ['opening', 'between', 'kumzitz'], 'kumzitz-c', 'katonti', 'C'],
  ['s_yiboneh', 'Yiboneh', 'יבנה', 'MBD · comp. R’ Dovid Werdyger', ['more', 'after_mbs'], null, 'yiboneh', 'Am'],
  ['s_shir_hamaalos', 'Shir Hamaalos', 'שיר המעלות', 'Traditional', ['more'], 'kumzitz-c', 'shir_hamaalos', 'C'],
  ['s_yerushalayim', 'Yerushalayim Shel Zahav', 'ירושלים של זהב', 'Naomi Shemer', ['more', 'kabbolas_ponim'], null, null, 'G'],
  ['s_ten_li', 'Ten Li Tfillah', 'תן לי תפילה', 'Itzik Dadya', ['between', 'kallah_walk'], null, null, 'Em'],
  ['s_livchor', 'Livchor Nachon', 'לבחור נכון', 'Itzik Dadya', ['first_dance', 'second_dance'], 'freilach-dm', null, 'Dm'],
  ['s_rabi_shimon', 'Rabi Shimon', 'רבי שמעון', 'Beri Weber · comp. Pinky Weber', ['first_dance', 'second_dance'], 'freilach-dm', null, 'Dm'],
  ['s_lev_nishbar', 'Lev Nishbar', 'לב נשבר', 'Beri Weber', ['kumzitz', 'meal_1'], 'kumzitz-c', null, 'C'],
  ['s_hamelech', 'Hamelech', 'המלך', 'Beri Weber', ['first_dance'], 'first-dance-g', null, 'G'],
  ['s_duvid_hamelech', 'Duvid Hamelech', 'דוד המלך', 'Beri Weber', ['second_dance'], 'second-dance-fm', null, 'Fm'],
  ['s_aifo', 'Aifo', 'איפה', 'Matt Dubb · Beri Weber · Chaim Yisrael', ['second_dance'], 'second-dance-fm', null, 'Fm'],
  ['s_kuili', 'Kuili', 'קולי', 'Matt Dubb · Shloime Daskal', ['second_dance', 'first_dance'], 'first-dance-g', null, 'G'],
  ['s_ana', 'Ana', 'אנא', 'Matt Dubb · Itzik Dadya', ['second_dance'], 'freilach-dm', null, 'Dm'],
  ['s_lchai_olamim', 'L’chai Olamim', 'לחי עולמים', 'Matt Dubb · Mordechai Shapiro · Benny Friedman', ['first_dance', 'second_dance'], 'first-dance-g', null, 'G'],
  ['s_vaani_evtach', 'Va’ani Evtach Bach', 'ואני אבטח בך', 'Matt Dubb · Beri Weber · Shmueli Ungar', ['second_dance'], 'second-dance-fm', null, 'Am'],
  ['s_bar_yochai', 'Bar Yochai', 'בר יוחאי', 'Matt Dubb · Benny Friedman · Shloime Daskal', ['first_dance', 'second_dance'], 'freilach-dm', null, 'Dm'],
  ['s_keili_keili', 'Keili Keili', 'קלי קלי', 'Levy Falkowitz', ['kumzitz', 'meal_2'], 'slow-niggun-em', null, 'Em'],
  ['s_du_voint', 'Du Voint A Yid', 'דו וואוינט א איד', 'Levy Falkowitz', ['meal_2', 'kumzitz'], 'kumzitz-c', null, 'C'],
  ['s_sameach', 'Sameach', 'שמח', 'Benny Friedman · Beri Weber', ['first_dance', 'second_dance'], 'first-dance-g', null, 'G'],
  ['s_siman_tov', 'Siman Tov u’Mazal Tov', 'סימן טוב ומזל טוב', 'Traditional', ['first_dance', 'exit'], 'od-yishama-bb', 'siman_tov', 'Bb'],
  ['s_belz', 'Belz (acoustic)', 'בעלזא', 'Beri Weber', ['meal_1', 'kabbolas_ponim'], 'kumzitz-c', null, 'Am'],
]

export const SONGS = RAW.map(([id, title, he, artist, moments, track, lyricsKey, key]) => ({
  id, title, he, artist, moments, key,
  track: track ? T(track) : null,
  youtube: yt(`${title.replace(/\s*\(.+\)/, '')} ${artist.split(' · ')[0]}`),
  lyrics: lyricsKey ? LYRICS[lyricsKey] : '',
  notes: [],
}))

// Which bank songs fit a song-list slot
export const songsFor = (songs, slotId) => songs.filter((s) => s.moments.includes(slotId))

// YouTube video id from a watch / youtu.be / shorts link (null for searches)
export const ytId = (url) => {
  const m = String(url || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)
  return m ? m[1] : null
}
// In the preview the app runs inside a frame that blocks other sites; on its own address YouTube plays inline.
export const canEmbed = () => { try { return window.self === window.top } catch { return false } }
