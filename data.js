'use strict';
/* Indhold: blomsterhandlere, buket-idéer, vers og brochurer. */

const SHOPS = [
  { id: 'interflora', name: 'Interflora', text: 'Bud med blomster i hele landet. Åbner interflora.dk', url: 'https://www.interflora.dk/' },
  { id: 'euroflorist', name: 'Euroflorist', text: 'Buketter fra lokale blomsterbutikker. Åbner euroflorist.dk', url: 'https://www.euroflorist.dk/' },
];
const NEAR_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('blomsterhandler');

const IDEAS = [
  { id: 'rosendroem', for: 'mor', name: 'Den røde rosendrøm', text: 'Langstilkede røde roser. Større bliver det ikke.', ask: 'en buket røde roser', flower: 'rose', colors: ['#e8002f', '#c2003f', '#ff2f6d'], paper: '#fff3c4' },
  { id: 'evig', for: 'mor', name: 'Evig kærlighed', text: 'Lyserøde og hvide roser med silkebånd og et suk.', ask: 'lyserøde og hvide roser', flower: 'rose', colors: ['#ff7fb6', '#fff', '#ffb3d1'], paper: '#ffe3ef' },
  { id: 'solskin', for: 'begge', name: 'Solskin i vasen', text: 'Margueritter som i mormors have.', ask: 'en buket med margueritter', flower: 'daisy', colors: ['#fff', '#fff6c9'], paper: '#d9f0ff' },
  { id: 'tulipan', for: 'mor', name: 'Tulipaner fra hjertet', text: 'Tulipaner i alle de farver, mor kan lide.', ask: 'blandede tulipaner', flower: 'tulip', colors: ['#ff2f6d', '#ffb300', '#a23ad6', '#ff6a2a'], paper: '#fff3c4' },
  { id: 'farbuket', for: 'far', name: 'Fars flotteste', text: 'Blå og gule toner. Far siger ikke noget, men han bliver glad.', ask: 'en buket i blå og gule farver', flower: 'daisy', colors: ['#4aa3ff', '#ffd23f', '#2a6fd8'], paper: '#e6f2ff' },
  { id: 'enrose', for: 'far', name: 'Én rose og et kram', text: 'En enkelt rød rose. Mere skal der ikke til.', ask: 'en enkelt langstilket rød rose', flower: 'rose', colors: ['#e8002f'], paper: '#fff8ec', single: true },
];

const VERSES = {
  mor: [
    'Kære {n}\nRoser er røde, og hjertet er varmt,\nuden dig var livet så fattigt og armt.\nTak for hvert plaster, hver madpakke, hvert knus –\ndu er solen, der skinner i vores hus.',
    'Kære {n}\nDu tørred’ min næse og redte mit hår,\ndu har elsket mig højt gennem alle de år.\nSå tag denne buket og et knus fra mig –\nder findes kun én, og den ene er dig.',
    'Kære {n}\nNår himlen er grå, og når vinden er kold,\ner din stemme i røret mit sikreste skjold.\nEn rose til dig og et kys på din kind –\ndu bor i mit hjerte, og der er du min.',
    'Kære {n}\nDu strøg mine skjorter og smurte min mad,\ndu trøsted’ mig altid og gjorde mig glad.\nNu står jeg med blomster og siger, som det er:\ndu er den bedste – jeg har dig så kær.',
    'Kære {n}\nÅrene går, og håret bli’r gråt,\nmen dit hjerte er ungt, og dit humør er godt.\nTak for din kaffe, din kage, din tid –\ndu gør hver en søndag en lille smule blid.',
  ],
  far: [
    'Kære {n}\nDu lærte mig cykle, du holdt ved min ryg,\nmed dig ved min side var verden så tryg.\nDu siger så lidt, men jeg ved, hvad du mener –\nog blomster er noget, du virkelig fortjener.',
    'Kære {n}\nDu kan finde en skrue og lappe et dæk,\nog din grilltang forsvinder aldrig helt væk.\nTak for hvert råd og hver tur i din bil –\nher er en buket og mit største smil.',
    'Kære {n}\nEn far er en klippe, en far er en havn,\nen far er en tryghed og en åben favn.\nSå hejs nu dit flag, og nyd dagen i ro –\ndu er verdens bedste, det må du tro.',
    'Kære {n}\nDu har levet et liv og har meget at fortælle,\nog vi lytter så gerne, når du sidder om kvælden.\nTak for din ro og din faste hånd –\nmellem dig og os er de stærkeste bånd.',
    'Kære {n}\nNår noget skal ordnes, så ved du besked,\nog når noget går skævt, ta’r du det med fred.\nEn blomst til en mand, der har gjort det så godt –\ndu er vores konge, og hjemmet dit slot.',
  ],
};

