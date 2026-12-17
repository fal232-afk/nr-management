// 200 more sample songs for testing: well-known titles and prayer texts sung at simchas.
// No artist is filled in unless we're sure of it (many have several famous versions) — the office adds it.
// Codes: W walk-down · B in-between · O opening · E exit / end of chuppah · D first dance · S second dance · K kumzitz · M meal / background
const CODES = { W: ['chosson_walk', 'kallah_walk'], B: ['between', 'after_mbs'], O: ['opening'], E: ['more', 'exit'], D: ['first_dance'], S: ['second_dance'], K: ['kumzitz'], M: ['meal_1', 'meal_2', 'kabbolas_ponim'] }

const LIST = `Adon Olam|אדון עולם|MK
Ahavas Olam|אהבת עולם|BK
Achas Shoalti|אחת שאלתי|BK
Al Tira|אל תירא|BW
Ana Bekoach|אנא בכח|WK
Ani Ledodi|אני לדודי|WB
Ashreinu|אשרינו|DS
Asher Bara|אשר ברא|DE
Atah Echad|אתה אחד|BK
Av Harachamim|אב הרחמים|BK
Avinu Malkeinu|אבינו מלכנו|BK
Az Yashir|אז ישיר|DS
Baruch Hagever|ברוך הגבר|WB
Bilvavi|בלבבי|BK
Birkas Kohanim|ברכת כהנים|BW
Boee Kallah|בואי כלה|W
Bnei Heichala|בני היכלא|MK
Chasdei Hashem|חסדי ה׳|BK
David Melech Yisrael|דוד מלך ישראל|DS
Dodi Li|דודי לי|WB
Ein Kelokeinu|אין כאלוקינו|M
Ein Od Milvado|אין עוד מלבדו|SK
Ein Kamocha|אין כמוך|BK
Eishes Chayil|אשת חיל|WB
Elokai Neshama|אלוקי נשמה|BK
Esa Einai|אשא עיני|WB
Gam Ki Eilech|גם כי אלך|KB
Habeit|הביטה|K
Halelukah|הללויה|DS
Hamalach Hagoel|המלאך הגואל|BK
Hashem Melech|ה׳ מלך|DS
Hashem Ori|ה׳ אורי|BK
Hashem Ro’i|ה׳ רועי|BK
Hava Nagila|הבה נגילה|D
Hevenu Shalom Aleichem|הבאנו שלום עליכם|D
Hinei Ma Tov|הנה מה טוב|DM
Hinei Lo Yanum|הנה לא ינום|BK
Hodu Lashem|הודו לה׳|DS
Hoshia Es Amecha|הושיעה את עמך|DS
Kah Echsof|קה אכסוף|K
Kah Ribon|קה ריבון|MK
Ki Hirbeisa|כי הרבית|S
Ki Lekach Tov|כי לקח טוב|BK
Ki Mitzion|כי מציון|DS
Ki Va Moed|כי בא מועד|D
Kol Dodi|קול דודי|WB
Kol Haolam Kulo|כל העולם כולו|K
Kol Sasson|קול ששון|DE
Kol Haneshama|כל הנשמה|DS
Lecha Dodi|לכה דודי|WB
Lemaan Achai|למען אחי|DK
Lev Tahor|לב טהור|BK
Lo Yisa Goy|לא ישא גוי|D
Lulei Sorascha|לולי תורתך|B
Ma Tovu|מה טובו|OW
Mazel Tov|מזל טוב|DE
Mekimi|מקימי|DK
Mi Ha’ish|מי האיש|D
Mimkomcha|ממקומך|DK
Mitzvah Gedolah|מצוה גדולה|DS
Mizmor Ledavid|מזמור לדוד|BK
Modeh Ani|מודה אני|BS
Moshiach|משיח|S
Nafshi|נפשי|BK
Neshama|נשמה|BK
Ozi Vezimras Kah|עזי וזמרת יה|DM
Pischu Li|פתחו לי|DB
Racheim|רחם|BK
Ribono Shel Olam|רבונו של עולם|K
Sameach Tesamach|שמח תשמח|DE
Shabbos Kodesh|שבת קודש|M
Shalom Aleichem|שלום עליכם|M
Shema Koleinu|שמע קולנו|BK
Shema Yisrael|שמע ישראל|BK
Shir Hashirim|שיר השירים|WB
Shuva Hashem|שובה ה׳|BK
Simcha Raba|שמחה רבה|S
Tatte|טאטע|K
Tov Lehodos|טוב להודות|DS
Tzadik Katamar|צדיק כתמר|DS
Tzama Lecha Nafshi|צמאה לך נפשי|BK
Ufaratzta|ופרצת|S
Utzu Eitza|עוצו עצה|S
Uvau Haovdim|ובאו האובדים|DS
Vechol Maaminim|וכל מאמינים|B
Ve’erastich Li|וארשתיך לי|WB
Vehaarev Na|והערב נא|DB
Vehi Sheamda|והיא שעמדה|BK
Vesamachta|ושמחת|DS
Vezakeini|וזכני|BK
Yasis Alayich|ישיש עליך|WD
Yedid Nefesh|ידיד נפש|K
Yevarechecha|יברכך|WB
Yismechu|ישמחו|DM
Yidden|אידן|S
Agil Vesamach|אגיל ואשמח|DS
Anachnu Maaminim|אנחנו מאמינים|DS
Am Yisrael Chai|עם ישראל חי|S
Ani Maamin (march)|אני מאמין|S
Avraham Avinu|אברהם אבינו|S
Baruch Hashem|ברוך ה׳|DS
Bnei Beischa|בני ביתך|WB
Chaim Shel Shalom|חיים של שלום|BW
Dror Yikra|דרור יקרא|M
Eliyahu Hanavi|אליהו הנביא|MK
Eshes Ne’urim|אשת נעורים|WB
Gesher Tzar Meod|גשר צר מאד|DS
Hamavdil|המבדיל|M
Hiney Keil Yeshuasi|הנה אל ישועתי|S
Kad Yasvun|כד יתבון|M
Kel Adon|קל אדון|MK
Ki Sheim Hashem|כי שם ה׳|DS
Ki Karov|כי קרוב|WB
Kol Mevaser|קול מבשר|S
Lchaim|לחיים|D
Lev Echad|לב אחד|BS
Lo Amus|לא אמות|S
Lo Ira|לא אירא|BK
Ma Ashiv|מה אשיב|BK
Malchuscha|מלכותך|S
Melech Malchei Hamlachim|מלך מלכי המלכים|M
Menucha Vesimcha|מנוחה ושמחה|M
Mi Ma’amakim|ממעמקים|K
Mi Sheberach|מי שברך|WB
Nodeh Lishmecha|נודה לשמך|S
Od Avinu Chai|עוד אבינו חי|S
Odcha|אודך|BW
Osah Shalom|עושה שלום|BE
Pnei Kallah|פני כלה|W
Rachamana|רחמנא|K
Rebbe Nachman|רבי נחמן|S
Retzei|רצה|BK
Sheyibone|שיבנה|ES
Shir Hamaalos (march)|שיר המעלות|ES
Shomer Shabbos|שומר שבת|M
Shuvi Nafshi|שובי נפשי|K
Siman Tov (hora)|סימן טוב|DE
Taher Libeinu|טהר לבנו|BK
Tehilim 121|תהלים קכא|WB
Tov Lehodos (slow)|טוב להודות|K
Tzur Mishelo|צור משלו|M
Ufros Aleinu|ופרוש עלינו|BK
Ushavtem Mayim|ושאבתם מים|D
Ve’Ani Tefilasi|ואני תפילתי|BW
Veshamru|ושמרו|M
Vezos Haberacha|וזאת הברכה|WB
Vayehi Binsoa|ויהי בנסוע|S
Yah Ribon|יה ריבון|M
Yehi Ratzon|יהי רצון|BK
Yerushalayim (march)|ירושלים|ES
Yibaneh Hamikdash|יבנה המקדש|ES
Yom Shabbason|יום שבתון|M
Zochreinu|זכרנו|BK
Zemer Lebeis|זמר לבית|DS
Hu Yivneh|הוא יבנה|ES
Atah Bechartanu|אתה בחרתנו|DS
Asher Yatzar|אשר יצר|BK
Ashira|אשירה|DS
Ad Mosai|עד מתי|BK
Al Hanisim|על הנסים|S
Al Kol Eileh|על כל אלה|K
Anim Zemiros|אנעים זמירות|BK
Baruch Haba (march)|ברוך הבא|OD
Bein Kodesh|בין קודש|K
Boruch Keil Elyon|ברוך קל עליון|M
Chatzos|חצות|K
Didan Notzach|דידן נצח|S
Ein Aroch|אין ערוך|BK
Erev Shel Shoshanim|ערב של שושנים|WM
Hachnisini|הכניסיני|K
Hareini|הריני|BK
Hashkiveinu|השכיבנו|K
Kesser|כתר|S
Ki Eshmera Shabbos|כי אשמרה שבת|M
Kol Mekadesh|כל מקדש|M
Lekoved Shabbos|לכבוד שבת|M
Maoz Tzur|מעוז צור|M
Menucha|מנוחה|K
Mi Bon Siach (march)|מי בון שיח|S
Nigun Neshama|ניגון נשמה|K
Ohr Zarua|אור זרוע|BW
Omar Rabbi Akiva|אמר רבי עקיבא|S
Ono|אנא|K
Sheva Brachos|שבע ברכות|E
Shir Lamaalos|שיר למעלות|BE
Shnei Keruvim|שני כרובים|WB
Tefilas Haderech|תפילת הדרך|BK
Tov Li|טוב לי|DS
Uvchein|ובכן|BK
V’ahavta|ואהבת|BK
Vaani Bechasdecha|ואני בחסדך|BW
Veyiten Lecha|ויתן לך|M
Yamim Al Yemei|ימים על ימי|WB
Yigdal|יגדל|M
Yisroel Betach|ישראל בטח|DS
Zeh Hayom|זה היום|DS
Zemiros Freilach|זמירות פרייליך|M
Chosson Kallah Medley|חתן כלה|SE
Mitzvah Tanz|מצוה טאנץ|E
Hora Medley|הורה|DS
Chassidish Tantz|חסידיש טאנץ|S
Freilach Medley|פריילאך|DS
Badchan Niggun|ניגון בדחן|M
Krakow Niggun|ניגון קראקא|DS
Dveikus Niggun|ניגון דביקות|K
Simcha Niggun|ניגון שמחה|DS`

const KEYS = ['Am', 'Dm', 'Em', 'Gm', 'Cm', 'Fm', 'Bm', 'C', 'D', 'G', 'F', 'Bb', 'A', 'E']
const TRACK = { K: 'kumzitz-c', B: 'slow-niggun-em', W: 'chuppah-walk-am', D: 'first-dance-g', S: 'second-dance-fm', M: 'kumzitz-c', E: 'od-yishama-bb', O: 'chuppah-walk-am' }

export const MORE_SONGS = LIST.trim().split('\n').map((line, i) => {
  const [title, he, codes] = line.split('|')
  const moments = [...new Set([...codes].flatMap((c) => CODES[c] || []))]
  return {
    id: 'b' + i, title, he, artist: '', moments,
    key: KEYS[(i * 5) % KEYS.length],
    track: i % 3 === 0 ? `./tracks/${TRACK[codes[0]]}.mp3` : null,
    youtube: `https://www.youtube.com/results?search_query=${encodeURIComponent(title.replace(/\s*\(.+\)/, '') + ' jewish wedding')}`,
    lyrics: '', notes: [], sample: true,
  }
})