const CATS = {
  natur: { label: 'Natur', c: ['#226e30', '#8fd16a', '#ffd23f'] },
  kultur: { label: 'Kultur & historie', c: ['#7a0030', '#c2003f', '#ffe58a'] },
  familie: { label: 'For hele familien', c: ['#b83c06', '#ffb300', '#fff'] },
  kunst: { label: 'Kunst', c: ['#5a2ad6', '#a23ad6', '#ff7fb6'] },
  strand: { label: 'Strand & hav', c: ['#165a96', '#f4dfa8', '#ffd23f'] },
};

const DESTS = [
  { id: 'bornholm', name: 'Bornholm', prep: 'på', lat: 55.13, lon: 14.92, items: [
    { id: 'hammershus', cat: 'kultur', name: 'Hammershus', where: 'Nordbornholm', text: 'Nordeuropas største borgruin ligger højt over Østersøen på øens nordspids.', tips: ['Gå en tur rundt om ruinen', 'Tag madkurven med', 'Flot i aftensol'] },
    { id: 'oesterlars', cat: 'kultur', name: 'Østerlars Rundkirke', where: 'Østerlars', text: 'Den største af Bornholms fire rundkirker fra middelalderen.', tips: ['Se kalkmalerierne', 'Gå op i kirkens øvre etager'] },
    { id: 'naturbornholm', cat: 'familie', name: 'Natur\u00ADBornholm', where: 'Aakirkeby', text: 'Oplevelsescenter om Bornholms natur og klippernes historie.', tips: ['Godt til en regnvejrsdag', 'Aktiviteter for børn'] },
    { id: 'kunstmuseum', cat: 'kunst', name: 'Bornholms Kunstmuseum', where: 'Helligdoms\u00ADklipperne', text: 'Kunstmuseum på klippekysten med fokus på kunst med tilknytning til Bornholm.', tips: ['Kombinér med en tur til Helligdomsklipperne'] },
    { id: 'middelaldercenter', cat: 'familie', name: 'Bornholms Middelalder\u00ADcenter', where: 'Østerlars', text: 'Levende formidling af middelalderen under åben himmel.', tips: ['Mød håndværkerne', 'Hele familien kan være med'] },
    { id: 'ekkodalen', cat: 'natur', name: 'Ekkodalen', where: 'Almindingen', text: 'Sprækkedal midt på øen med stejle klippevægge – og ekko.', tips: ['Råb og lyt', 'Vandreruter i Almindingen'] },
    { id: 'dueodde', cat: 'strand', name: 'Dueodde', where: 'Sydbornholm', text: 'Bred sandstrand med klitter og meget fint, hvidt sand.', tips: ['Husk badetøj', 'Se fyret'] },
    { id: 'christiansoe', cat: 'natur', name: 'Christiansø', where: 'Ertholmene', text: 'Gammel søfæstning på en lille øgruppe nordøst for Bornholm. Man sejler derud.', tips: ['Sæt en hel dag af', 'Bilfrit og stille'] },
  ] },
  { id: 'skagen', name: 'Skagen', prep: 'i', lat: 57.72, lon: 10.58, items: [
    { id: 'grenen', cat: 'natur', name: 'Grenen', where: 'Danmarks nordspids', text: 'Her mødes Skagerrak og Kattegat ved spidsen af Danmark.', tips: ['Stå med en fod i hvert hav', 'Gå derud langs stranden'] },
    { id: 'raabjerg', cat: 'natur', name: 'Råbjerg Mile', where: 'Syd for Skagen', text: 'Stor vandreklit, som langsomt flytter sig hen over landskabet.', tips: ['Tag skoene af', 'Blæser ofte – husk jakke'] },
    { id: 'skagensmuseum', cat: 'kunst', name: 'Skagens Museum', where: 'Skagen by', text: 'Museum for skagensmalerne og deres billeder af lyset og livet ved havet.', tips: ['Se de kendte strandmotiver'] },
    { id: 'tilsandede', cat: 'kultur', name: 'Den Tilsandede Kirke', where: 'Skagen Klitplantage', text: 'Kun tårnet står tilbage af den gamle kirke, som sandflugten begravede.', tips: ['Kort gåtur fra parkeringen'] },
  ] },
  { id: 'moen', name: 'Møn', prep: 'på', lat: 54.97, lon: 12.42, items: [
    { id: 'moensklint', cat: 'natur', name: 'Møns Klint', where: 'Østmøn', text: 'Høje hvide kridtklipper ud mod Østersøen.', tips: ['Tag trappen ned til stranden', 'Led efter fossiler'] },
    { id: 'geocenter', cat: 'familie', name: 'GeoCenter Møns Klint', where: 'Ved klinten', text: 'Oplevelsescenter om klintens tilblivelse og Danmarks geologi.', tips: ['Godt at starte her med børn'] },
    { id: 'liselund', cat: 'kultur', name: 'Liselund', where: 'Østmøn', text: 'Romantisk park med et lille stråtækt lystslot.', tips: ['Gå en tur i parken', 'Tag kaffen med'] },
    { id: 'elmelunde', cat: 'kunst', name: 'Elmelunde Kirke', where: 'Elmelunde', text: 'Landsbykirke kendt for sine kalkmalerier fra middelalderen.', tips: ['Kig op i hvælvingerne'] },
  ] },
];

/* Slagere: egne melodier og tekster. tune = MIDI-toner pr. trin (0 = pause). */
const C = [48, 64, 67], F = [53, 65, 69], G = [55, 62, 71], Am = [45, 60, 64], Dm = [50, 65, 69], E7 = [52, 62, 68], A7 = [45, 61, 67], Em = [52, 64, 67];
const SONGS = [
  { id: 'tango', name: 'Tango i stearinlys', text: 'Dramatisk moderkærlighed med rose i munden', bpm: 104, steps: 8, div: 2, lineBars: 2, style: 'tango',
    chords: [Am, Am, E7, E7, E7, E7, Am, Am, A7, A7, Dm, Dm, Am, E7, Am, Am],
    tune: [76,0,0,75,76,0,72,0, 69,0,0,0,0,0,69,71, 74,0,0,73,74,0,71,0, 68,0,0,0,0,0,68,69,
      71,0,0,72,74,0,76,0, 77,0,76,0,74,0,71,0, 72,0,0,71,72,0,76,0, 69,0,0,0,0,0,0,0,
      79,0,0,78,79,0,76,0, 73,0,0,0,76,0,79,0, 81,0,0,80,81,0,77,0, 74,0,0,0,0,0,74,76,
      76,0,0,72,69,0,72,0, 74,0,71,0,68,0,71,0, 69,0,0,76,69,0,0,0, 57,0,0,0,0,0,0,0],
    words: ['Åh mor, du er sol, du er ild,', 'du redder mig, når jeg farer vild.', 'Du kysser mig midt på min kind,', 'så hatten den flyver i vind.',
      'Du ringer mig op klokken ni,', 'og så igen ti over ni.', 'Så smæk mig et kys, lille mor,', 'det største på hele vor jord!'] },
  { id: 'vals', name: 'Rosenvalsen', text: 'Vals til mor og far', bpm: 172, steps: 3, div: 1, lineBars: 4, style: 'vals',
    chords: [C, C, F, F, G, G, C, C, Am, Am, Dm, Dm, G, G, C, C],
    tune: [76,0,72, 79,0,76, 77,0,74, 81,0,77, 79,77,74, 71,0,74, 72,0,0, 72,0,0, 72,0,76, 81,0,79, 77,0,74, 81,0,77, 79,0,83, 81,79,77, 76,0,74, 72,0,0],
    words: ['Åh mor, du er min rose,', 'du dufter af kaffe og kys.', 'Vi valser på køkkengulvet', 'med guld og med glimmer og lys.',
      'Åh far, du er min stjerne,', 'du lapper mit hjerte og hjul.', 'Jeg elsker dig hele sommeren', 'og endnu lidt mere til jul.'] },
  { id: 'boa', name: 'Fjerboa-foxtrot', text: 'Burlesque med blink i øjet', bpm: 116, steps: 8, div: 2, lineBars: 2, style: 'swing',
    chords: [Am, Am, Dm, Am, E7, E7, Am, Am, Am, A7, Dm, Dm, Am, E7, Am, Am],
    tune: [69,0,72,0,76,0,75,76, 0,0,72,0,69,0,0,0, 74,0,77,0,81,0,80,81, 0,0,76,0,72,0,0,0,
      71,0,74,0,76,0,75,76, 80,0,76,0,74,0,71,0, 72,0,71,0,69,0,0,0, 0,0,0,0,64,66,68,0,
      81,0,0,79,76,0,72,0, 73,0,76,0,79,0,0,0, 77,0,0,76,74,0,69,0, 74,0,77,0,81,0,0,0,
      76,0,72,0,69,0,72,0, 71,0,76,0,80,0,0,0, 81,0,76,0,72,0,68,0, 69,0,0,0,0,0,0,0],
    words: ['Tag boaen på, lille mor,', 'nu slukker vi lyset i gangen.', 'Med hat og med stok kommer far –', 'og han kan slet ikke sangen!',
      'Et kast med en satinhandske,', 'et vip med en hofte så rund.', 'Tæppet går op for de to,', 'og naboen klapper en stund.'] },
  { id: 'glimmer', name: 'Glimmer i mit hjerte', text: 'Dansktop med toneartsskift', bpm: 126, steps: 8, div: 2, lineBars: 2, style: 'disco',
    chords: [C, Am, F, G, C, Am, F, G, F, G, Em, Am, F, G, C, C],
    tune: [79,0,79,76,0,79,84,0, 83,0,81,0,76,0,0,0, 77,0,77,76,0,77,81,0, 79,0,74,0,71,0,0,0,
      79,0,79,76,0,79,84,0, 83,0,81,0,84,0,0,0, 81,0,81,79,0,77,76,0, 74,0,0,0,79,0,0,0,
      81,0,0,81,79,0,77,0, 83,0,0,83,81,0,79,0, 79,0,0,79,76,0,71,0, 72,0,76,0,81,0,0,0,
      81,0,79,77,0,76,77,0, 79,0,77,74,0,71,74,0, 72,0,76,0,79,0,84,0, 84,0,0,0,0,0,0,0],
    words: ['Der er glimmer i mit hjerte,', 'og det drysser, hvor end jeg går.', 'Du strøede det ud over vuggen,', 'og der ligger det år efter år.',
      'Der er pailletter i min stemme,', 'når jeg synger om dig i kor.', 'For hele mit liv er en slager,', 'og omkvædet hedder: Mor!'] },
];

/* Budskaberne i smækkysset. Hvert er indtalt i lyd/<nøgle>-<nr>.mp3 – kør tools/stemme.py, hvis en tekst ændres. */
const PRAISE = {
  mor: [
    'Det er lige mor!',
    'Mor elsker dig!',
    'Mor elsker det der!',
    'Du er mors øjesten!',
    'Du er mors guldklump!',
    'Du er mors solstråle!',
    'Mor er så stolt af dig!',
    'Mor elsker dig højere end alle andre mødre tilsammen!',
    'Sådan gør man mor glad!',
    'Nu får du et stort kram af mor!',
    'Nu bliver mor blød om hjertet!',
    'Mor har altid sagt, at du er noget særligt!',
    'Mor har ringet til avisen om dig!',
    'Det fortæller mor til hele vejen!',
    'Nu får mor våde øjne!',
    'Du er mors yndling!',
    'Mor har bestilt en statue af dig til haven!',
    'Mor græder af stolthed nede i Brugsen!',
    'Så er der ekstra sovs til dig hos mor!',
    'Det kommer op at hænge på mors køleskab!',
    'Mor har opdraget dig godt!',
    'Mor sender dig et kys!',
    'Bravo! Mor klapper i hænderne!',
    'Mor smelter som smør i solen!',
    'Det varmer et moderhjerte!',
    'Mor kysser skærmen lige nu!',
    'Du er mors største stolthed!',
    'Mor danser rundt i køkkenet!',
    'Nu bager mor boller til dig!',
    'Ingen gør det som dig, siger mor!',
    'Mor har hængt dit billede op i hele byen!',
    'Det er musik i mors ører!',
    'Du er den bedste gave, mor har fået!',
    'Kom her, så mor kan kysse dig på kinden!',
  ],
  dreng: ['Du er mors dreng!', 'Mors store dreng, hvor er du god!', 'Sikke en dejlig dreng, mor har!'],
  pige: ['Du er mors lille pige!', 'Mors dygtige pige, hvor er du god!', 'Sikke en dejlig pige, mor har!'],
  far: ['Det er lige far!', 'Far elsker dig!', 'Far er så stolt af dig!', 'Sådan gør man far glad!', 'Nu får far noget i øjet!', 'Far nikker, og det betyder meget!'],
  // Siges, når man når en ny titel (samme rækkefølge som LEVELS fra nr. 2)
  titel: [
    'Tillykke! Nu er du mors lille hjælper!',
    'Tillykke! Nu er du mors solstråle!',
    'Tillykke! Nu er du mors guldklump!',
    'Tillykke! Nu er du mors øjesten!',
    'Mine damer og herrer, giv en stor hånd! Du er mors yndling nummer et!',
  ],
};

/* Titler, man samler mor-point til */
const LEVELS = [
  { at: 0, name: 'Mors lille spire' }, { at: 30, name: 'Mors lille hjælper' }, { at: 75, name: 'Mors solstråle' },
  { at: 130, name: 'Mors guldklump' }, { at: 200, name: 'Mors øjesten' }, { at: 300, name: 'Mors yndling nr. 1' },
];

/* Gode gerninger. max: antal gange pr. dag. every: hvor tit den giver mor-point. day: noget, man selv har gjort uden for appen */
const DEEDS = {
  husk: { text: 'Husk mors dag eller fars dag', points: 20, every: 'year', tab: 'husk' },
  kalender: { text: 'Læg dagen i din kalender', points: 15, every: 'year', tab: 'husk' },
  blomster: { text: 'Find en blomsterhandler', points: 15, every: 'day', tab: 'blomster' },
  sms: { text: 'Send en sød sms til mor', points: 25, every: 'day', max: 3, tab: 'vers' },
  auto: { text: '', points: 25, every: 'once', hidden: true },
  vers: { text: 'Send et vers', points: 15, every: 'day', tab: 'vers' },
  vink: { text: 'Giv familien et vink', points: 10, every: 'day', tab: 'husk' },
  tale: { text: 'Send en talebesked til mor', points: 25, every: 'day', tab: 'husk' },
  like: { text: 'Like mors opslag på Facebook', points: 10, every: 'day', tab: 'husk' },
  fod: { text: 'Husk mors fødselsdag', points: 20, every: 'year', tab: 'husk' },
  taske: { text: 'Læg en tur i tasken', points: 5, every: 'once', tab: 'oplev' },
  tur: { text: 'Inviter på tur', points: 15, every: 'day', tab: 'oplev' },
  ring: { text: 'Jeg har ringet til mor', points: 10, every: 'day', day: true },
  kram: { text: 'Jeg har givet mor et kram', points: 10, every: 'day', day: true },
  hjalp: { text: 'Jeg har hjulpet mor', points: 10, every: 'day', day: true },
  tak: { text: 'Jeg har sagt tak til mor', points: 10, every: 'day', day: true },
};

/* Søde sms'er til mor */
const SMS = [
  'Hej mor ♥ Jeg kom lige til at tænke på dig. Du er den bedste!',
  'Kære mor. Tak for alt det, du gør, uden at nogen ser det. Jeg ser det ♥',
  'Mor, jeg elsker dig. Det var bare det ♥',
  'Hej mor! Ingen laver mad som dig. Hvornår må jeg komme forbi?',
  'Du er min yndlingsmor ♥ Også selv om jeg kun har prøvet én.',
  'Mor, jeg har arvet det bedste fra dig. Resten må være fars ♥',
  'Godnat, mor. Sov godt, og drøm sødt ♥',
  'Godmorgen, mor! Her er et kys til kaffen ♥',
  'Hej mor. I dag brugte jeg et af dine gode råd. Du havde ret. Igen ♥',
  'Mor, hvis der var et VM i mødre, stod du øverst på skamlen ♥',
  'Jeg savner dig, mor. Skal vi drikke en kop kaffe snart?',
  'Tusind roser til dig, mor. Fordi du er dig ♥',
];
