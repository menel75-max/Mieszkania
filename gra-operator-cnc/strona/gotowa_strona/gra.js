/* Automaty Gang - gra przeglądarkowa.
 *
 * Operator biegnie w prawo. Dotknięcie ekranu (spacja / klik) = skok.
 * Skok przed otwartą maszyną zamyka drzwiczki i ją uruchamia (+1 na liczniku).
 * Zderzenie z przeszkodą = stłuczona soczewka (życie). 3 soczewki.
 * Ominięcie otwartej maszyny bez uruchomienia = kara: -1 punkt na liczniku.
 * Pobicie rekordu = 'OPERATOR ROKU KU**A!'.
 * Maszyny i przeszkody pojawiają się losowo, w losowych odstępach.
 * Przeszkoda nigdy nie stoi tam, gdzie operator ląduje po skoku do maszyny
 * (nie może 'wyskoczyć' zza krawędzi ekranu w trakcie skoku).
 * Po ominięciu maszyny kierownik wychyla się zza maszyny przed operatorem
 * (albo zza ominiętej, gdy przed nim nic nie ma) i się drze.
 *
 * Świat ma stałe wymiary 1600 x 900 jednostek, skalowane do ekranu.
 */
'use strict';
(() => {
  const W = 1600, H = 900;
  const FEET_Y = 852;          // linia stóp operatora i przeszkód
  const MACH_BASE_Y = 754;     // linia, na której stoją maszyny
  const S = 0.54;              // skala postaci i przeszkód
  const MK = 0.66;             // skala maszyn
  const GRAV = 3600;
  const JUMP_V = 1420;
  const AIR = 2 * JUMP_V / GRAV;  // czas lotu (s)
  const SPEED0 = 560, SPEED_MAX = 1100, ACCEL = 12;   // tempo: start, max, przyrost na sekundę
  const REACTION = 0.32;         // s na reakcję po wylądowaniu
  const PAUSE = 1.5;             // przerwa na fajkę / kawę (s)
  const CIG_AT = 20, COFFEE_AT = 30;        // po ilu uruchomionych maszynach pojawiają się fajki / kawa
  const NIGHT_AT = 50, SLEEP = 5;           // nocna zmiana: drzemka na materacu (s)
  const WASH = 3;                           // mycie maszyny Karczerem (najwyżej s)
  const SMOKE = 2;                          // palenie (s)
  const DUR = { spodnie: 2.6, final: 99, pali: SMOKE, kawa: PAUSE, myje: WASH, spi: SLEEP, foto: 5, medal: 5, fajrant: 5, oplatek: 5.2, rsp: 99, automat: 99 };
  const COFFEE_MUL = 1.06, COFFEE_CHAIN = 5;  // kawa: +6% tempa, najwyżej 5 pod rząd
  const SPEED_CAP = 1350;                   // twardy limit tempa (żeby dało się grać)
  const SLOW_MUL = 0.85, SLOW_TIME = 5;     // po papierosie: 5 s wolniej o 15%
  const GZ_EVERY = 25, GZ_TIME = 2.8, GZ_FINE = 5;   // Grażyna z BHP: nie częściej niż co 25 maszyn, kara -5
  const FOTO_AT = 50, MEDAL_AT = 100;
  const NICE_TEXTS = ['ŁADNIE DZIŚ WYGLĄDASZ!', 'WZOROWY OPERATOR!', 'OKULARY SĄ? BRAWO!', 'UWAŻAJ NA SIEBIE, ZŁOTKO!',
    'TAK TRZYMAĆ!', 'PRZYNIOSŁAM CI DROŻDZÓWKĘ!', 'ALE TU CZYSTO!'];
  // punkty medalu na obrazkach operatora: [lewa wstążka x,y, prawa x,y, medal x,y]
  // generowane z postac/kotwice.json (python3 postac/generuj.py)
  const MEDAL = {
    stoi: [194, 254, 230, 256, 210, 309], biegnie: [221, 251, 256, 259, 229, 308], biegnie2: [226, 257, 261, 266, 232, 314],
    biegnie3: [231, 264, 266, 274, 235, 321], biegnie4: [226, 257, 261, 266, 232, 314], biegnie5: [221, 251, 256, 259, 229, 308],
    biegnie6: [226, 257, 261, 266, 232, 314], biegnie7: [231, 264, 266, 274, 235, 321], biegnie8: [226, 257, 261, 266, 232, 314],
    skacze: [185, 203, 221, 200, 208, 255], skacze_w: [212, 209, 247, 213, 224, 265], skacze_o: [180, 215, 216, 211, 205, 267],
    laduje: [245, 308, 278, 322, 241, 365], pali: [189, 254, 225, 255, 207, 309], pije: [189, 254, 225, 255, 207, 309],
    myje: [175, 254, 211, 253, 197, 308], spi: [306, 179, 306, 143, 360, 159] };
  const ITEM_S = 0.6, ITEM_Y = 372;         // skala i górna krawędź fant do złapania (tylko w skoku)
  const PHOTO_S = 0.55;
  const GLOW_PAD = 22;           // poświata przeszkód
  const BOSS_TIME = 2.6;         // ile sekund kierownik wystaje zza maszyny
  const LIVES = 3;
  const RUN = ['biegnie', 'biegnie2', 'biegnie3', 'biegnie4', 'biegnie5', 'biegnie6', 'biegnie7', 'biegnie8'];   // 8 klatek biegu
  const runKey = a => RUN[Math.floor(a * 24) % RUN.length];          // ten sam rytm kroku co dawniej, 2x więcej klatek
  const PLAYER_X = 380;
  const COMBO = [[25, 3, 'MASZYNA LUDZKA!'], [10, 2, 'ROZPĘDZONY!']];   // od ilu pod rząd: mnożnik, okrzyk
  const DJ_TIME = 8;
  const comboAt = i => ups.rytm ? [18, 7][i] : COMBO[i][0];   // od ilu maszyn mnożnik (karta RYTM PRACY: wcześniej)
  const AUDIT_TIME = 10, AUDIT_FINE = 3, AUDIT_BONUS = 5;   // audyt ISO
  const POWER_TIME = 3.6;                   // awaria prądu
  const SLIP_MUL = 1.15, SLIP_TIME = 4;     // rozlane chłodziwo
  const LENS_POINTS = 2;                    // złapana soczewka z maszyny
  const SHIFT_LEN = 50;                     // zmiana = 8 h = 50 maszyn (9,6 min na maszynę)
  const SHIFT_MUL = 1.05;                   // każda kolejna zmiana o 5% szybsza
  // głowa operatora na obrazkach postaci (x, y, obrót) - do nakryć głowy z szafki
  const HEADS = {
    stoi: [220.8, 185.8, 8], biegnie: [257.1, 187.7, 16], biegnie2: [259.3, 193.7, 13], biegnie3: [261.4, 200, 10],
    biegnie4: [259.3, 193.7, 13], biegnie5: [257.1, 187.7, 16], biegnie6: [259.3, 193.7, 13], biegnie7: [261.4, 200, 10],
    biegnie8: [259.3, 193.7, 13], skacze: [195.3, 131.9, -6], skacze_w: [232.4, 141.1, 2], skacze_o: [185.9, 144.5, -10],
    laduje: [285.6, 249.2, 20], pali: [213.6, 184.8, 6], pije: [196.3, 185.4, -10], myje: [197.2, 183.8, 4], spi: [236, 161, -90] };
  // szafka: [klucz grafiki, nazwa, warunek, sprawdzenie na najlepszych wynikach]
  const HATS = [['', 'BEZ CZAPKI', '', () => true],
    ['ui/glowa_czapka', 'CZAPKA CNC', 'wynik 30', b => b.score >= 30],
    ['ui/glowa_kask', 'KASK BHP', '50 maszyn na zmianie', b => b.started >= 50],
    ['ui/glowa_gogle', 'GOGLE', 'seria 15 maszyn', b => b.streak >= 15],
    ['ui/glowa_nauszniki', 'NAUSZNIKI', 'seria 25 maszyn', b => b.streak >= 25],
    ['ui/glowa_korona', 'KORONA', 'wynik 200', b => b.score >= 200],
    ['ui/glowa_mikolaj', 'CZAPKA MIKOŁAJA', 'grzeczny w Mikołajki', b => !!b.mikolaj]];
  // reszta szafki (b.total = maszyny uruchomione łącznie we wszystkich grach)
  const SLIPS = [['#fefefe', 'BIAŁE', '', () => true],
    ['#e1302b', 'CZERWONE', 'wynik 50', b => b.score >= 50],
    ['#2f6fd6', 'NIEBIESKIE', '100 maszyn razem', b => b.total >= 100],
    ['#ff7ac8', 'RÓŻOWE', 'seria 10 maszyn', b => b.streak >= 10],
    ['#2a2a2e', 'CZARNE', '300 maszyn razem', b => b.total >= 300],
    ['#f2c230', 'ZŁOTE', 'wynik 150', b => b.score >= 150]];
  const CUPS = [['#fffffd', 'BIAŁY', '', () => true],
    ['#e1302b', 'CZERWONY', 'wynik 40', b => b.score >= 40],
    ['#4cc35a', 'ZIELONY', '150 maszyn razem', b => b.total >= 150],
    ['#2f6fd6', 'NIEBIESKI', 'seria 20 maszyn', b => b.streak >= 20],
    ['#2a2a2e', 'CZARNY', '500 maszyn razem', b => b.total >= 500],
    ['#f2c230', 'ZŁOTY', 'wynik 250', b => b.score >= 250]];
  const STICKERS = [['', 'BEZ NAKLEJKI', '', () => true],
    ['kolo', 'KÓŁKO AG', 'wynik 20', b => b.score >= 20],
    ['pasek', 'AUTOMATY GANG', '50 maszyn razem', b => b.total >= 50],
    ['gwiazda', 'GWIAZDA GANGU', 'seria 12 maszyn', b => b.streak >= 12],
    ['czacha', 'CZACHA GANGU', '200 maszyn razem', b => b.total >= 200],
    ['zlota', 'ZŁOTA AG', 'wynik 120', b => b.score >= 120]];
  const SHIRTS = [['', 'T-SHIRT', '', () => true],
    ['#2c3b6a', 'GRANATOWA', 'przetrwaj mróz bez uderzenia', b => !!b.frost],
    ['#a8322d', 'CZERWONA', 'przetrwaj upał bez uderzenia', b => !!b.heat],
    ['#4a7a3a', 'ZIELONA', '400 maszyn razem', b => b.total >= 400],
    ['#24242a', 'CZARNA GANGU', 'seria 30 maszyn', b => b.streak >= 30],
    ['#e3b21c', 'ŻÓŁTA', 'wynik 180', b => b.score >= 180]];
  // zakładki szafki: [nazwa, lista, klucz w localStorage, opis w powiadomieniu]
  const LOCKER = [['CZAPKI', HATS, 'czapka', 'nowe nakrycie głowy'], ['KLAPKI', SLIPS, 'klapki', 'nowe klapki'],
    ['KUBKI', CUPS, 'kubek', 'nowy kubek'], ['NAKLEJKI', STICKERS, 'naklejka', 'nowa naklejka'], ['BLUZY', SHIRTS, 'bluza', 'nowa bluza']];
  // protokół powypadkowy: co się stało [on, ona]
  const CAUSES = {
    grill: ['wpadł na grill majówkowy (kiełbaski przeżyły)', 'wpadła na grill majówkowy (kiełbaski przeżyły)'],
    basen: ['wskoczył do dmuchanego basenu na hali', 'wskoczyła do dmuchanego basenu na hali'],
    sopel: ['wbiegł głową w sople z klimatyzacji', 'wbiegła głową w sople z klimatyzacji'],
    pajak: ['zderzył się z pająkiem z BHP', 'zderzyła się z pająkiem z BHP'],
    kaluza_poleru: ['poślizgnął się na kałuży poleru', 'poślizgnęła się na kałuży poleru'],
    golab_kontroler: ['wdał się w dyskusję z gołębiem kontrolerem jakości', 'wdała się w dyskusję z gołębiem kontrolerem jakości'],
    slimak_soczewka: ['nadepnął na ślimaka niosącego soczewkę', 'nadepnęła na ślimaka niosącego soczewkę'],
    segregatory_iso: ['potknął się o segregatory ISO', 'potknęła się o segregatory ISO'],
    tasma_nisko: ['potknął się o taśmę rozciągniętą przez wariata z BHP', 'potknęła się o taśmę rozciągniętą przez wariata z BHP'],
    tasma_wysoko: ['wbiegł w taśmę rozciągniętą przez wariata z BHP', 'wbiegła w taśmę rozciągniętą przez wariata z BHP'],
    suwnica: ['wszedł pod ładunek suwnicy', 'weszła pod ładunek suwnicy'],
    mokra_podloga: ['wbiegł na świeżo umytą podłogę, choć sprzątaczka ostrzegała', 'wbiegła na świeżo umytą podłogę, choć sprzątaczka ostrzegała'],
    krzeslo: ['potknął się o krzesło przed budą do kontroli soczewek', 'potknęła się o krzesło przed budą do kontroli soczewek'],
    skrzynka_soczewek: ['wpadł na kolegę niosącego skrzynkę soczewek', 'wpadła na kolegę niosącego skrzynkę soczewek'],
    kabel: ['zaplątał się w zwisające kable 400V', 'zaplątała się w zwisające kable 400V'],
    rura_cieknaca: ['uderzył głową w cieknącą rurę z chłodziwem', 'uderzyła głową w cieknącą rurę z chłodziwem'],
    kubek_kierownika: ['kopnął kubek kierownika (z kawą)', 'kopnęła kubek kierownika (z kawą)'],
    skrzynka: ['zahaczył o skrzynkę z napisem SZKŁO! NIE RZUCAĆ', 'zahaczyła o skrzynkę z napisem SZKŁO! NIE RZUCAĆ'],
    waz_myjacy: ['zaplątał się w wąż z bębna', 'zaplątała się w wąż z bębna'],
    wozek_soczewki: ['został potrącony przez wózek z soczewkami', 'została potrącona przez wózek z soczewkami'],
  };
  const WITNESSES = ['gołąb Zbyszek', 'wariat z BHP', 'Mietek z drugiej zmiany', 'pani Grażyna', 'kierownik (spał)', 'audytor ISO', 'automat z kawą', 'ślimak'];
  const CONCLUSIONS = ['postawić tabliczkę UWAGA PRZESZKODA.', 'przeszkolić wariata z BHP.', 'podnieść normę.', 'kupić drugi kask.',
    'zwolnić gołębia.', 'zwalić winę na Mietka.', 'zorganizować szkolenie z chodzenia.', 'nic nie robić, samo przejdzie.'];                        // po kawie: podwójny skok przez 8 s
  const FAT_MUL = 0.85, FAT_TIME = 6;       // po 3 pączkach: ciężko się biega
  const ENVELOPE_BONUS = 10;
  const VERSION = '026.15.3';
  // Wigilia pracownicza: przez 48 h (do 19.12 7:00) każda zwykła zmiana zaczyna się w marynarce przy wigilijnych stołach, do 100 pkt
  const WIG_END = Date.UTC(2026, 11, 19, 6, 0), WIG_PTS = 100;
  const WIG_SPD = 2.4;                 // ile razy szybciej idą animacje przy stole
  const WT_W = 470, WT_H = 150, WT_SPOT = [0.12, 0.25, 0.38, 0.38];     // stół: szerokość, wysokość, miejsca stuknięć
  const WIG_ON = /[?&]wigilia=1/.test(location.search) || (!/[?&](data|wigilia)=/.test(location.search) && Date.now() < WIG_END);
  const SLIDE_TIME = 0.62, OVER_GAP = 170;  // ślizg; wolne miejsce pod wiszącą przeszkodą
  const OVER_FROM = 10;                     // od ilu maszyn wiszą przeszkody nad przejściem
  const RUSH_TIME = 20, RUSH_N = 8, RUSH_BONUS = 10, RUSH_FINE = 3;   // pilne zlecenie
  const OUTFIT_AT = [200, 400, 600, 850, 1100], MIRROR_AT = 1333;   // kariera: przebieranie i wielkie lustro
  const PREZ_TIME = 16, PREZ_BONUS = 10, PREZ_HIT = 5;                // wizytacja prezesa
  const HUNGRY_JUMP = 0.9;                  // głodny: słabszy skok
  const DUST_TIME = 3.2;                    // chmura pyłu polerskiego
  const APRIL_V = -110;                     // prima aprilis: przeszkody jadą w drugą stronę
  // kalendarz zakładowy (do testów: ?data=RRRR-MM-DD)
  const DATE = (() => { const m = /[?&]data=(\d{4})-(\d\d)-(\d\d)/.exec(location.search || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(); })();
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  }
  const FAT_THU = (() => { const d = easter(DATE.getFullYear()); d.setDate(d.getDate() - 52); return d; })();
  const EASTER = easter(DATE.getFullYear()), DAY0 = new Date(DATE.getFullYear(), DATE.getMonth(), DATE.getDate());
  const daysToEaster = Math.round((EASTER - DAY0) / 864e5);
  const CAL = { xmas: DATE.getMonth() === 11, april: DATE.getMonth() === 3 && DATE.getDate() === 1,
    fat: DATE.getMonth() === FAT_THU.getMonth() && DATE.getDate() === FAT_THU.getDate(),
    easter: daysToEaster >= -1 && daysToEaster <= 7,          // tydzień przed Wielkanocą, święta i lany poniedziałek
    halloween: DATE.getMonth() === 9 };                         // cały październik
  // pozostałe miesiące
  { const m = DATE.getMonth() + 1, d = DATE.getDate();
    CAL.nowyrok = m === 1 && d <= 6;                       // Nowy Rok: fajerwerki, kac
    CAL.walentynki = m === 2 && d >= 10 && d <= 14;        // walentynki: serduszka
    CAL.kobiet = m === 3 && d === 8;                       // Dzień Kobiet: tulipany
    CAL.majowka = m === 5 && d <= 3;                       // majówka: grill, kiełbaski, flagi
    CAL.wakacje = m === 6 && d >= 15;                      // wakacje: basen, lody
    CAL.lato = m === 7 || m === 8;                         // lato: lody, częściej upał
    CAL.grzyby = m === 9;                                  // wrzesień: grzybobranie
    CAL.niepodl = m === 11 && d >= 10 && d <= 12;          // 11 listopada: rogale, flagi
    CAL.andrzejki = m === 11 && d >= 25;                   // andrzejki: wróżba z wosku
    CAL.mikolajki = m === 12 && d === 6;
    CAL.zima = m === 12 || m <= 2;                         // zima: śnieg za oknami
    CAL.choinka = (m === 12 && d >= 18) || (m === 1 && d <= 6);   // choinka na hali
    CAL.wigilia = m === 12 && d >= 22 && d <= 24;          // Wigilia zakładowa: opłatek od prezesa
    CAL.sylwester = m === 12 && d === 31; }                 // Mikołajki: prezenty i rózgi                 // andrzejki: wróżba z wosku
  // fanty sezonowe lecące przez całą zmianę: [grafika, napis, punkty]
  const GIFT = CAL.walentynki ? ['ui/serce', 'SERDUSZKO!', 1] : CAL.kobiet ? ['ui/tulipan', 'TULIPAN!', 1] : CAL.majowka ? ['ui/kielbaska', 'KIEŁBASKA!', 1]
    : (CAL.wakacje || CAL.lato) ? ['ui/lody', 'LODY!', 1] : CAL.grzyby ? ['ui/grzyb', 'PRAWDZIWEK!', 1] : CAL.niepodl ? ['ui/rogal', 'ROGAL!', 1] : null;
  // smakołyk z pączkowego czwartku: na Wielkanoc pisanki, w październiku cukierki
  const TREAT = CAL.easter ? 'ui/jajko' : CAL.halloween ? 'ui/cukierek' : 'ui/paczek';
  const TREAT_TXT = CAL.easter ? ['POLOWANIE NA PISANKI!', 'Polowanie na pisanki! Łapcie jajka!', 'PO JAJKACH']
    : CAL.halloween ? ['CUKIEREK ALBO PSIKUS!', 'Cukierek albo psikus! Łapcie cukierki!', 'PO CUKIERKACH']
    : ['PĄCZKOWY CZWARTEK!', 'Pączkowy czwartek! Łapcie pączki!', 'PO PĄCZKACH'];
  const MIETEK_HAT = CAL.xmas ? 'ui/glowa_mikolaj' : CAL.halloween ? 'ui/glowa_dynia' : CAL.easter ? 'ui/glowa_uszy' : '';
  const buzz = pat => { try { if (navigator.vibrate) navigator.vibrate(pat); } catch (e) { /* */ } };
  // stanowiska wg wyniku; LEGENDA ZAKŁADU to tylko osoba na 1. miejscu tablicy miesięcznej
  const RANKS = [[0, 'PRAKTYKANT'], [25, 'OPERATOR'], [75, 'STARSZY OPERATOR'], [150, 'BRYGADZISTA'], [300, 'MISTRZ POLERKI'], [500, 'KIEROWNIK ZMIANY'], [MIRROR_AT, 'ZWOLNIONY']];
  const LEGEND = 'LEGENDA ZAKŁADU';
  const rankOf = s => RANKS.filter(r => s >= r[0]).pop()[1];
  // kto jest teraz Legendą: lider tablicy miesięcznej (bez sieci - lider tablicy na tym urządzeniu)
  const legendName = () => NET.ok ? (NET.rows.mies[0] && NET.rows.mies[0].s > 0 ? NET.rows.mies[0].n : '') : (board[0] ? String(board[0].n).toUpperCase() : '');
  const rowRank = e => (e.s | 0) >= MIRROR_AT ? 'ZWOLNIONY' : String(e.n).toUpperCase() === legendName() && legendName() ? LEGEND : rankOf(e.s | 0);
  // krótkie komunikaty radiowęzła (czytane w przerwach, kiedy gra stoi)
  const RADIO_TEXTS = [
    'Zebranie na płaskiej! Biegiem!',
    'Kanapki w lodówce są wspólne tylko w teorii.',
    'Okulary nosi się na oczach, nie na czole!',
    'Jutro audyt ISO, pochowajcie szmaty!',
    'Automat z kawą nie wydaje reszty. Ani kawy.',
    'Kontrola ma dziś zły dzień, widzi rysy.',
    'Nie polerujemy soczewek rękawem!',
    'Stołówka poleca: zupa dnia z wczoraj.',
    'Ćwiczenia przeciwpożarowe: jak się zapali.',
    'Prosimy nie karmić wariata z BHP.',
    'Premia kwartalna przesunięta o kwartał. Znowu.',
    'Dział jakości informuje: jakość jest. Gdzieś.',
    'Niebieska włóknina nie do śmietnika!',
    'Misiek nie podwozi ludzi, tylko soczewki.',
    'Kierownik nie prosi, on nakazuje!',
    'Osoby, które zostawiły samochód na drodze pożarowej, wracają do domu autobusem.',
    'Zaginął technolog. Reaguje na imię Zbyszek.',
    'Zgubiłem klucze i już nie kręcę. – Marek',
  ];
  const DUET = [['k', 'TO MÓJ OPERATOR!'], ['g', 'ALE MOJE BHP!'], ['k', 'NORMA SIĘ SAMA NIE ZROBI!'], ['g', 'PROTOKÓŁ PANU WYPISZĘ!']];
  // osiągnięcia: id, nazwa, opis
  const ACH = [
    ['niepalacy', 'NIEPALĄCY', '100 maszyn bez papierosa'],
    ['kofeinista', 'KOFEINISTA', '5 kaw pod rząd'],
    ['spioch', 'ŚPIOCH', '3 drzemki na jednej zmianie'],
    ['przylapany', 'PRZYŁAPANY', 'Grażyna przyłapała cię 3 razy'],
    ['maszyna', 'MASZYNA LUDZKA', '25 maszyn pod rząd'],
    ['lasuch', 'ŁASUCH', '5 pączków na jednej zmianie'],
    ['premia', 'PREMIOWANY', 'złap kopertę z premią'],
    ['zasluzony', 'ZASŁUŻONY', 'zdjęcie od fotografa'],
    ['medal', 'ODZNACZONY', 'medal od kierownika'],
    ['rekord', 'OPERATOR ROKU', 'pobij swój rekord'],
    ['dwiescie', 'STACHANOWIEC', '200 uruchomionych maszyn'],
    ['ambitny', 'AMBITNY', 'zalicz wyzwanie dnia'],
  ];
  // wyzwanie dnia: cel (sprawdzany na bieżąco)
  const GOALS = [
    { txt: 'Włącz 40 maszyn bez palenia', ok: () => started >= 40 && G.cigs === 0, fail: () => G.cigs > 0, prog: () => Math.min(started, 40) + '/40' },
    { txt: 'Włącz 60 maszyn', ok: () => started >= 60, prog: () => Math.min(started, 60) + '/60' },
    { txt: 'Uruchom 20 maszyn pod rząd', ok: () => G.maxStreak >= 20, prog: () => Math.min(streak, 20) + '/20' },
    { txt: 'Dotrwaj do nocnej zmiany bez stłuczenia soczewki', ok: () => passed >= NIGHT_AT && G.lost === 0, fail: () => G.lost > 0, prog: () => Math.min(passed, NIGHT_AT) + '/' + NIGHT_AT },
    { txt: 'Wypij 3 kawy i włącz 50 maszyn', ok: () => coffees >= 3 && started >= 50, prog: () => 'kawy ' + Math.min(coffees, 3) + '/3, maszyny ' + Math.min(started, 50) + '/50' },
    { txt: 'Włącz 80 maszyn i nie daj się przyłapać', ok: () => started >= 80 && G.caught === 0, fail: () => G.caught > 0, prog: () => Math.min(started, 80) + '/80' },
    { txt: 'Zjedz 4 pączki i włącz 70 maszyn', ok: () => G.donuts >= 4 && started >= 70, prog: () => 'pączki ' + Math.min(G.donuts, 4) + '/4, maszyny ' + Math.min(started, 70) + '/70' },
  ];
  // pamięć przeglądarki (może być niedostępna)
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('operatorCNC_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('operatorCNC_' + k, JSON.stringify(v)); } catch (e) { /* */ } },
  };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayNo = () => Math.floor(new Date(today() + 'T12:00:00').getTime() / 864e5);
  // losowość trasy: w wyzwaniu dnia ziarno z daty (ta sama trasa dla wszystkich), inaczej zwykła
  function mulberry32(a) {
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  let lr = Math.random;
  const lrnd = (a, b) => a + lr() * (b - a);
  const lrint = (a, b) => Math.floor(lrnd(a, b + 1));

  // zone: strefa okna maszyny (ułamek szerokości), w której skok ją uruchamia
  // body: lewa/prawa krawędź obudowy w obrazku (plik SVG ma puste marginesy)
  const MACHINES = [
    { id: 'slp120', zone: [0.28, 0.66], body: [0.075, 0.744] },
    { id: 'spm140', zone: [0.18, 0.82], body: [0.16, 0.84] },
    { id: 'sm80',   zone: [0.36, 0.70], body: [0.085, 0.847] },
  ];
  // hitbox przeszkód: [x0, x1, góra] jako ułamki obrazka; ground = gdzie stoi
  const OBSTACLES = [
    { id: 'kaluza_poleru',    hb: [0.52, 0.93, 0.18], ground: 0.90 },
    { id: 'golab_kontroler',  hb: [0.12, 0.88, 0.20], ground: 0.97 },
    { id: 'slimak_soczewka',  hb: [0.08, 0.76, 0.12], ground: 0.95 },
    { id: 'segregatory_iso',  hb: [0.12, 0.90, 0.22], ground: 0.98 },
    { id: 'kubek_kierownika', hb: [0.16, 0.80, 0.26], ground: 0.90 },
    { id: 'skrzynka',         hb: [0.09, 0.93, 0.12], ground: 0.95 },
    { id: 'waz_myjacy',       hb: [0.16, 0.96, 0.90], ground: 0.975, wall: 0.52, weight: 0.6 },   // bęben na ścianie, wąż na podłodze
    // wariat z BHP rozciąga taśmę w poprzek hali: nisko = przeskocz, wysoko = ślizg pod spodem
    { id: 'tasma_nisko',      hb: [0, 1, 0], tape: 'nisko', weight: 0.6 },
    { id: 'tasma_wysoko',     hb: [0, 1, 0, 1], tape: 'wysoko', over: true, weight: 0.9 },
    // wiszą nad przejściem (hb[3]: dół przeszkody) - tylko ślizg; stems: łańcuch / kable / rura do sufitu
    { id: 'suwnica',          hb: [0.12, 0.88, 0, 0.98], over: true, weight: 0.8, stems: [[0.5, 'chain']] },
    { id: 'kabel',            hb: [0.10, 0.90, 0, 0.84], over: true, weight: 0.8, stems: [[0.107, 'cable'], [0.893, 'cable']] },
    { id: 'rura_cieknaca',    hb: [0.14, 0.96, 0, 0.86], over: true, weight: 0.8, stems: [[0.24, 'pipe']] },
    { id: 'pajak',            hb: [0.18, 0.82, 0, 0.97], over: true, spooky: true, stems: [[0.5, 'thread']] },     // tylko w październiku
    { id: 'grill',            hb: [0.06, 0.94, 0.24], ground: 0.98, season: 'majowka' },      // tylko na majówkę
    { id: 'basen',            hb: [0.04, 0.96, 0.32], ground: 0.97, season: 'wakacje' },      // tylko w wakacje
    { id: 'sopel',            hb: [0.03, 0.97, 0, 0.94], over: true, frost: true, stems: [[0.5, 'pipe']] },      // tylko w mrozie
    { id: 'krzeslo',          hb: [0.10, 0.94, 0.40], ground: 0.975, weight: 0 },   // tylko przed budą do kontroli soczewek
    { id: 'wozek_soczewki',   hb: [0.06, 0.94, 0.12], ground: 0.97, weight: 0, move: 190 },   // sam jedzie na operatora
  ];
  const CART = OBSTACLES.find(o => o.move);
  // przeszkody na podłodze rysujemy większe (lepiej widać); wiszące i taśma bez zmian (ślizg pod spodem)
  const OBS_K = 1.2, OBS_OWN = { golab_kontroler: 1, slimak_soczewka: 1, waz_myjacy: 1.02 };   // gołąb, ślimak: dawny rozmiar; wąż: o 15% mniejszy
  const obsK = d => d.over || d.tape ? S : S * (OBS_OWN[d.id] || OBS_K);
  // klimatyzacja: mróz albo upał (ktoś dorwał pilota)
  let klima = null;
  const KLIMA_TIME = 10, HEAT_MUL = 0.85, GOO_MUL = 0.7, COOL_TIME = 5, DOZE_TIME = 1.6, DOZE_MUL = 0.12;
  const KLIMA_LINES = { zimno: 'Maciek włączył chłodzenie.', goraco: 'Iwona znowu grzeje.' };
  const cold = () => !!klima && klima.kind === 'zimno' && klima.t < KLIMA_TIME;
  const hot = () => !!klima && klima.kind === 'goraco' && klima.t < KLIMA_TIME;
  const wx0 = m => m.x + (m.def.zone[0] + m.def.zone[1]) / 2 * m.w;
  const wt = o => o.season ? (CAL[o.season] ? 1.3 : 0) : o.spooky ? (CAL.halloween ? 1.2 : 0) : o.frost ? (cold() && klima.t < KLIMA_TIME - 1.5 ? 3 : 0) : o.weight === undefined ? 1 : o.weight;
  const OBS_WEIGHT = OBSTACLES.reduce((a, o) => a + wt(o), 0);
  function pickObstacle() {
    const ok = OBSTACLES.filter(o => wt(o) > 0 && (passed >= OVER_FROM || !o.over));
    let r = lr() * ok.reduce((a, o) => a + wt(o), 0);
    for (const o of ok) { r -= wt(o); if (r <= 0) return o; }
    return ok[0];
  }
  const HIT_TEXTS = ['AUĆ!', 'NO ŻESZ...', 'KTO TO TU POSTAWIŁ?!', 'MOJE KOLANO!', 'ZNOWU?!'];
  const START_TEXTS = ['CHODZI!', 'JEDZIE!', 'POLERUJE!', 'JAZDA!'];
  const MISS_TEXTS = ['MASZYNA STOI!', 'PRZESTÓJ!', 'ZAPAMIĘTAM!', 'A KTO TO WŁĄCZY?!'];
  const RECORD_TEXT = 'OPERATOR ROKU KU**A!';
  const DEATH_SHAKE = 3;        // sekundy trzęsienia po utracie ostatniej soczewki
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => Math.floor(rnd(a, b + 1));

  const cv = document.getElementById('gra');
  const ctx = cv.getContext('2d');
  let Q = 1, OX = 0, OY = 0;   // skala i przesunięcie (letterbox)

  // ------------------------------------------------------------ grafiki
  const IMG = {};
  const cache = new Map();

  function loadAssets() {
    const entries = Object.entries(window.ZASOBY || {});
    return Promise.all(entries.map(([key, svg]) => new Promise((res, rej) => {
      const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
      const img = new Image();
      img.onload = () => { IMG[key] = { img, w: +vb[1], h: +vb[2] }; res(); };
      img.onerror = () => rej(new Error('Nie wczytano ' + key));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    })));
  }

  // rasteryzacja SVG do bitmapy w docelowym rozmiarze (szybkie rysowanie na telefonie)
  function sprite(key, k) {
    const ck = key + '@' + k;
    let c = cache.get(ck);
    if (!c) {
      const a = IMG[key];
      c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(a.w * k * Q));
      c.height = Math.max(1, Math.round(a.h * k * Q));
      c.getContext('2d').drawImage(a.img, 0, 0, c.width, c.height);
      cache.set(ck, c);
    }
    return c;
  }

  // wersja grafiki z podmienionymi kolorami (klapki, kubek z szafki) - wczytywana w tle przy pierwszym użyciu
  const VARS = {};
  function recolor(key, pairs) {
    if (!pairs.length) return key;
    const vk = key + '|' + pairs.map(p => p[1]).join(',');
    if (IMG[vk]) return vk;
    if (!VARS[vk] && window.ZASOBY && ZASOBY[key] && IMG[key]) {
      VARS[vk] = 1;
      let svg = ZASOBY[key]; for (const [a, b] of pairs) svg = svg.split(a).join(b);
      const img = new Image(), a = IMG[key];
      img.onload = () => { IMG[vk] = { img, w: a.w, h: a.h }; };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return key;
  }
  const wearOk = (tab, i) => { const it = LOCKER[tab][1][i]; return !!it && it[3](bestEver); };
  const wearing = tab => wear[tab] && wearOk(tab, wear[tab]) ? wear[tab] : 0;
  const cupKey = (key, i) => { const c = i === undefined ? wearing(2) : i; return recolor(key || 'ui/kawa', c ? [['#fffffd', CUPS[c][0]]] : []); };
  // bluza: wybrana z szafki; w mrozie każdy zakłada (granatową, jeśli nie ma swojej)
  const shirtNow = () => { const b = wearing(4); return b || (klima && klima.kind === 'zimno' && klimaK > 0.35 ? 1 : 0); };
  function dressed(key) {
    const pairs = [], sl = wearing(1), c = wearing(2), sh = shirtNow();
    if (sh) pairs.push(['#f7f6f0', SHIRTS[sh][0]], ['<g opacity="0" data-bluza="1">', '<g opacity="1" data-bluza="1">'], ['#2c3b6a', SHIRTS[sh][0]]);
    if (klima && klima.kind === 'goraco' && klimaK > 0.4) pairs.push(['#f0b98f', '#f59d84']);      // czerwony z gorąca
    if (sl) pairs.push(['#fefefe', SLIPS[sl][0]]);
    if (c && /pije$/.test(key)) pairs.push(['#fffffd', CUPS[c][0]]);
    return recolor(key, pairs);
  }
  // naklejka gangu (na piersi operatora albo w szafce), r = promień w pikselach świata
  function drawSticker(kind, x, y, r, c) {
    c = c || ctx; if (!kind) return;
    c.save(); c.translate(x, y); c.rotate(-0.18); c.lineJoin = 'round'; c.lineWidth = Math.max(2, r * 0.14); c.strokeStyle = '#1b1714';
    const label = (str, size, col) => { c.font = '900 ' + size + 'px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(str, 0, size * 0.06); };
    if (kind === 'pasek') {
      c.fillStyle = '#e1302b'; c.beginPath(); c.rect(-r * 1.5, -r * 0.55, r * 3, r * 1.1); c.fill(); c.stroke();
      c.fillStyle = '#ffffff'; c.fillRect(-r * 1.4, -r * 0.46, r * 2.8, r * 0.16); c.fillRect(-r * 1.4, r * 0.3, r * 2.8, r * 0.16);
      c.font = '900 ' + (r * 0.42) + 'px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff';
      c.fillText('AUTOMATY GANG', 0, 0, r * 2.8);
    } else if (kind === 'gwiazda') {
      c.fillStyle = '#e35bd8'; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.5 : r * 1.1; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.stroke(); label('AG', r * 0.62, '#ffffff');
    } else if (kind === 'czacha') {
      c.fillStyle = '#1b1714'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#f4ecd8'; c.beginPath(); c.arc(0, -r * 0.12, r * 0.6, 0, Math.PI * 2); c.fill(); c.fillRect(-r * 0.32, r * 0.2, r * 0.64, r * 0.42);
      c.fillStyle = '#1b1714'; c.beginPath(); c.arc(-r * 0.24, -r * 0.12, r * 0.16, 0, Math.PI * 2); c.arc(r * 0.24, -r * 0.12, r * 0.16, 0, Math.PI * 2); c.fill();
      c.fillRect(-r * 0.04, r * 0.3, r * 0.08, r * 0.3);
    } else {         // kolo / zlota
      const gold = kind === 'zlota';
      c.fillStyle = gold ? '#f2c230' : '#ffd84a'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = gold ? '#b8860b' : '#1b1714'; c.lineWidth = Math.max(1, r * 0.07); c.beginPath(); c.arc(0, 0, r * 0.78, 0, Math.PI * 2); c.stroke();
      label('AG', r * 0.85, gold ? '#8a5a00' : '#1b1714');
      if (gold) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.45, r * 0.22, r * 0.1, -0.7, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  }
  // bluza / t-shirt w szafce
  function drawShirtIcon(cx, cy, col, long) {
    ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
    const sl = long ? 38 : 16;
    ctx.beginPath(); ctx.moveTo(-14, -32); ctx.quadraticCurveTo(0, -22, 14, -32); ctx.lineTo(30, -26);
    ctx.lineTo(30 + sl * 0.5, -26 + sl); ctx.lineTo(22 + sl * 0.3, -20 + sl); ctx.lineTo(24, -14);
    ctx.lineTo(24, 34); ctx.lineTo(-24, 34); ctx.lineTo(-24, -14); ctx.lineTo(-22 - sl * 0.3, -20 + sl); ctx.lineTo(-30 - sl * 0.5, -26 + sl);
    ctx.lineTo(-30, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (long) { ctx.beginPath(); ctx.moveTo(-6, -27); ctx.lineTo(-6, 4); ctx.moveTo(6, -27); ctx.lineTo(6, 4); ctx.stroke();
      ctx.strokeRect(-14, 10, 28, 14); }
    ctx.restore();
  }
  // klapki w szafce: para klapek w danym kolorze
  function drawSlipIcon(cx, cy, col) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-20, 6], [18, -4]]) {
      ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(-0.25);
      ctx.fillStyle = '#4a4440'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.lineWidth = 4; ctx.beginPath();          // szeroki pasek klapka
      ctx.moveTo(-19, -18); ctx.quadraticCurveTo(0, -30, 19, -18); ctx.lineTo(18, 2); ctx.quadraticCurveTo(0, -8, -18, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // sama poświata (miękki żółty blask) wokół sprite'a - liczona raz, potem tylko rysowana
  // graffiti "AUTOMATY GANG" na ścianie (sprej z zaciekami), rysowane raz do bufora
  const GRAF_W = 560, GRAF_H = 170;
  const GRAF_COL = [['#5a4a3e', '#2b221c'], ['#1b1714', '#d6312b'], ['#2f5fa8', '#1b1714']];
  function graffiti(v) {
    const ck = 'graffiti@' + v;
    let c = cache.get(ck);
    if (!c) {
      const [fill, edge] = GRAF_COL[v % GRAF_COL.length];
      c = document.createElement('canvas'); c.width = GRAF_W * Q; c.height = GRAF_H * Q;
      const g = c.getContext('2d'); g.scale(Q, Q);
      let seed = 7 + v * 31; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.font = '900 78px Impact, "Arial Black", "Arial Narrow", sans-serif'; g.textBaseline = 'alphabetic';
      const word = 'AUTOMATY GANG', tw = g.measureText(word).width, sx = Math.min(1, (GRAF_W - 30) / tw);
      // litery stawiane po kolei, lekko rozjechane jak malowane z ręki
      let x = (GRAF_W - tw * sx) / 2;
      const chars = [];
      for (const ch of word) { const w = g.measureText(ch).width * sx; chars.push([ch, x, 98 + (r() - 0.5) * 10, (r() - 0.5) * 0.12]); x += w; }
      const each = f => { for (const [ch, cx, cy, rot] of chars) { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sx, 1); f(ch); g.restore(); } };
      // mgiełka spreju (rozmyte brzegi)
      g.shadowColor = fill; g.shadowBlur = 9; g.globalAlpha = 0.55; g.fillStyle = fill;
      each(ch => g.fillText(ch, 0, 0));
      g.shadowBlur = 0; g.globalAlpha = 1;
      // obrys i wypełnienie
      g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = edge; each(ch => g.strokeText(ch, 0, 0));
      g.fillStyle = fill; each(ch => g.fillText(ch, 0, 0));
      // zacieki farby
      g.strokeStyle = fill; g.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const dx = 30 + r() * (GRAF_W - 60), y0 = 88 + r() * 10, len = 12 + r() * 52, wd = 2 + r() * 3;
        g.lineWidth = wd; g.globalAlpha = 0.85;
        g.beginPath(); g.moveTo(dx, y0); g.lineTo(dx + (r() - 0.5) * 3, y0 + len); g.stroke();
        g.beginPath(); g.arc(dx, y0 + len, wd * 0.9, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
      }
      // drobinki farby
      for (let i = 0; i < 140; i++) { g.globalAlpha = 0.25 + r() * 0.4; g.fillStyle = fill; g.fillRect(10 + r() * (GRAF_W - 20), 20 + r() * 110, 1.6, 1.6); }
      g.globalAlpha = 1;
      cache.set(ck, c);
    }
    return c;
  }

  // rudy operator na podeście na kółkach maluje napis od lewej do prawej (napis odsłania się za dyszą)
  const GRAF_PAINT = 5, MAL_K = S * 0.86;
  function drawGraffitiPainter(ph, t) {
    const p = ph.p == null ? 1 : ph.p, x0 = 15, edge = x0 + p * (GRAF_W - 2 * x0);
    const painting = p > 0 && p < 1;
    const wob = painting ? Math.sin(t * 9) * 22 : 0;                 // ręka ze sprejem chodzi góra-dół po literach
    ctx.save(); ctx.translate(ph.x + GRAF_W / 2, ph.y); ctx.rotate(ph.rot * Math.PI / 180); ctx.globalAlpha = 0.88;
    if (p < 1) { ctx.beginPath(); ctx.rect(-GRAF_W / 2, -GRAF_H / 2 - 40, edge, GRAF_H + 120); ctx.clip(); }
    if (p > 0) ctx.drawImage(graffiti(ph.v), -GRAF_W / 2, -GRAF_H / 2, GRAF_W, GRAF_H);
    ctx.restore();
    // podest: blat na wysokości stóp, rurki, kółka na podłodze
    const nx = ph.x + edge - 14, nzY = ph.y - 10 + wob * 0.6;          // dysza puszki
    const fx = nx - (325 - 205) * MAL_K, fy = ph.y + 222;               // stopy malarza
    const px0 = fx - 90, px1 = fx + 70, fl = 748;
    ctx.save(); ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse((px0 + px1) / 2, fl + 4, 100, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 9;
    ctx.beginPath(); for (const xx of [px0 + 10, px1 - 10]) { ctx.moveTo(xx, fy + 8); ctx.lineTo(xx, fl - 12); } ctx.moveTo(px0 + 10, fy + 8); ctx.lineTo(px1 - 10, fl - 14); ctx.stroke();
    ctx.strokeStyle = '#3f6fb5'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#9aa0a6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.rect(px0, fy - 2, px1 - px0, 14); ctx.fill(); ctx.stroke();
    for (const xx of [px0 + 10, px1 - 10]) { ctx.fillStyle = '#2b2622'; ctx.beginPath(); ctx.arc(xx, fl - 6, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.arc(xx, fl - 6, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    // malarz (klatki: ręka ze sprejem w górze / niżej)
    const fr = painting && Math.floor(t * 4) % 2;
    const a = IMG['postac/malarz1'];
    ctx.drawImage(sprite(fr ? 'postac/malarz2' : 'postac/malarz1', MAL_K), fx - 205 * MAL_K, fy - 590 * MAL_K + wob * 0.25, a.w * MAL_K, a.h * MAL_K);
    // mgiełka farby z dyszy na ścianę
    if (painting) {
      const col = GRAF_COL[ph.v % GRAF_COL.length][0];
      ctx.save(); ctx.fillStyle = col;
      for (let i = 0; i < 14; i++) {
        const q = (t * 3.2 + i / 14) % 1, ang = (i * 0.618) % 1 - 0.5;
        ctx.globalAlpha = 0.6 * (1 - q);
        ctx.beginPath(); ctx.arc(nx + 6 + q * 34, nzY + wob * 0.4 + ang * q * 46, 2 + q * 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function glow(key, k, col) {
    const ck = key + '@' + k + '@glow' + (col || '');
    let c = cache.get(ck);
    if (!c) {
      const a = IMG[key], src = sprite(key, k), pad = GLOW_PAD * Q, off = 10000;
      c = document.createElement('canvas');
      c.width = src.width + pad * 2; c.height = src.height + pad * 2;
      const g = c.getContext('2d');
      g.shadowColor = col || 'rgba(255, 214, 64, 1)'; g.shadowBlur = pad * 0.7; g.shadowOffsetX = off;
      for (let i = 0; i < 2; i++) g.drawImage(src, pad - off, pad);
      cache.set(ck, c);
    }
    return c;
  }

  function draw(key, x, y, k, alpha) {
    const a = IMG[key];
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.drawImage(sprite(key, k), x, y, a.w * k, a.h * k);
    if (alpha !== undefined) ctx.globalAlpha = 1;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(innerWidth * dpr);
    cv.height = Math.round(innerHeight * dpr);
    Q = Math.min(cv.width / W, cv.height / H);
    OX = (cv.width - W * Q) / 2;
    OY = (cv.height - H * Q) / 2;
    cache.clear();
  }

  // ------------------------------------------------------------ dźwięk
  let AC = null;
  function audio() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(type, f0, f1, dur, vol) {
    const ac = AC; if (!ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    const ac = AC; if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; src.buffer = buf; g.gain.value = vol;
    src.connect(f).connect(g).connect(ac.destination); src.start();
    return src;
  }
  // szum lanej wody (pętla) - zwraca funkcję, która go wycisza
  function waterSound(vol) {
    const ac = AC; if (!ac) return () => {};
    const len = ac.sampleRate, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; src.loop = true;
    f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.6;
    f2.type = 'peaking'; f2.frequency.value = 400; f2.gain.value = 8;
    const t = ac.currentTime;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.32, t + 0.15);
    // bulgotanie: lekka modulacja głośności
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 7; lg.gain.value = 0.08; lfo.connect(lg).connect(g.gain); lfo.start();
    src.connect(f).connect(f2).connect(g).connect(ac.destination); src.start();
    return () => { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value || 0.3, n);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.2); src.stop(n + 0.25); lfo.stop(n + 0.25); };
  }
  function snore() {
    const ac = AC; if (!ac) return;
    // wdech: chrapliwe "chrrr"
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), m = ac.createOscillator(), mg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + 0.8);
    m.frequency.value = 28; mg.gain.value = 0.05; m.connect(mg).connect(g.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 0.85);
    o.connect(g).connect(ac.destination); o.start(t); m.start(t); o.stop(t + 0.9); m.stop(t + 0.9);
    noise(0.8, 0.12, 500);
    // wydech: "fiuuu"
    setTimeout(() => tone('sine', 700, 380, 0.5, 0.03), 950);
  }

  // ------------------------------------------------------------ melodyjka (cichutka, w pętli)
  let musicOn = true, musicGain = null, nextNoteT = 0, step = 0;
  try { musicOn = localStorage.getItem('operatorCNC_muzyka') !== '0'; } catch (e) { /* */ }
  const MEL = [72, 76, 79, 76, 74, 77, 79, 77,  76, 79, 84, 79, 77, 74, 72, 0,
               72, 76, 79, 76, 74, 77, 81, 77,  79, 77, 76, 74, 72, 0, 72, 0];
  const BASS = [48, 55, 48, 55, 53, 60, 53, 60, 48, 55, 48, 55, 43, 50, 48, 0];   // ćwierćnuty
  const STEP = 0.2;                       // ósemka (s)
  // muzyka gangu: szybszy, zadziorny motyw - gra, dopóki seria trzyma się od GANG_AT maszyn
  const GANG_AT = 25, STEP2 = 0.135;
  const MEL2 = [69, 0, 72, 69, 76, 0, 74, 72,  69, 0, 72, 74, 76, 79, 76, 74,
                69, 0, 72, 69, 76, 0, 79, 81,  79, 76, 74, 72, 74, 0, 76, 0];
  const BASS2 = [45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41, 43, 43, 55, 47];
  let gangOn = false;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function note(n, t, dur, type, vol) {
    const ac = AC, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = hz(n);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(musicGain); o.start(t); o.stop(t + dur + 0.02);
  }
  setInterval(() => {
    const ac = AC; if (!ac || ac.state !== 'running') return;
    if (!musicGain) { musicGain = ac.createGain(); musicGain.connect(ac.destination); }
    musicGain.gain.value = musicOn ? 1.15 : 0;          // +15%
    titleAudio(ac);
    const playing = (state === 'title' && titleSnd) || state === 'play' && !paused && !power && !(pauseT > 0 && (pauseKind === 'spi' || pauseKind === 'foto' || pauseKind === 'medal' || pauseKind === 'fajrant'));
    ambience(ac, musicOn && state === 'play' && !paused && !power && !(pauseT > 0 && pauseKind === 'spi'));
    if (!playing) { nextNoteT = ac.currentTime + 0.1; return; }
    const gang = streak >= GANG_AT || state === 'title';
    if (gang !== gangOn) { gangOn = gang; step = 0; }
    while (gang && nextNoteT < ac.currentTime + 0.25) {
      const m = MEL2[step % 32];
      if (m) note(m, nextNoteT, STEP2 * 0.8, 'sawtooth', 0.022);
      if (m && step % 4 === 0) note(m - 12, nextNoteT, STEP2 * 0.8, 'triangle', 0.03);
      if (step % 2 === 0) { const b = BASS2[(step / 2) % 16]; note(b, nextNoteT, STEP2 * 1.5, 'square', 0.022); }
      if (step % 4 === 0) note(33, nextNoteT, 0.12, 'sine', 0.09);              // bęben
      if (step % 8 === 4) note(62, nextNoteT, 0.06, 'square', 0.02);            // werbel
      if (step % 2 === 1) note(100, nextNoteT, 0.025, 'square', 0.006);         // hi-hat
      nextNoteT += STEP2; step++;
    }
    while (!gang && nextNoteT < ac.currentTime + 0.25) {
      const m = MEL[step % 32];
      if (m) note(m, nextNoteT, STEP * 0.9, 'triangle', 0.045);
      if (step % 2 === 0) { const b = BASS[(step / 2) % 16]; if (b) note(b, nextNoteT, STEP * 1.6, 'square', 0.018); }
      if (step % 4 === 2) note(96, nextNoteT, 0.03, 'square', 0.006);   // cyk-cyk
      nextNoteT += STEP; step++;
    }
  }, 50);
  // ekran tytułowy: woda z węża i wózek z soczewkami (turkot kółek, brzęk szkła)
  let titleWater = null, cartNext = 0;
  function titleAudio(ac) {
    const on = state === 'title' && titleSnd && musicOn;
    if (on && !titleWater) titleWater = waterSound(0.07);
    if (!on && titleWater) { titleWater(); titleWater = null; }
    if (!on) return;
    const cyc = clock % 13;
    if (cyc < 4.5 && ac.currentTime > cartNext) {
      const near = 1 - Math.abs(cyc / 4.5 - 0.45) * 1.4;           // najgłośniej na środku ekranu
      const v = Math.max(0.15, near);
      cartNext = ac.currentTime + 0.06;
      noise(0.07, 0.09 * v, rnd(250, 450));                         // turkot kółek po betonie
      if (Math.random() < 0.35) tone('triangle', rnd(2600, 3800), rnd(2200, 3200), 0.08, 0.03 * v);   // brzęk soczewek
      if (Math.random() < 0.06) tone('sine', 5200, 5100, 0.2, 0.012 * v);
    }
  }
  // odgłosy hali: buczenie maszyn, syk sprężonego powietrza, brzęk
  let amb = null, nextAmb = 0;
  function ambience(ac, on) {
    if (!amb) {
      const g = ac.createGain(), lp = ac.createBiquadFilter(), o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
      lp.type = 'lowpass'; lp.frequency.value = 220;
      o1.type = 'sawtooth'; o1.frequency.value = 50; o2.type = 'sine'; o2.frequency.value = 100; o3.type = 'sawtooth'; o3.frequency.value = 75.5;
      const g3 = ac.createGain(); g3.gain.value = 0.35;
      o1.connect(lp); o2.connect(lp); o3.connect(g3).connect(lp); lp.connect(g).connect(ac.destination);
      g.gain.value = 0; o1.start(); o2.start(); o3.start();
      amb = g;
    }
    amb.gain.setTargetAtTime(on ? 0.035 : 0, ac.currentTime, 0.4);
    if (!on) { nextAmb = ac.currentTime + rnd(2, 5); return; }
    if (ac.currentTime > nextAmb) {
      nextAmb = ac.currentTime + rnd(3, 8);
      const r = Math.random();
      if (r < 0.5) {                      // pssssst - sprężone powietrze
        const src = noise(rnd(0.4, 0.9), 0.045, 5500); if (src) src.playbackRate.value = 1.3;
      } else if (r < 0.8) {               // brzęk metalu gdzieś w hali
        tone('triangle', 1250, 1150, 0.25, 0.018); tone('sine', 2630, 2500, 0.35, 0.01);
      } else {                            // pneumatyka: dwa krótkie syknięcia
        noise(0.12, 0.05, 4200); setTimeout(() => noise(0.18, 0.05, 3800), 180);
      }
    }
  }
  // podniosła fanfara (przez kanał muzyki - wycisza ją też głośnik)
  function fanfare(big) {
    const ac = AC; if (!ac || !musicGain) return;
    const t0 = ac.currentTime + 0.05;
    const mel = big ? [[67, 0, 0.18], [72, 0.2, 0.18], [76, 0.4, 0.18], [79, 0.6, 0.5], [76, 1.15, 0.18], [79, 1.35, 0.18],
      [84, 1.55, 1.1], [83, 2.8, 0.25], [84, 3.1, 1.2]]
      : [[72, 0, 0.14], [76, 0.15, 0.14], [79, 0.3, 0.14], [84, 0.45, 0.5], [79, 1.0, 0.16], [84, 1.2, 0.9]];
    for (const [n, d, l] of mel) { note(n, t0 + d, l, 'square', 0.04); note(n - 12, t0 + d, l, 'triangle', 0.05); }
    const ch = big ? [[48, 0], [53, 1.15], [55, 2.2], [48, 3.1]] : [[48, 0], [55, 1.0]];
    for (const [n, d] of ch) for (const iv of [0, 4, 7]) note(n + iv, t0 + d, 1.0, 'triangle', 0.025);
  }
  function toggleMusic() { musicOn = !musicOn; if (!musicOn && window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* */ } try { localStorage.setItem('operatorCNC_muzyka', musicOn ? '1' : '0'); } catch (e) { /* */ } }

  const sfx = {
    jump: () => tone('square', 220, 520, 0.16, 0.06),
    machine: () => { tone('sawtooth', 70, 140, 0.5, 0.07); noise(0.45, 0.25, 2500); tone('sine', 880, 880, 0.12, 0.05); },
    hit: () => { noise(0.25, 0.5, 4000); tone('triangle', 1800, 300, 0.2, 0.08); },
    over: () => { tone('square', 400, 90, 0.9, 0.07); },
    miss: () => { tone('square', 200, 120, 0.25, 0.06); },
    whistle: () => {                // gwizd "fiu-fiuuu"
      const v = 0.1125;             // +25%
      tone('sine', 900, 2300, 0.2, v);
      setTimeout(() => { tone('sine', 1000, 2700, 0.16, v); setTimeout(() => tone('sine', 2700, 700, 0.42, v), 160); }, 300);
    },
    coffee: () => { noise(0.35, 0.3, 700); tone('sine', 300, 180, 0.12, 0.08); setTimeout(() => tone('sine', 300, 160, 0.12, 0.08), 260); },
    exhale: () => noise(0.7, 0.35, 900),
    throwCup: () => tone('triangle', 500, 1400, 0.2, 0.06),
    flash: () => { noise(0.07, 0.7, 5000); tone('square', 1800, 900, 0.05, 0.05); },
    flashCharge: () => tone('sine', 2500, 7000, 0.45, 0.025),
    busted: () => { tone('sawtooth', 220, 210, 0.5, 0.08); setTimeout(() => tone('sawtooth', 165, 160, 0.7, 0.08), 450); noise(0.3, 0.3, 1200); },
    pat: () => { noise(0.06, 0.5, 900); setTimeout(() => noise(0.06, 0.5, 900), 220); },
    medal: () => { [1568, 2093, 2637].forEach((f, i) => setTimeout(() => tone('sine', f, f, 0.5, 0.05), i * 90)); },
    turbo: () => { [392, 523, 784].forEach((f, i) => setTimeout(() => tone('sawtooth', f, f * 1.5, 0.14, 0.05), i * 80)); },
    chime: () => { [[784, 0], [622, 0.45], [523, 0.9]].forEach(([f, d]) => setTimeout(() => { tone('sine', f, f, 0.9, 0.06); tone('sine', f * 2, f * 2, 0.5, 0.012); }, d * 1000)); },
    djump: () => tone('square', 400, 900, 0.14, 0.05),
    munch: () => { noise(0.08, 0.35, 700); setTimeout(() => noise(0.08, 0.3, 600), 120); },
    coin: () => { [988, 1319, 1976].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.12, 0.05), i * 70)); },
    rattle: () => { for (let i = 0; i < 6; i++) setTimeout(() => tone('triangle', rnd(2400, 3600), rnd(2000, 3000), 0.06, 0.03), i * 90 + rnd(0, 40)); },
    glass: () => { noise(0.3, 0.5, 6000); [3200, 4100, 2700].forEach((f, i) => setTimeout(() => tone('triangle', f, f * 0.8, 0.18, 0.05), i * 60)); },
    splash: () => { noise(0.4, 0.35, 900); tone('sine', 500, 200, 0.25, 0.04); },
    powerDown: () => { tone('sawtooth', 220, 30, 1.1, 0.07); noise(0.15, 0.4, 3000); },
    powerUp: () => { tone('sawtooth', 40, 240, 0.7, 0.05); setTimeout(() => tone('square', 120, 120, 0.06, 0.04), 700); },
    siren: () => { const ac = AC; if (!ac) return;              // syrena fajrantu: zawodzenie góra-dół
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(300, t);
      for (let i = 0; i < 3; i++) { o.frequency.linearRampToValueAtTime(820, t + i * 1.3 + 0.65); o.frequency.linearRampToValueAtTime(300, t + i * 1.3 + 1.3); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.3); g.gain.setValueAtTime(0.06, t + 3.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.95);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      o.connect(f).connect(g).connect(ac.destination); o.start(t); o.stop(t + 4); },
    typing: () => { noise(0.03, 0.25, 2500); tone('square', 180, 120, 0.02, 0.02); },
    combo: () => { [523, 784, 1047, 1568].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.1, 0.05), i * 60)); },
    ach: () => { [659, 880, 1175].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.25, 0.07), i * 100)); },
    record: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.16, 0.06), i * 110)); },
    slide: () => { noise(0.35, 0.3, 1500); tone('sine', 300, 160, 0.2, 0.03); },
    alarm: () => { for (let i = 0; i < 3; i++) setTimeout(() => tone('square', 1320, 1320, 0.12, 0.045), i * 220); },
    spray: () => {                  // "psssst" puszki ze sprejem: płaski szum z szybkim wejściem i wygaszeniem
      const ac = AC; if (!ac) return;
      const d = rnd(0.35, 0.75), len = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
      f.type = 'highpass'; f.frequency.value = rnd(3800, 5200); src.buffer = buf;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.03); g.gain.setValueAtTime(0.11, t + d - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f).connect(g).connect(ac.destination); src.start(t);
    },
    boom: () => { noise(0.9, 0.7, 400); tone('sine', 90, 40, 0.8, 0.12); },
  };

  // ------------------------------------------------------------ stan gry
  let state = 'splash';         // splash (zdjęcie z hali) | title (obrazek) | start (instrukcja) | menu (wybór) | play | dying | over
  let P, machines, obstacles, particles, texts, items, photos, smoke, flying;
  let halfLens = 0, started = 0, boost = 0, coffees = 0, coffeeMul = 1, chain = 0, slowT = 0, gz = null, lastGz = 0, zakazT = 0, flashA = 0,
    fotoDone = false, medalDone = false, hasMedal = false, foto = null, wallFoto = false, nextItem = 0, nextPhoto = 0, pauseT = 0, pauseKind = '', pauseFx = 0;
  let specials = [], queued = [], water = [], nextWashAt = 0, nextSleepAt = 0, passed = 0, due = '', dimUntil = 0, night = false, nightA = 0, stopWater = null, snoreT = 0;
  let speed, time, score, lives, wallX, floorX, nextObs, best = 0, overT = 0, newBest = false, recordShown = false, startBest = 0;
  let shakeT = 0, shakeDur = 1, shakeAmp = 0, dyingT = 0, recordFlash = 0, counterFlash = 0;
  try { best = +localStorage.getItem('operatorCNC_rekord') || 0; } catch (e) { /* brak dostępu */ }
  // nowości: tryb, postać, seria, pączki, premia, Mietek, duet, radiowęzeł, osiągnięcia
  let paused = false, female = LS.get('postac', 'm') === 'k', daily = false, goal = GOALS[0], goalDone = false, goalFailed = false;
  let streak = 0, mult = 1, djT = 0, fatT = 0, donuts = [], donutAt = 0, donutT = 0, donutNext = 0, donutDone = false;
  let env = null, envAt = 0, envDone = false, mietek = null, nextMietekAt = 0, duet = null, nextDuetAt = 0;
  let news = null, lastNewsT = -99, donutPending = false, toasts = [], G = {}, clockMin = 360, rank = '', shareFile = null, boardPos = -1;
  let achieved = LS.get('osiagniecia', {}), board = LS.get('tablica', []);
  let audit = null, auditAt = 0, power = null, powerAt = 0, puddles = [], nextPuddleAt = 0, slipT = 0, lens = null;
  let shiftNo = 0, shiftMul = 1, shiftStart = null, lastHit = '', lastHitAt = '', protocol = [], protoNo = 0;
  let bestEver = LS.get('najlepsze', { score: 0, started: 0, streak: 0 }), hat = LS.get('czapka', 0);
  if (!bestEver.total) bestEver.total = bestEver.started || 0;        // starsze zapisy: łącznie co najmniej rekord zmiany
  const wear = [hat, LS.get('klapki', 0), LS.get('kubek', 0), LS.get('naklejka', 0), LS.get('bluza', 0)];   // wybrane z szafki (wg LOCKER)
  let lockTab = 0, totalBase = bestEver.total;
  let rush = null, rushAt = 0, prez = null, prezAt = 0, prezDone = false, dust = null, smokeAt = 0;
  let sandwiches = [], sandQ = 0, sandNext = 0, breakfastAt = 0, ate = false, hungry = false, hungrySandAt = 0;
  let nightHall = 0, rainNext = 0, calShown = false, overHint = false, fajrantAte = true;
  let hitStop = 0, hurtA = 0, oplAt = 0, oplDone = false, nyDone = false, nyT = 0;
  // RSP 20: polerka z trzema wrzecionami - co 10-16 maszyn; nie da się jej przeskoczyć: operator staje przed nią
  // i czeka, aż gracz trzy razy stuknie (każde stuknięcie = jedno wrzeciono); szybko = premia
  const RSP_SPX = [250, 470, 690];          // osie wrzecion w obrazku maszyny (maszyny/generuj.py: RSP_X)
  const RSP_FAST = 1.0;                     // od pierwszego do trzeciego stuknięcia w tym czasie [s] = BŁYSKAWICZNIE +2
  let rsps = [], rspIn = 0, rspCur = null, vend = null, vendIn = 0, buda = null, budaIn = 0, szl = null, szlIn = 0;
  // łysy szlifierz ostrzący nóż (ozdobnik): odwraca się do przebiegającego operatora i rzuca tekstem
  const SZL_LINES = ['Motyla noga!', 'Kurde blaszka!', 'Kurza stopa!', 'Kurna chata!', 'Do jasnej Anielki!', 'Ja cię chromolę!'];
  const SZL_W = 640;
  // palacz oparty o maszynę: pojawia się razem z paczką fajek, przestaje palić i pyta zachrypniętym głosem "Jaramy?"
  let palacz = null;
  function palaczNew() {
    const m = machines.find(m => { const bx = m.x + m.def.body[0] * m.w; return bx > W + 120 && bx < W + 1900 && m.boss < 0; });
    if (m && !palacz) palacz = { m, t: 0, ask: false, askT: 0 };
  }
  const SZL_PEEK = 3.6;                // ile trwa wychylenie szlifierza zza maszyny po pytaniu palacza
  const palaczFx = o => o.m.x + o.m.def.body[0] * o.m.w - 62 * S;   // stopy: plecy i podeszwa przy lewej ścianie maszyny
  const rspNear = () => rsps.some(r => !r.done && r.x < W + 1700) || (!!vend && !vend.done && vend.x < W + 1700) || (!!buda && buda.x + buda.w > P.x - 150 && buda.x < W + 1700);
  // przejście przez halę (w poprzek drogi operatora): sprzątaczka z mopem, kierownik z wycieczką, kolega ze skrzynką soczewek.
  // Trzeba przytrzymać palec (operator stoi), aż przejdą. Wbiegniesz w nich - kara, przepuścisz - +2.
  const CROSS_KINDS = ['mop', 'wycieczka', 'skrzynka'];
  const CROSS_NPC = {
    mop: [{ k: 'postac/sprzataczka', dx: 0, d: 0, T: 6.8 }],
    wycieczka: [{ k: 'postac/kierownik_dobry', dx: -40, d: 0, T: 6.0 }, { k: 'postac/gosc', dx: 50, d: 1.0, T: 6.0 }, { k: 'postac/gosc2', dx: -10, d: 2.0, T: 6.0 }],
    skrzynka: [{ k: 'postac/kolega_niesie', dx: 0, d: 0, T: 5.2 }],
  };
  const CROSS_Y0 = MACH_BASE_Y + 4, CROSS_Y1 = H + 90, CROSS_BAND = [FEET_Y - 52, FEET_Y + 46], CROSS_START = 1800;
  let wig = false, wigA = 0, pierogi = false;          // wigilia: trwa / widoczność dekoracji / czy jadł pierogi
  let MIR = false, MIRT = false, mirT = 0, mirr = null, outfit = 0, fired = false, fin = null;   // lustro, strój, wypowiedzenie
  let cross = null, crossIn = 0, crossLast = '', holdStop = false, holdId = -1, bumpT = 0;   // bumpT: po zderzeniu operator na chwilę staje
  const crossNear = () => !!cross && !cross.done && cross.x < W + 1700;
  const npcY = (c, n) => CROSS_Y0 + (CROSS_Y1 - CROSS_Y0) * Math.max(0, Math.min(1, (c.t - n.d) / n.T));
  const crossBlocked = c => c.t >= 0 && CROSS_NPC[c.kind].some(n => { const y = npcY(c, n); return y > CROSS_BAND[0] && y < CROSS_BAND[1]; });
  const crossEndT = c => Math.max(...CROSS_NPC[c.kind].map(n => n.d + n.T * (CROSS_BAND[1] - CROSS_Y0) / (CROSS_Y1 - CROSS_Y0)));
  // tryb "stój": przejście przed operatorem i żadna maszyna do włączenia po drodze
  const crossHoldMode = () => !mirr && !MIR && !!cross && !cross.done && cross.t >= 0 && cross.x > P.x - 40 && state === 'play'
    && !machines.some(m => !m.running && !m.missed && m.x + m.w * 0.8 > P.x && m.x < cross.x);
  const PK = () => female ? 'postac/k_' : 'postac/';
  const PORTRAIT = () => female ? 'tlo/zasluzona' : 'tlo/zasluzony';

  function reset() {
    lr = daily ? mulberry32(dayNo() * 9973 + 7) : Math.random;      // wyzwanie dnia: ta sama trasa dla wszystkich
    goal = GOALS[((dayNo() % GOALS.length) + GOALS.length) % GOALS.length]; goalDone = false; goalFailed = false;
    streak = 0; mult = 1; djT = 0; totalBase = bestEver.total; overWanted = 0; wallWanted = 0; cartWanted = false; fatT = 0; donuts = []; donutAt = lrint(35, 70); donutT = 0; donutDone = false;
    env = null; envAt = lrint(60, 110); envDone = false; mietek = null; nextMietekAt = lrint(25, 45); duet = null; nextDuetAt = lrint(40, 70);
    news = null; lastNewsT = -99; donutPending = false; G = { cigs: 0, sleeps: 0, caught: 0, donuts: 0, env: 0, maxStreak: 0, lost: 0, missed: 0 };
    clockMin = 360; rank = ''; shareFile = null; boardPos = -1; NET.pos = -1; passedNames = new Set(); quiz = null; quizDue = false; countT = 0; cards = null; ups = {}; hurtA = 0; hitStop = 0;
    oplAt = lrint(12, 22); oplDone = false; nyDone = false; nyT = 0; rsps = []; rspIn = lrint(10, 16); rspCur = null; vend = null; vendIn = lrint(4, 8); buda = null; budaIn = lrint(6, 10); palacz = null; szl = null; szlIn = lrint(4, 7); cross = null; bumpT = 0; crossIn = lrint(8, 12); crossLast = ''; holdStop = false; padWear = PAD_WEAR0; padRuns = 3; lk = null; lkAt = lrint(2, 3); lkBad = null; pad = null; padTop = false; padSeen = false; padCray = -1;
    audit = null; auditAt = lrint(55, 85); power = null; powerAt = lrint(28, 45); puddles = []; nextPuddleAt = lrint(18, 30); slipT = 0; lens = null;
    shiftNo = 0; shiftMul = 1; shiftStart = { started: 0, missed: 0, streak: 0, score: 0 }; lastHit = ''; lastHitAt = ''; protocol = [];
    rush = null; rushAt = lrint(32, 50); prez = null; prezAt = lrint(70, 85); prezDone = false; dust = null; smokeAt = lrint(24, 40);
    sandwiches = []; sandQ = 0; sandNext = 0; breakfastAt = lrint(14, 30); ate = false; hungry = false; hungrySandAt = 0;
    nightHall = 0; rainNext = 3; calShown = false;
    giftNext = 3; wrozba = 5 * lrint(8, 24); wrozbaDone = false; santa = null; santaNext = 5; mikoVerdict = '';
    klima = null; klimaAt = 25 + Math.floor(Math.random() * 11); klimaCold = Math.random() < (CAL.lato ? 0.25 : 0.5);   // pierwsza klima: zawsze losowo (także w wyzwaniu dnia) klimaK = 0; goo = []; gooNext = 0; gooT = 0; coolT = 0; bottles = []; bottleNext = 0; dozeNext = 4;
    P = { x: PLAYER_X, y: FEET_Y, vy: 0, air: false, inv: 0, buf: 0, anim: 0, treat: null, dj: false, slide: 0, slideQ: false, skid: 0, doze: 0, dozeM: null, sq: 0, st: 0, slipA: 0 };
    machines = []; obstacles = []; particles = []; texts = [];
    speed = SPEED0; time = 0; score = 0; lives = LIVES; halfLens = 0; wallX = 0; floorX = 0; shakeT = 0; dyingT = 0;
    items = []; photos = [{ x: rnd(40, 120), rot: rnd(-3, 1), graf: true, v: 0, y: 440, p: 0, snd: 0 }, { x: rnd(760, 1100), rot: rnd(-5, 3) }]; smoke = []; flying = [];
    started = 0; boost = 0; coffees = 0; coffeeMul = 1; chain = 0; slowT = 0; gz = null; lastGz = 0; zakazT = 0; flashA = 0;
    fotoDone = false; medalDone = false; hasMedal = false; foto = null; wallFoto = false; nextItem = lrnd(2, 5); nextPhoto = rnd(8, 15); pauseT = 0; pauseKind = '';
    specials = []; queued = []; water = []; nextWashAt = lrint(20, 30); nextSleepAt = NIGHT_AT; passed = 0; nvgAt = lrint(20, 50); nvgItem = null; nvgT = 0; nvgFly = null; due = ''; dimUntil = 0; night = false; nightA = 0;
    if (stopWater) { stopWater(); stopWater = null; }
    MIR = false; mirT = 0; mirr = null; outfit = 0; fired = false; fin = null;
    wig = WIG_ON && !daily; wigA = wig ? 1 : 0; pierogi = false;
    if (wig) { outfit = 4; rspIn = lrint(3, 5); donutAt = lrint(8, 14); breakfastAt = lrint(16, 24); }      // wigilia: w marynarce, stół szybko, pierogi wcześnie
    nextObs = lrnd(600, 1000); newBest = false; recordShown = false; startBest = best;
    let x = rnd(700, 1000);
    while (x < W + 1800) x = addMachine(x);
    nextMachineX = x;
  }

  // losowa maszyna; zwraca x, od którego może stanąć następna (losowy odstęp)
  function addMachine(x) {
    if (--rspIn <= 0) {
      if (state === 'play' && wig && !prez && !audit && !rush && !power && nvgT <= 0 && !specials.length && !due) {
        rsps.push({ wig: true, x, w: WT_W, h: WT_H, stop: 0, done: false, spin: [-1, -1, -1], tapT: -1, tap: -1, seen: false });
        rspIn = lrint(5, 8);
        return x + WT_W + lrnd(300, 600);
      }
      if (state === 'play' && !prez && !audit && !rush && !power && nvgT <= 0 && !specials.length && !due) {
        const a = IMG['maszyny/rsp20'];
        rsps.push({ x, w: a.w * MK, h: a.h * MK, stop: 0, done: false, spin: [-1, -1, -1], perf: 0, tap: -1, seen: false });
        rspIn = lrint(10, 16);
        return x + a.w * MK + lrnd(300, 700);
      }
      rspIn = 2;                                 // coś się dzieje - za chwilę
    }
    if (--vendIn <= 0) {
      if (state === 'play' && started >= COFFEE_AT && !vend && !cross && !prez && !audit && !rush && !power && nvgT <= 0 && !specials.length && !due && !rspNear()) {
        vend = vendNew(x + 150); vendIn = lrint(18, 26);
        return x + 150 + VEND_W * VEND_K + lrnd(450, 750);
      }
      vendIn = 2;
    }
    if (--budaIn <= 0) {          // buda do kontroli soczewek z krzesłem przed nią (krzesło = przeszkoda)
      if (state === 'play' && passed >= 10 && !buda && !cross && !prez && !audit && !rush && !power && nvgT <= 0 && !specials.length && !due && !rspNear()) {
        const a = IMG['maszyny/buda'];
        const check = --lkAt <= 0;                 // co 3.-4. buda: operator nie przeskakuje, tylko siada do kontroli soczewki
        if (check) lkAt = lrint(2, 3);
        buda = { x: x + 80, w: a.w * MK, h: a.h * MK, chair: false, check, done: false }; budaIn = lrint(10, 16);
        return x + 80 + a.w * MK + lrnd(350, 650);
      }
      budaIn = 2;
    }
    if (--szlIn <= 0) {           // łysy szlifierz przy szlifierce (tylko ozdobnik, nie przeszkoda)
      if (state === 'play' && passed >= 3 && !szl && !cross && !prez && !audit && !rush && !power && nvgT <= 0 && !specials.length && !due && !rspNear()) {
        szl = { x: x + 40, w: SZL_W * S, t: 0, turn: 0, said: false, line: '', sp: [], spT: 0 }; szlIn = lrint(12, 20);
        return x + 40 + SZL_W * S + lrnd(250, 500);
      }
      szlIn = 2;
    }
    if (--crossIn <= 0) {
      if (state === 'play' && passed >= 12 && !cross && !prez && !audit && !rush && !power && nvgT <= 0 && !specials.length && !due && !rspNear()) {
        const kinds = CROSS_KINDS.filter(k => k !== crossLast), kind = kinds[Math.floor(lr() * kinds.length)];
        crossLast = kind; crossIn = lrint(12, 20);
        cross = { kind, x: x + 1500, t: -1, done: false, hit: false, stopped: false, hitT: -1, hitN: -1, fly: [] };
        return x + 1500 + 650;
      }
      crossIn = 2;
    }
    const def = MACHINES[Math.floor(lr() * MACHINES.length)];
    const a = IMG['maszyny/' + def.id + '_otwarta'];
    machines.push({ def, x, w: a.w * MK, h: a.h * MK, running: false, missed: false, t: 0, boss: -1, bossSide: 1 });
    const r = lr();
    const gap = r < 0.25 ? lrnd(160, 260)         // ciasno, dwie pod rząd (kierownik się zmieści)
      : r < 0.75 ? lrnd(250, 900)                // zwykła przerwa
      : lrnd(1000, 2200);                        // długo nic
    return x + a.w * MK + gap;
  }
  let nextMachineX = 0, cartWanted = false, overWanted = 0, wallWanted = 0;
  let giftNext = 3, wrozba = 0, wrozbaDone = false, santa = null, santaNext = 6, mikoVerdict = '';
  // gogle noktowizyjne: co 20-50 maszyn do złapania, 8 s (bez przeszkód) widoku NVG, potem lecą za plecy
  const NVG_TIME = 8;
  let nvgAt = 0, nvgItem = null, nvgT = 0, nvgFly = null;
  let klimaAt = 0, klimaCold = true, klimaK = 0, goo = [], gooNext = 0, gooT = 0, coolT = 0, bottles = [], bottleNext = 0, dozeNext = 0, breathT = 0, sweatT = 0;

  // Próbuje postawić przeszkodę za prawą krawędzią ekranu. Zwraca 0, jeśli się udało,
  // albo o ile trzeba ją przesunąć, żeby nie stała w miejscu lądowania po skoku do maszyny.
  function tryObstacle() {
    let def = pickObstacle();
    // wisząca przeszkoda odrzucona przez okno maszyny: kilka razy próbujemy dalej (inaczej prawie by się nie zdarzały)
    if (overWanted > 0 && passed >= OVER_FROM) { const ov = OBSTACLES.filter(o => o.over && wt(o) > 0); def = ov[Math.floor(lr() * ov.length)]; }
    const x = W + 40;
    // bęben wisi na ścianie: za maszyną byłby niewidoczny - wtedy czekamy, aż maszyna minie (kilka prób), potem inna przeszkoda
    if (wallWanted > 0 && overWanted <= 0) def = OBSTACLES.find(o => o.wall);
    if (def.wall) {
      const ww = IMG['przeszkody/' + def.id].w * obsK(def);
      const blk = machines.find(m => x + def.wall * ww > m.x + m.def.body[0] * m.w - 20 && x < m.x + m.def.body[1] * m.w + 20);
      if (blk) {
        wallWanted = wallWanted > 0 ? wallWanted - 1 : 2;
        if (wallWanted > 0) return blk.x + blk.def.body[1] * blk.w + 30 - x;
        while (def.wall) def = pickObstacle();
      }
    }
    const v = Math.min(SPEED_CAP, speed * 1.1);
    const land = v * AIR, react = v * REACTION;
    // wózek z soczewkami: od 15 maszyn, czasem zamiast zwykłej przeszkody
    if (!def.wall && !CAL.april && passed >= 15 && (cartWanted || lr() < 0.14)) {
      const cw = IMG['przeszkody/' + CART.id].w * obsK(CART), cx0 = x + CART.hb[0] * cw;
      const catchUp = CART.move * (cx0 - P.x) / (speed + CART.move);       // o ile dogoni przeszkodę przed sobą
      const prev = obstacles[obstacles.length - 1];
      const gapPrev = prev ? cx0 - (prev.x + prev.def.hb[1] * prev.w) : 1e9, need = speed * (AIR + REACTION) + 140 + catchUp;
      if (gapPrev > need) { def = CART; cartWanted = false; }
      else { cartWanted = true; return need - gapPrev + 10; }          // wózek pojedzie, jak zrobi się luz
    }
    let w, h;
    if (def.tape) { w = 64; h = def.over ? FEET_Y - OVER_GAP : 105; }      // taśma: wąski pas w poprzek przejścia
    else { const a = IMG['przeszkody/' + def.id]; w = a.w * obsK(def); h = a.h * obsK(def); }
    // jadący wózek liczymy tam, gdzie będzie, gdy dojedzie do operatora (maszyny stoją w miejscu)
    const mv = def.move || (CAL.april ? APRIL_V : 0);
    const shift = mv ? mv * (x + def.hb[0] * w - P.x) / (speed + mv) : 0, wide = Math.abs(mv) * AIR;
    const hx0 = x + def.hb[0] * w - shift - wide, hx1 = x + def.hb[1] * w - shift + wide;
    // Karczer i materac: przed nimi i za nimi luz
    for (const sp of specials) {
      if (hx1 > sp.x - 300 && hx0 < sp.x + sp.w + land * 0.5 + react + 200) return sp.x + sp.w + land * 0.5 + react + 220 - hx0;
    }
    for (const m of machines) {
      if (m.running || m.missed) continue;
      const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w;
      if (!mv && !def.over && hx0 >= z0 + 10 && hx1 <= z1 - 10) continue;     // stoi w oknie maszyny: jeden skok załatwia oba
      // zakazana jest tylko strefa lądowania po skoku z okna (od najwcześniejszego do najpóźniejszego) + czas reakcji;
      // przeszkodę przed maszyną i w łuku skoku widać zawczasu, więc da się dobrać moment wybicia.
      // Wisząca: nie w oknie maszyny i z zapasem przed nim (po ślizgu trzeba zdążyć skoczyć)
      // (po skoku z okna: ślizg w powietrzu = szybkie opadanie, więc wystarczy krótszy luz niż na lądowanie)
      const lo = def.over ? z0 - 230 : z0 + land - 60, hi = def.over ? z1 + v * 0.37 + 90 : z1 + land + react;
      if (hx1 > lo && hx0 < hi) {
        if (def.over) overWanted = overWanted > 0 ? overWanted - 1 : 3;
        return hi - hx0 + 20;
      }
    }
    const y = def.tape ? (def.over ? 0 : FEET_Y - h) : def.over ? FEET_Y - OVER_GAP - def.hb[3] * h : FEET_Y - h * def.ground;
    obstacles.push({ def, x, w, h, y, bob: Math.random() * 6, v: mv });
    if (def.over) overWanted = 0;
    if (def.wall) wallWanted = 0;
    if (def.over && !overHint) { overHint = true; say('↓ ŚLIZG POD SPODEM!', W / 2, 300, '#7fd3ff'); say('przesuń w dół / strzałka w dół', W / 2, 350, '#ffffff'); }
    return 0;
  }

  function jump() {
    audio();
    if (paused) { setPause(false); return; }
    if (quiz || cards || pad || lk || (countT > 0.8 && state === 'play')) return;   // szkolenie / premia / wymiana padu / odliczanie: nie skacze
    if (state === 'play' && pauseT > 0) {          // na przerwie nie skacze
      if (pauseKind === 'rsp') { rspTap(); return; }
      if (pauseKind === 'automat') { vendTap(); return; }
      if (pauseKind === 'myje' && DUR.myje - pauseT > 0.5) pauseT = Math.min(pauseT, 0.001);   // dość mycia
      return;
    }
    if (state === 'splash') { leaveSplash(); return; }
    if (state === 'title') { state = 'start'; return; }
    if (state === 'start') { state = 'menu'; return; }
    if (state === 'menu') { startGame(false); return; }
    if (state === 'play' && locked()) return;      // widać Karczer / materac: operator sam do niego biegnie
    if (state === 'dying') return;
    if (state === 'over') { if (overT > 0.6 && !nameOpen) startGame(daily); return; }
    if (P.doze > 0) { wakeUp(); return; }
    if (!P.air) doJump();
    else if (djT > 0 && !P.dj) {                 // po kawie: drugi skok w powietrzu
      P.dj = true; P.vy = -JUMP_V * 0.82; P.buf = 0; P.st = 0.16; sfx.djump();
      burst(P.x, P.y - 10, 10, ['#d8cfc2', '#ffffff', '#6b3e1f'], 220, 0);
    } else P.buf = 0.14;   // bufor: skok tuż przed lądowaniem
  }
  function startGame(d) { daily = d; hideName(); hideShare(); state = 'play'; reset(); }
  // blokada skoku od pojawienia się Karczera / materaca do dobiegnięcia
  const locked = () => !!mirr || MIR || specials.some(sp => !sp.done);      // lustro: bez skakania i ślizgu
  function doJump() { P.vy = -JUMP_V * (hungry ? HUNGRY_JUMP : 1); P.air = true; P.buf = 0; P.st = 0.16; P.sq = 0; P.slide = 0; P.slideQ = false; sfx.jump(); }
  // ślizg pod wiszącymi przeszkodami (w powietrzu: szybkie opadanie i ślizg po wylądowaniu)
  function slide() {
    audio();
    if (state !== 'play' || paused || pauseT > 0 || locked()) return;
    if (P.doze > 0) { wakeUp(); return; }
    if (P.air) { P.vy = Math.max(P.vy, 2600); P.slideQ = true; P.buf = 0; return; }
    startSlide();
  }
  function startSlide() {
    P.slide = SLIDE_TIME; P.slideQ = false; sfx.slide();
    burst(P.x + 30, FEET_Y - 6, 8, ['#cfc8bb', '#ffffff'], 200, 60);
  }

  function burst(x, y, n, colors, spread, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = spread * (0.4 + Math.random() * 0.8);
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: 3 + Math.random() * 6,
        c: colors[i % colors.length], life: 0.6 + Math.random() * 0.5, t: 0 });
    }
  }
  // lock = napis przyklejony do świata (jedzie razem z maszynami)
  function say(str, x, y, color, lock) { texts.push({ str, x, y, color, t: 0, lock: !!lock }); }

  // ------------------------------------------------------------ logika
  function update(dt) {
    const nTarget = state !== 'play' && state !== 'dying' ? 0 : (pauseT > 0 && pauseKind === 'spi') ? 0.62 : night ? 0.28 : 0;
    nightA += (nTarget - nightA) * Math.min(1, dt * 1.5);
    shakeT = Math.max(0, shakeT - dt);
    recordFlash = Math.max(0, recordFlash - dt);
    if (quiz) { updateQuiz(dt); return; }
    if (cards) { updateCards(dt); return; }
    if (pad) { updatePad(dt); return; }
    if (lk) { updateLk(dt); return; }
    if (countT > 0 && state === 'play') {          // odliczanie przed powrotem do gry
      const n0 = Math.ceil((countT - 0.8) / 0.8);
      countT -= dt;
      const n1 = Math.ceil((countT - 0.8) / 0.8);
      if (n1 !== n0) { if (n1 > 0) tone('square', 660, 660, 0.12, 0.05); else tone('square', 1320, 1320, 0.3, 0.06); }
      if (countT > 0.8) { counterFlash = Math.max(0, counterFlash - dt); updateFx(dt, 0); return; }
    }
    if (state === 'play') updateRivals();
    counterFlash = Math.max(0, counterFlash - dt);
    if (state === 'dying') {
      dyingT += dt; updateFx(dt, 0);
      if (dyingT >= DEATH_SHAKE) { state = 'over'; overT = 0; typedN = 0; onOver(); }
      return;
    }
    if (state !== 'play') { overT += dt; return; }
    for (const m of machines) { if (m.running) m.t += dt; if (m.boss >= 0) m.boss += dt; }
    zakazT = Math.max(0, zakazT - dt); flashA = Math.max(0, flashA - dt * 1.8);
    if (pauseT > 0) { updateGrazyna(dt, 0); updatePause(dt); return; }     // przerwa: świat stoi
    if (!wig && wigA > 0) wigA = Math.max(0, wigA - dt / 2.5);
    updateCareer();
    if (mirr || MIR) { updateMirrorRun(dt); return; }
    if (lkBad && passed >= lkBad.at && !news && !prez && !audit && !rush) lkComplaint();
    time += dt;
    slowT = Math.max(0, slowT - dt); slipT = Math.max(0, slipT - dt); djT = Math.max(0, djT - dt); fatT = Math.max(0, fatT - dt);
    speed = Math.min(SPEED_CAP, Math.min(SPEED_MAX, SPEED0 + time * ACCEL) * coffeeMul) * (slowT > 0 ? SLOW_MUL : 1) * (fatT > 0 ? FAT_MUL : 1) * (slipT > 0 ? SLIP_MUL : 1) * shiftMul * klimaMul() * (CAL.nowyrok && passed < 15 ? 0.9 : 1);
    bumpT = Math.max(0, bumpT - dt);
    const stopNow = (holdStop && !P.air && crossHoldMode()) || bumpT > 0;   // przytrzymany palec / zderzenie: operator stoi
    const dx = stopNow ? 0 : speed * dt;
    updateGrazyna(dt, dx);
    wallX = (wallX - dx * 0.45) % W;
    floorX = (floorX - dx) % W;

    // gracz
    if (!stopNow) {
      const f0 = Math.floor(P.anim * 24);
      P.anim += dt * speed / 480;
      const f1 = Math.floor(P.anim * 24);
      // pięta dotyka podłogi w klatce 1 (dalsza noga) i 5 (bliższa): mały obłoczek kurzu
      if (f1 !== f0 && !P.air && state === 'play' && pauseT <= 0 && P.slide <= 0 && (f1 % 8 === 0 || f1 % 8 === 4)) {
        const fx = P.x + ((f1 % 8 === 0) ? 52 : 86) * S;
        for (let i = 0; i < 3; i++) particles.push({ x: fx + rnd(-8, 8), y: FEET_Y - 4, vx: rnd(-160, -60) - speed * 0.15, vy: rnd(-90, -30), r: rnd(2.5, 4.5), c: i % 2 ? '#d8d1c4' : '#e9e4da', life: rnd(0.22, 0.32), t: 0 });
      }
    }
    if (P.air) {
      P.vy += GRAV * dt; P.y += P.vy * dt;
      if (P.y >= FEET_Y) {
        P.y = FEET_Y; P.vy = 0; P.air = false; P.dj = false; P.sq = 0.16;
        for (let i = 0; i < 10; i++) {                // kurz spod klapek
          const dir = i % 2 ? 1 : -1;
          particles.push({ x: P.x + 10 + dir * rnd(10, 50), y: FEET_Y - 3, vx: dir * rnd(90, 260) - speed * 0.2, vy: rnd(-200, -70), r: rnd(3, 6), c: i % 3 ? '#cfc8bb' : '#e9e4da', life: rnd(0.25, 0.4), t: 0 });
        }
        if (cold() && !ups.klapki) { P.skid = 270; P.slipA = 0.6; }                    // mróz: lód - po lądowaniu jedzie dalej
        if (P.slideQ) startSlide();
        if (P.treat) { startPause(P.treat); P.treat = null; P.buf = 0; return; }   // złapał w skoku: przerwa po wylądowaniu
        if (queued.length) { startPause(queued.shift()); P.buf = 0; return; }
        if (P.buf > 0 && !locked()) doJump();
      }
    }
    P.buf = Math.max(0, P.buf - dt);
    P.inv = Math.max(0, P.inv - dt);
    P.sq = Math.max(0, P.sq - dt); P.st = Math.max(0, P.st - dt); P.slipA = Math.max(0, P.slipA - dt); hurtA = Math.max(0, hurtA - dt * 1.6);
    P.slide = Math.max(0, P.slide - dt);
    if (P.slide > 0 && Math.random() < 0.6)
      particles.push({ x: P.x + rnd(0, 60), y: FEET_Y - 4, vx: rnd(-300, -120), vy: rnd(-200, -60), r: rnd(3, 6), c: '#cfc8bb', life: 0.35, t: 0 });

    // maszyny
    for (const m of machines) {
      m.x -= dx;
      const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w;
      if (!m.running && !m.slept && P.air && P.x > z0 && P.x < z1) {
        if (m.boss >= 0 && m.boss < BOSS_TIME - 0.3) m.boss = BOSS_TIME - 0.3;   // jednak włączył: chowa się
        m.running = true; started++; passed++; sfx.machine();
        // seria: kolejne maszyny bez ominięcia = mnożnik
        streak++; G.maxStreak = Math.max(G.maxStreak, streak);
        const tier = COMBO.find((c, i) => streak >= comboAt(i)), nm = tier ? tier[1] : 1;
        if (nm > mult) { say(tier[2], W / 2, 210, '#ff8a1e'); sfx.combo(); shake(0.25, 8); }
        mult = nm; score += mult;
        if (cold()) { score++; say('+1 ZIMNA MASZYNA', wx0(m), MACH_BASE_Y - m.h - 80, '#7fd3ff', true); }
        if (streak === GANG_AT) { say('♪ MUZYKA GANGU! ♪', W / 2, 400, '#e35bd8'); shake(0.2, 6); }
        if (audit) { score += mult; if (audit.t > 1) say('AUDYT ×2', W / 2, 300, '#7fd3ff'); }
        if (rush && !rush.done) rush.n++;
        if (m.smoking !== undefined) {         // dymiła - włączona w porę
          m.smoking = undefined; score += 2; sfx.coin();
          say('UGASZONE! +2', m.x + m.w / 2, MACH_BASE_Y - m.h - 80, '#4cc35a', true);
        }
        // rekord padł w trakcie zmiany
        if (!recordShown && startBest > 0 && score > startBest) {
          recordShown = true; recordFlash = 2.2; sfx.record();
        }
        const wx = m.x + (m.def.zone[0] + m.def.zone[1]) / 2 * m.w;
        burst(wx, MACH_BASE_Y - m.h * 0.55, 26, ['#ffffff', '#f4f3ee', '#cfe3ee'], 420, 120);
        const st = START_TEXTS[Math.floor(Math.random() * START_TEXTS.length)];
        say(mult > 1 ? '+' + mult + '!' : st, wx, MACH_BASE_Y - m.h - 20, mult > 2 ? '#ff8a1e' : '#4cc35a');
        // czasem z uruchomionej maszyny wyskakuje gotowa soczewka
        if (!lens && !locked() && started > 5 && lr() < 0.18)
          lens = { x: wx, y: MACH_BASE_Y - m.h * 0.75, vx: 340, vy: -620, rot: 0, t: 0, gold: lr() < GOLD_CHANCE };
      }
      // kara: okno maszyny minęło operatora, a ona dalej stoi otwarta
      if (!m.running && !m.missed && z1 < P.x - 50 && state === 'play') {
        m.missed = true; passed++;
        if (locked()) { m.free = true; continue; }   // nie dało się skoczyć - bez kary
        if (ups.kier > 0) { ups.kier--; m.free = true; sfx.coin(); say('KIEROWNIK NIE WIDZIAŁ' + (ups.kier ? ' (JESZCZE ' + ups.kier + ')' : ''), W / 2, 250, '#4cc35a'); continue; }
        if (m.smoking !== undefined) { m.smoking = undefined; boom(m); }
        bossOut(m); buzz(30);
        if (streak >= comboAt(1)) say('SERIA PRZERWANA!', W / 2, 250, '#9aa0a6');
        streak = 0; mult = 1;
        // kara: minus punkt (licznik nie schodzi poniżej zera)
        G.missed = (G.missed || 0) + 1;
        if (audit) {               // audytor wszystko notuje
          audit.bad++; score = Math.max(0, score - AUDIT_FINE); say('-' + AUDIT_FINE + ' NIEZGODNOŚĆ!', W - 220, 150, '#e1302b');
          setTimeout(() => speak('Odnotowano niezgodność.', 'audyt', true), 900);
        } else if (prez && prez.t < PREZ_TIME) {   // prezes patrzy: podwójnie
          prez.bad++; score = Math.max(0, score - 2); say('-2 PREZES WIDZIAŁ!', W - 260, 150, '#e1302b');
        } else if (score > 0) { score--; say('-1', W - 160, 150, '#e1302b'); }
        counterFlash = 0.6; sfx.miss(); shake(0.2, 10);
      }
    }
    while (machines.length && machines[0].x + machines[0].w < -50) machines.shift();
    nextMachineX -= dx;
    // maszyny planujemy daleko za ekranem, żeby przeszkody wiedziały, gdzie trzeba będzie skakać
    if (nextMachineX < W + 1800) nextMachineX = addMachine(Math.max(nextMachineX, W + 60));

    // przeszkody
    const fajrantDue = passed >= Math.ceil((shiftNo + 1) * SHIFT_LEN);
    if (!due && !specials.length && !donutPending && donutT <= 0 && !fajrantDue && nvgT <= 0 && !rspNear() && !crossNear() && !mirr) nextObs -= dx;   // przy pączkach podłoga wolna     // przed Karczerem / materacem droga musi być pusta
    if (nextObs <= 0) {
      const delay = tryObstacle();
      if (delay > 0) nextObs = delay;                // przesuń za strefę lądowania
      else {
        const minGap = speed * (AIR + REACTION) + 60;    // da się wylądować, zobaczyć i odbić
        const r = lr();
        const sec = r < 0.4 ? lrnd(0.55, 0.9) : r < 0.85 ? lrnd(0.9, 1.6) : lrnd(1.6, 2.6);   // losowe odstępy
        nextObs = Math.max(minGap, speed * sec * Math.max(0.6, 1 - time / 60));
      }
    }
    const pb = playerBox();
    for (const o of obstacles) {
      o.x -= dx + o.v * dt;
      if (!o.heard && o.x < W - 60) { o.heard = true; seen(o); }
      if (o.def.id === 'rura_cieknaca' && o.x < W && Math.random() < dt * 5)      // kapie chłodziwo
        particles.push({ x: o.x + 0.8 * o.w, y: o.y + 0.9 * o.h, vx: -speed * 0.5, vy: 40, r: rnd(3, 5), c: '#f4f7f8', life: 0.5, t: 0 });
      if (!o.hit && P.inv <= 0 && state === 'play') {
        const hx0 = o.x + o.def.hb[0] * o.w, hx1 = o.x + o.def.hb[1] * o.w;
        const hy0 = o.def.over ? -1e9 : o.y + o.def.hb[2] * o.h, hy1 = o.def.over ? o.y + o.def.hb[3] * o.h : 1e9;
        if (pb.x1 > hx0 && pb.x0 < hx1 && pb.y1 > hy0 && pb.y0 < hy1) hit(o);
      }
    }
    while (obstacles.length && obstacles[0].x + obstacles[0].w < -50) obstacles.shift();

    // zdjęcie na ścianie (jedzie z paralaksą ściany)
    for (const ph of photos) {
      ph.x -= dx * 0.45;
      // rudy malarz maluje graffiti, gdy tylko napis wjedzie na ekran
      if (ph.graf && ph.p < 1 && ph.x < W - 40) {
        ph.p = Math.min(1, ph.p + dt / GRAF_PAINT);
        ph.snd -= dt;
        if (ph.p < 1 && ph.snd <= 0 && state === 'play') { sfx.spray(); ph.snd = rnd(0.5, 0.95); }
      }
    }
    photos = photos.filter(ph => ph.x > -(ph.graf ? GRAF_W + 50 : 300) && !(ph.fan && !klima && ph.x > W));
    nextPhoto -= dt;
    if (nextPhoto <= 0) {
      const b = shownBoard().length && Math.random() < 0.35;
      if (!b && Math.random() < 0.3) photos.push({ x: W + 40, rot: rnd(-4, 2), graf: true, v: Math.random() < 0.6 ? 0 : 1 + Math.floor(Math.random() * 2), y: rnd(425, 450), p: 0, snd: 0 });
      else photos.push({ x: W + 40, rot: rnd(-6, 4), zasl: !b && wallFoto && Math.random() < 0.5, board: b });
      nextPhoto = rnd(10, 18);
    }

    // co 20-30 maszyn Karczer, co 50 materac (liczą się wszystkie maszyny, włączone czy nie)
    if (!due && !specials.length) {
      if (passed >= nextSleepAt) due = 'spi';
      else if (passed >= nextWashAt) due = 'myje';
    }
    // pojawia się dopiero, gdy przed operatorem nie ma już żadnej przeszkody (potem nie da się skakać)
    const roadClear = !obstacles.some(o => o.x + o.def.hb[1] * o.w > P.x - 60);
    // myjka staje tak, żeby tuż przed nią była maszyna do umycia
    const washTarget = machines.some(m => { const b0 = m.x + m.def.body[0] * m.w; return b0 > W + 560 && b0 < W + 1100; });
    if (due && roadClear && !rspNear() && !crossNear() && (due === 'spi' || washTarget)) {
      const key = due === 'spi' ? 'ui/materac' : 'ui/karczer', a = IMG[key], k = due === 'spi' ? S * MAT_K : S * KARCHER_K;
      const kx = due === 'spi' ? MAT_SHORT : 1;
      specials.push({ kind: due, key, x: W + 60, w: a.w * k * kx, h: a.h * k, k, kx });
      if (due === 'spi') { night = true; nextSleepAt = (Math.floor(passed / NIGHT_AT) + 1) * NIGHT_AT; say('ŚWIATŁA GASNĄ...', W / 2, 260, '#bcd0ff'); }
      else { nextWashAt = passed + lrint(20, 30); say('KARCZER!', W / 2, 260, '#f2c230'); }
      if (nextWashAt <= nextSleepAt && nextWashAt > nextSleepAt - 8) nextWashAt = nextSleepAt + lrint(8, 14);   // nie tuż przed materacem
      due = ''; nextObs = 0;
    }
    if (night && !specials.some(sp => sp.kind === 'spi') && !(pauseT > 0 && pauseKind === 'spi') && passed >= dimUntil) night = false;   // jasno po 10 maszynach
    if (cross) updateCross(dt, dx);
    for (const r of rsps) {
      r.x -= dx;
      if (r.wig) {
        if (!r.seen && r.x < W - 150) { r.seen = true; say('STÓŁ WIGILIJNY!', W / 2, 260, '#f2c230'); say('STUKNIJ 4×', W / 2, 310, '#4cc35a'); }
        if (!r.done && P.x >= r.x + 10 && countT <= 0) {
          P.y = FEET_Y; P.vy = 0; P.air = false; P.dj = false; P.slide = 0; P.slideQ = false; P.buf = 0;
          rspCur = r; startPause('rsp'); updateFx(dt, dx); return;
        }
        continue;
      }
      if (!r.seen && r.x < W - 150) {
        r.seen = true; padSeen = true; say('RSP 20: TRZY WRZECIONA!', W / 2, 260, '#7fb3ff');
        if (!LS.get('rspHint2', 0)) { LS.set('rspHint2', 1); say('STUKNIJ 3× - KAŻDE WRZECIONO', W / 2, 310, '#4cc35a'); }
      }
      if (!r.done && P.x >= r.x + RSP_SPX[0] * MK - 90 && countT <= 0) {   // dobiegł: staje przed maszyną (bez przeskakiwania)
        P.y = FEET_Y; P.vy = 0; P.air = false; P.dj = false; P.slide = 0; P.slideQ = false; P.buf = 0;
        if (padWear >= 0.999 && r.stop === 0) {        // zużyty pad: wymiana padu zamiast stukania wrzecion; po minigrze biegnie dalej
          r.done = true; r.stop = 3; r.spin = [clock, clock, clock]; passed++;
          startPadGame(); updateFx(dt, dx); return;
        }
        rspCur = r; startPause('rsp'); updateFx(dt, dx); return;
      }
    }
    rsps = rsps.filter(r => r.x + r.w > -80);
    if (buda) {
      buda.x -= dx;
      if (buda.check) {
        const cx = buda.x + buda.w * 0.52 - IMG['przeszkody/krzeslo'].w * S / 2;
        if (!buda.done && P.x >= cx - 150 && countT <= 0) {      // dobiegł do budy: siada do kontroli (bez skakania)
          buda.done = true; P.y = FEET_Y; P.vy = 0; P.air = false; P.dj = false; P.slide = 0; P.slideQ = false; P.buf = 0;
          startLens(); updateFx(dt, dx); return;
        }
      } else if (!buda.chair && buda.x < W + 300) {
        const def = OBSTACLES.find(o => o.id === 'krzeslo'), a = IMG['przeszkody/krzeslo'], w = a.w * obsK(def), h = a.h * obsK(def);
        obstacles.push({ def, x: buda.x + buda.w * 0.12 - w / 2, w, h, y: FEET_Y - h * def.ground, bob: 0, v: 0 });   // wysunięte spod blatu, przed budę
        buda.chair = true;
      }
      if (buda.x + buda.w < -150) buda = null;
    }
    if (szl) {
      szl.x -= dx;
      if (!szl.said && szl.x < W - 100 && P.x >= szl.x + 205 * S - 330) {      // operator przebiega obok: odwraca się i krzyczy
        szl.said = true; szl.turn = 2.4; szl.line = SZL_LINES[Math.floor(Math.random() * SZL_LINES.length)];
        speak(szl.line, 'szl', false, true);
      }
      if (szl.x + szl.w < -120) szl = null;
    }
    if (vend) {
      vend.x -= dx;
      if (!vend.seen && vend.x < W - 120) { vend.seen = true; say('AUTOMAT Z KAWĄ!', W / 2, 260, '#f2c230'); }
      if (!vend.done && vend.ph === 'idle' && P.x >= vend.x - 190 && countT <= 0) {   // dobiegł: staje przy automacie (bez przeskakiwania)
        P.y = FEET_Y; P.vy = 0; P.air = false; P.dj = false; P.slide = 0; P.slideQ = false; P.buf = 0;
        vendStart(); updateFx(dt, dx); return;
      }
      if (vend.x + vend.w < -260) vend = null;
    }
    for (const sp of specials) {
      sp.x -= dx;
      // Karczer: wbiegł na niego (myjka zostaje tuż za plecami); materac: doszedł do poduszki
      const trig = sp.kind === 'myje' ? sp.x + sp.w + 140 : sp.x + 120;
      if (!sp.done && P.x >= trig) {
        sp.done = true;
        if (P.air) queued.push(sp.kind); else { startPause(sp.kind); updateFx(dt, dx); return; }
      }
    }
    specials = specials.filter(sp => sp.x + sp.w > -100);

    // 120 maszyn: fotograf; 220 miniętych maszyn: medal od kierownika
    const nearFree = !obstacles.some(o => o.x + o.w > P.x - 60 && o.x < P.x + 700) && !P.air && !specials.length && !rsps.some(r => !r.done && r.x < W);
    if (!fotoDone && started >= FOTO_AT && nearFree) { fotoDone = true; startPause('foto'); updateFx(dt, dx); return; }
    if (CAL.wigilia && !oplDone && passed >= oplAt && nearFree && !prez && !audit && !power && !rush && !mietek && !duet && !gz && !klima && nvgT <= 0 && donutT <= 0 && !donutPending) {
      oplDone = true; startPause('oplatek'); updateFx(dt, dx); return;
    }
    if (!medalDone && passed >= MEDAL_AT && nearFree && !prez) { medalDone = true; startPause('medal'); updateFx(dt, dx); return; }
    // fajrant: koniec 8-godzinnej zmiany (14:00, 22:00, 6:00...)
    if (passed >= Math.ceil((shiftNo + 1) * SHIFT_LEN) && nearFree && !audit && !power && !prez && donutT <= 0 && !donutPending) {
      shiftNo++; startPause('fajrant');
      fajrantAte = ate;
      if (!ate && !hungry) { hungry = true; hungrySandAt = passed + lrint(8, 14); setTimeout(() => speak('Kto nie je, ten nie pracuje!', 'boss', true), 2600); }
      ate = false;
      announceSpeak(shiftNo >= 3 ? 'Fajrant! Nadgodziny nocą, do roboty!' : 'Fajrant! ' + shiftName2(shiftNo) + ', do roboty!');
      updateFx(dt, dx); return;
    }

    // fanty do złapania: fajki po 20 maszynach, kawa od 30
    if (started >= (wig ? 4 : CIG_AT)) {
      nextItem -= dt;
      if (nextItem <= 0 && !items.length && !P.treat) {
        const kawa = wig ? chain < COFFEE_CHAIN : started >= COFFEE_AT && chain < COFFEE_CHAIN && lr() < 0.65;
        const key = kawa ? (wig ? 'ui/barszcz' : cupKey()) : 'ui/paczka_papierosow', a = IMG[key];
        if (!kawa) palaczNew();
        items.push({ kind: kawa ? 'kawa' : 'pali', key, x: W + 60, w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6 });
        nextItem = lrnd(5, 9);
        if (!seenItem[kawa ? 1 : 0]) { seenItem[kawa ? 1 : 0] = true; say(kawa ? (wig ? 'BARSZCZ!' : 'KAWA!') : 'FAJKI!', W - 260, 300, '#f2c230'); }
      }
    }
    const pbI = ups.magnes ? { x0: pb.x0 - 70, x1: pb.x1 + 70, y0: pb.y0 - 80, y1: pb.y1 } : pb;   // rękawice z rzepem: łapie z daleka
    for (const it of items) {
      it.x -= dx;
      if (!it.got && P.air && !P.treat && pbI.x1 > it.x + 8 && pbI.x0 < it.x + it.w - 8 && pbI.y0 < ITEM_Y + it.h - 10) {
        it.got = true; P.treat = it.kind;
        if (it.kind === 'pali') { sfx.whistle(); G.cigs++; say('FAJECZKA!', P.x + 40, P.y - 330, '#f2c230'); }
        else { sfx.coffee(); say('KAWUSIA!', P.x + 40, P.y - 330, '#f2c230'); }
        burst(it.x + it.w / 2, ITEM_Y + it.h / 2, 14, ['#f2c230', '#ffffff'], 300, 100);
      }
    }
    items = items.filter(it => !it.got && it.x + it.w > -40);
    updateExtras(dt, dx, pbI);
    updateFx(dt, dx);
  }
  const seenItem = [false, false];

  // ------------------------------------------------------------ nowości w trakcie zmiany
  function updateExtras(dt, dx, pb) {
    // zegar na ścianie: 6:00 rano + 7,2 minuty na każdą miniętą maszynę
    clockMin += (360 + passed * 480 / SHIFT_LEN - clockMin) * Math.min(1, dt * 2);
    nyT = Math.max(0, nyT - dt);
    if (CAL.sylwester && !nyDone && clockMin >= 1439.5) {      // Sylwester: północ na zegarze zmiany
      nyDone = true; nyT = 7; score += 20; counterFlash = 1.2; sfx.record(); fanfare(true); shake(0.4, 8);
      say('+20 NA NOWY ROK!', W / 2, 330, '#f2c230'); speak('Szczęśliwego Nowego Roku!', 'boss', false, false, true);
    }

    const free = !specials.length && !due && !locked() && !rspNear() && !crossNear();
    // pączkowy czwartek (raz na zmianę): najpierw przestają się pojawiać przeszkody,
    // a pączki lecą dopiero, gdy na podłodze przed operatorem nic już nie stoi
    if (!donutDone && !donutPending && passed >= donutAt && free) {
      donutPending = true;
      if (wig) announce('PIEROGI Z WIGILII!', 'ui/pierog', 'Pierogi z wigilii! Łapcie w skoku!'); else announce(TREAT_TXT[0], TREAT, TREAT_TXT[1]);
    }
    if (donutPending && !obstacles.some(o => o.x + o.def.hb[1] * o.w > P.x - 60)) {
      donutPending = false; donutDone = true; donutT = 7; donutNext = 0.2;
    }
    if (donutT > 0) {
      donutT -= dt; donutNext -= dt;
      if (donutT <= 0) nextObs = Math.max(nextObs, speed * 0.8);       // po pączkach chwila oddechu
      if (donutNext <= 0) { donutNext = rnd(0.45, 0.8); const a = IMG[wig ? 'ui/pierog' : TREAT];
        donuts.push({ key: wig ? 'ui/pierog' : undefined, x: W + 60, y: rnd(320, 410), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6, rot: Math.random() * 6 }); }
    }
    for (const d of donuts) {
      d.x -= dx; d.rot += dt * 2;
      if (!d.got && P.air && pb.x1 > d.x + 6 && pb.x0 < d.x + d.w - 6 && pb.y0 < d.y + d.h - 10) {
        d.got = true; sfx.munch();
        burst(d.x + d.w / 2, d.y + d.h / 2, 10, ['#f6b8d0', '#d9893b', '#ffffff'], 260, 80);
        if (d.miko === 'rozga') {
          slowT = Math.max(slowT, 3); say('RÓZGA! WOLNIEJ...', P.x + 40, P.y - 330, '#9aa0a6'); sfx.miss();
          speak('Rózga! Ktoś był niegrzeczny.', 'boss', false, true); continue;
        }
        if (d.miko) { score += 3; say('PREZENT! +3', P.x + 40, P.y - 330, '#f2c230'); continue; }
        if (d.gift) {             // fant sezonowy: tylko punkty
          const pts = GIFT[2] + (CAL.kobiet && female ? 1 : 0); score += pts;
          say(GIFT[1] + ' +' + pts, P.x + 40, P.y - 330, '#ff9ec7'); continue;
        }
        G.donuts++; score++;
        say('MNIAM! +1', P.x + 40, P.y - 330, '#ff9ec7');
        const pg = d.key === 'ui/pierog'; if (pg) pierogi = true;
        if (pg && G.donuts === 3) { say(female ? 'ALE SIĘ NAWPIEPRZAŁAM!' : 'ALE SIĘ NAWPIEPRZAŁEM!', P.x + 60, P.y - 390, '#f2c230', true);
          speak(female ? 'Ale się nawpieprzałam!' : 'Ale się nawpieprzałem!', OPV(), false, false); }
        if (G.donuts >= 3 && !d.rain) { fatT = FAT_TIME; if (G.donuts === 3 && !pg) say('CIĘŻKO SIĘ BIEGA...', P.x + 60, P.y - 390, '#9aa0a6'); }
        if (G.donuts >= 5) unlock('lasuch');
      }
    }
    donuts = donuts.filter(d => !d.got && d.x + d.w > -40);

    // wypłata: koperta z premią (raz na zmianę)
    if (!envDone && passed >= envAt && free && !items.length) {
      envDone = true; const a = IMG['ui/koperta'];
      env = { x: W + 60, y: ITEM_Y - 14, w: a.w * ITEM_S, h: a.h * ITEM_S, ph: 0 };
      announce('WYPŁATA! ŁAP KOPERTĘ!', 'ui/koperta', 'Wypłata! Łapcie kopertę z premią!');
    }
    if (env) {
      env.x -= dx; env.ph += dt;
      if (P.air && pb.x1 > env.x + 8 && pb.x0 < env.x + env.w - 8 && pb.y0 < env.y + env.h - 10) {
        score += ENVELOPE_BONUS; G.env = 1; sfx.coin(); unlock('premia');
        burst(env.x + env.w / 2, env.y + env.h / 2, 22, ['#f2c94c', '#7ec46a', '#ffffff'], 380, 140);
        say('PREMIA +' + ENVELOPE_BONUS + '!', P.x + 40, P.y - 330, '#f2c230'); env = null;
      } else if (env.x + env.w < P.x - 80) {
        env = null; gzMsg('NO TO SIĘ NIE NALEŻAŁO!');
      }
    }

    updateMietek(dt, dx);
    updateDuet(dt);
    updateAudit(dt);
    updatePower(dt, free);
    updatePuddles(dt, dx, free);
    updateLens(dt, pb);
    updateRush(dt);
    updatePrez(dt);
    updateSmoke(dt, free);
    updateSandwiches(dt, dx, pb, free);
    updateKlima(dt, dx, pb, free);
    updateCalendar(dt, dx, pb);
    nightHall += ((shiftNo >= 3 ? 1 : 0) - nightHall) * Math.min(1, dt * 0.8);
    // najlepsze wyniki (do szafki) - nowe nakrycie głowy od razu w trakcie zmiany
    const nb = { ...bestEver, score: Math.max(bestEver.score, score), started: Math.max(bestEver.started, started), streak: Math.max(bestEver.streak, G.maxStreak),
      total: Math.max(bestEver.total, totalBase + started) };
    if (nb.score !== bestEver.score || nb.started !== bestEver.started || nb.streak !== bestEver.streak || nb.total !== bestEver.total) {
      lockerToasts(nb);
      bestEver = nb; LS.set('najlepsze', bestEver);
    }

    // wyzwanie dnia
    if (daily && !goalDone && !goalFailed) {
      if (goal.ok()) { goalDone = true; LS.set('wyzwanie', today()); unlock('ambitny'); sfx.record();
        say('WYZWANIE DNIA ZALICZONE!', W / 2, 260, '#4cc35a'); }
      else if (goal.fail && goal.fail()) { goalFailed = true; say('CEL DNIA PRZEPADŁ...', W / 2, 260, '#9aa0a6'); }
    }
    // osiągnięcia
    if (started >= 100 && G.cigs === 0) unlock('niepalacy');
    if (G.sleeps >= 3) unlock('spioch');
    if (G.maxStreak >= 25) unlock('maszyna');
    if (wallFoto) unlock('zasluzony');
    if (hasMedal) unlock('medal');
    if (recordShown) unlock('rekord');
    if (started >= 200) unlock('dwiescie');
  }

  // ważny komunikat: duży baner z obrazkiem; zwykły: dymek z głośnika (tylko w przerwach)
  function announce(str, icon, spoken, who) { news = { str, icon, big: true, t: 0, dur: 3 }; sfx.chime(); speak(spoken || str, who); }
  function announceSpeak(str) { speak(str); }
  const shiftName2 = n => ['Zmiana poranna', 'Zmiana popołudniowa', 'Zmiana nocna'][n % 3];
  const SHIFT_NAMES = ['RANNA', 'POPOŁUDNIOWA', 'NOCNA'], SHIFT_GEN = ['RANNEJ', 'POPOŁUDNIOWEJ', 'NOCNEJ'];

  // audyt ISO: przez 10 s audytor chodzi za operatorem; włączona maszyna x2, ominięta -3
  function updateAudit(dt) {
    if (!audit && passed >= auditAt && !specials.length && !due && donutT <= 0 && !donutPending && !power && !prez) {
      audit = { t: 0, bad: 0, done: false };
      auditAt = passed + lrint(70, 110);
      announce('AUDYT ISO!', 'postac/audytor', 'Uwaga! Audyt ISO na hali!');
    }
    if (!audit) return;
    audit.t += dt;
    if (!audit.done && audit.t >= AUDIT_TIME) {
      audit.done = true;
      if (!audit.bad) { score += AUDIT_BONUS; say('CERTYFIKAT! +' + AUDIT_BONUS, W / 2, 260, '#4cc35a'); sfx.record(); speak('Certyfikat przyznany.', 'audyt'); }
      else { say('NIEZGODNOŚCI: ' + audit.bad, W / 2, 260, '#e1302b'); speak('Niezgodności: ' + audit.bad + '. Raport idzie do prezesa.', 'audyt'); }
    }
    if (audit.t > AUDIT_TIME + 1.4) audit = null;
  }
  // awaria prądu: kilka sekund ciemności, widać tylko świecące przeszkody i okna maszyn
  function updatePower(dt, free) {
    if (!power && passed >= powerAt && free && donutT <= 0 && !donutPending && !audit && !prez && !rush && pauseT <= 0) {
      power = { t: 0 }; powerAt = passed + lrint(40, 70);
      sfx.powerDown();
    }
    if (!power) return;
    power.t += dt;
    if (power.t >= POWER_TIME && !power.up) { power.up = true; sfx.powerUp(); }
    if (power.t >= POWER_TIME + 0.4) power = null;
  }
  const powerDark = () => {
    if (!power) return 0;
    const t = power.t, fl = (Math.sin(t * 60) > 0 ? 1 : 0.3);
    if (t < 0.45) return 0.86 * fl;                    // mruga i gaśnie
    if (t < POWER_TIME) return 0.86;
    return 0.86 * (1 - (t - POWER_TIME) / 0.4) * fl;  // zapala się z mruganiem
  };
  // rozlane chłodziwo: wbiegnięcie = kilka sekund ślizgu (szybciej, dalsze skoki)
  function updatePuddles(dt, dx, free) {
    if (passed >= nextPuddleAt && free && donutT <= 0 && !donutPending && !obstacles.some(o => o.x > W - 200)) {
      nextPuddleAt = passed + lrint(30, 50);
      puddles.push({ x: W + 40, w: 380, ph: Math.random() * 6 });
    }
    for (const pd of puddles) {
      pd.x -= dx;
      if (!pd.used && !P.air && P.x + 30 > pd.x + 40 && P.x < pd.x + pd.w - 40) {
        pd.used = true;
        if (ups.klapki) { say('KLAPKI TRZYMAJĄ!', P.x + 40, P.y - 330, '#5ad1c4'); continue; }
        slipT = SLIP_TIME; P.slipA = 0.7; sfx.splash();
        say('ŚLISKO!', P.x + 40, P.y - 330, '#5ad1c4');
        burst(P.x + 20, FEET_Y - 4, 16, ['#e8eef2', '#ffffff'], 300, 160);
      }
    }
    puddles = puddles.filter(pd => pd.x + pd.w > -60);
    if (slipT > 0 && !P.air && Math.random() < 0.5)
      particles.push({ x: P.x + rnd(-30, 40), y: FEET_Y - 2, vx: rnd(-260, -80), vy: rnd(-260, -80), r: rnd(2, 4), c: '#8fe0d6', life: 0.4, t: 0 });
  }
  // soczewka wyskoczyła z maszyny: łuk w górę i z powrotem nad operatora - złap w skoku, bo się stłucze
  const GOLD_CHANCE = 0.07, GOLD_POINTS = 20;
  // złota soczewka: ta sama grafika, przyciemniona na złoto (raz policzona)
  function goldLens(k) {
    const ck = 'soczewka_zlota@' + k; let c = cache.get(ck);
    if (!c) {
      const src = sprite('ui/soczewka_pelna', k); c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
      const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(242,180,30,0.62)'; g.fillRect(0, 0, c.width, c.height);
      cache.set(ck, c);
    }
    return c;
  }
  function updateLens(dt, pb) {
    const L = lens; if (!L) return;
    L.t += dt; L.x += L.vx * dt; L.vx -= 400 * dt; L.vy += 700 * dt; L.y += L.vy * dt; L.rot += dt * 7;
    (L.trail = L.trail || []).push([L.x, L.y]); if (L.trail.length > 9) L.trail.shift();
    if (P.air && Math.abs(L.x - P.x) < (ups.magnes ? 120 : 70) && L.y > pb.y0 - 30 && L.y < pb.y1) {
      lens = null;
      if (L.gold) {
        score += GOLD_POINTS; sfx.record(); LS.set('zlote', LS.get('zlote', 0) + 1);
        say('ZŁOTA SOCZEWKA! +' + GOLD_POINTS, P.x + 40, P.y - 330, '#f2c230'); speak('Złota soczewka! Taką widzi się raz na sto lat!', 'boss');
        burst(L.x, L.y, 30, ['#f2c230', '#fff3b0', '#ffffff'], 380, 80); flashA = Math.max(flashA, 0.35); shake(0.25, 8);
        for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, v = rnd(250, 700);
          particles.push({ x: L.x, y: L.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, r: rnd(7, 14), c: i % 2 ? '#fff3b0' : '#f2c230', life: rnd(0.5, 0.9), t: 0, spark: true }); }
        return;
      }
      score += LENS_POINTS; sfx.coin();
      say('SOCZEWKA! +' + LENS_POINTS, P.x + 40, P.y - 330, '#7fd3ff');
      burst(L.x, L.y, 12, ['#bfe3f2', '#ffffff'], 260, 60);
      return;
    }
    if (L.y >= FEET_Y - 8) {
      lens = null; sfx.glass(); buzz(40);
      burst(L.x, FEET_Y - 8, 22, ['#bfe3f2', '#ffffff', '#8fb3d1'], 340, 260);
      say(L.gold ? 'ZŁOTA... TRZASK!' : 'TRZASK!', Math.max(140, L.x), FEET_Y - 120, '#e1302b');
      speak(L.gold ? 'Złota soczewka! Moja premia!' : 'Soczewka za trzy stówy!', 'boss');
    }
  }

  // przeszkoda wjeżdża na ekran: wózek turkocze, wariat z BHP krzyczy
  function seen(o) {
    if (o.def.move) sfx.rattle();
    if (o.def.tape) {
      const str = o.def.over ? 'STREFA BHP! CZOŁGAĆ SIĘ!' : 'STREFA BHP! SKAKAĆ!';
      say(str, Math.min(W - 280, o.x + 160), MACH_BASE_Y - 380, '#ff8a1e', true);
      if (Math.random() < 0.6) speak(o.def.over ? 'Na dół! Czołgać się!' : 'Hop! Hop! Skakać!', 'wariat', false, true);
    }
  }
  // pilne zlecenie: 8 maszyn w 20 s
  function updateRush(dt) {
    if (!rush && passed >= rushAt && !specials.length && !due && !audit && !power && !prez && donutT <= 0 && !donutPending) {
      rush = { t: 0, n: 0, done: '' }; rushAt = passed + lrint(55, 85);
      announce('PILNE ZLECENIE!', 'postac/kierownik', 'Pilne zlecenie! Osiem maszyn w dwadzieścia sekund!', 'boss');
    }
    if (!rush) return;
    rush.t += dt;
    if (!rush.done && rush.n >= RUSH_N) {
      rush.done = 'ok'; rush.end = rush.t; score += RUSH_BONUS; sfx.record();
      say('ZLECENIE WYKONANE! +' + RUSH_BONUS, W / 2, 260, '#4cc35a'); speak('No i to rozumiem! Klient zadowolony!', 'boss');
    } else if (!rush.done && rush.t >= RUSH_TIME) {
      rush.done = 'fail'; rush.end = rush.t; score = Math.max(0, score - RUSH_FINE); counterFlash = 1; sfx.miss();
      say('-' + RUSH_FINE + ' ZLECENIE PRZEPADŁO', W - 260, 190, '#e1302b');
      news = { str: 'KIEROWNIK: DO MNIE NA DYWANIK!', big: false, t: 0, dur: 3.6 }; sfx.chime();
      setTimeout(() => speak('Do mnie na dywanik!', 'boss'), 900);
    }
    if (rush.done && rush.t > rush.end + 1.5) rush = null;
  }
  // wizytacja prezesa z delegacją (raz na grę): pomyłki kosztują podwójnie
  function updatePrez(dt) {
    // prezes: pierwszy raz od 70 minionej maszyny, potem co jakiś czas (losowo)
    if (!prez && passed >= prezAt && !specials.length && !due && !audit && !rspNear() && !crossNear() && !power && !rush && donutT <= 0 && !donutPending && !klima && !gz && !mietek && !duet && zakazT <= 0 && nvgT <= 0 && !nvgItem) {
      prez = { t: 0, bad: 0, done: false }; prezDone = true; prezAt = passed + lrint(45, 90);
      announce('WIZYTACJA PREZESA!', 'postac/prezes', 'Uwaga! Prezes na hali!', 'boss');
      setTimeout(() => { if (prez) speak('Zobaczymy, co tu się wyprawia.', 'prezes', true); }, 3200);
    }
    if (!prez) return;
    prez.t += dt;
    if (!prez.done && prez.t >= PREZ_TIME) {
      prez.done = true;
      if (!prez.bad) { score += PREZ_BONUS; sfx.record(); say('PREZES ZADOWOLONY! +' + PREZ_BONUS, W / 2, 260, '#4cc35a'); speak('Premia dla całej zmiany!', 'prezes'); }
      else { say('PREZES NIEZADOWOLONY...', W / 2, 260, '#e1302b'); speak('O podwyżkach zapomnijcie!', 'prezes'); }
    }
    if (prez.t > PREZ_TIME + 2) prez = null;
  }
  // awaria maszyny: dymi - trzeba ją włączyć (wskoczyć w okno), inaczej chmura pyłu polerskiego
  function updateSmoke(dt, free) {
    if (passed >= smokeAt && free && !power && pauseT <= 0) {
      const m = machines.find(m => !m.running && !m.missed && m.x + m.def.zone[0] * m.w > W * 0.62 && m.x + m.def.zone[1] * m.w < W - 30);
      if (m) {
        m.smoking = 0; smokeAt = passed + lrint(25, 45); sfx.alarm();
        say('MASZYNA DYMI!', m.x + m.w / 2, MACH_BASE_Y - m.h - 60, '#ff8a1e', true);
        speak('Maszyna dymi! Włączaj ją, szybko!', 'boss', false, true);
      }
    }
    for (const m of machines) if (m.smoking !== undefined) {
      m.smoking += dt;
      if (Math.random() < dt * 14) smoke.push({ x: m.x + m.w * rnd(0.3, 0.7), y: MACH_BASE_Y - m.h * 0.92, vx: rnd(-60, 60), vy: rnd(-170, -90), r: rnd(9, 16), t: 0, life: rnd(1, 1.6), dark: true });
    }
    if (dust) { dust.t += dt; if (dust.t > DUST_TIME) dust = null; }
  }
  function boom(m) {
    dust = { t: 0, x: m.x + m.w / 2 }; sfx.boom(); shake(0.6, 16); buzz(120);
    say('BUUUM! PYŁ POLERSKI!', W / 2, 220, '#ffffff');
    burst(m.x + m.w / 2, MACH_BASE_Y - m.h * 0.6, 30, ['#ffffff', '#e8e4da', '#cfc8bb'], 520, 200);
  }
  // przerwa śniadaniowa: kanapki do złapania; kto do fajrantu nic nie zje, ten głodny (słabszy skok)
  function updateSandwiches(dt, dx, pb, free) {
    if (!sandQ && passed >= breakfastAt && free && donutT <= 0 && !donutPending && !env) {
      sandQ = 3; sandNext = 0.4; breakfastAt = Math.ceil((shiftNo + 1) * SHIFT_LEN) + lrint(14, 30);
      if (wig) announce('CZAS NA ŚLEDZIKA!', 'ui/sledz', 'Czas na śledzika!');
      else announce('PRZERWA ŚNIADANIOWA!', 'ui/kanapka', 'Przerwa śniadaniowa! Łapcie kanapki!');
    }
    if (hungry && !sandQ && passed >= hungrySandAt && free) { sandQ = 1; sandNext = 0; hungrySandAt = passed + lrint(10, 16); }
    if (sandQ > 0 && (sandNext -= dt) <= 0 && !items.some(it => it.x > W - 260)) {
      const key = wig ? 'ui/sledz' : 'ui/kanapka', a = IMG[key];      // wigilia: śledzik zamiast kanapki
      sandwiches.push({ key, x: W + 60, y: ITEM_Y - rnd(0, 30), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6 });
      sandQ--; sandNext = rnd(1.1, 1.8);
    }
    for (const sw of sandwiches) {
      sw.x -= dx;
      if (!sw.got && P.air && pb.x1 > sw.x + 8 && pb.x0 < sw.x + sw.w - 8 && pb.y0 < sw.y + sw.h - 10) {
        sw.got = true; ate = true; score++; sfx.munch();
        burst(sw.x + sw.w / 2, sw.y + sw.h / 2, 12, ['#e8b86a', '#6fbf4a', '#f29a9a'], 280, 80);
        say(hungry ? 'NAJEDZONY! +1' : sw.key === 'ui/sledz' ? 'ŚLEDZIK! +1' : 'KANAPKA! +1', P.x + 40, P.y - 330, '#f2c230');
        if (hungry) { hungry = false; sandQ = 0; }
      }
    }
    sandwiches = sandwiches.filter(sw => !sw.got && sw.x + sw.w > -40);
  }
  // kalendarz zakładowy: święta, prima aprilis, tłusty czwartek
  // Mikołajki: Mikołaj (kierownik w czapce, z workiem) idzie korytarzem i rzuca prezenty - co czwarty to rózga
  function updateSanta(dt) {
    if (!santa) {
      if ((santaNext -= dt) <= 0 && !prez && pauseT <= 0) { santa = { x: W + 220, t: 0, next: 0.9 }; speak('Ho ho ho! Kto był grzeczny, łapie prezenty!', 'boss', false, true); }
      return;
    }
    const sa = santa; sa.t += dt; sa.x -= 250 * dt;
    if ((sa.next -= dt) <= 0) {
      sa.next = rnd(0.7, 1.1);
      if (sa.x > P.x + 260 && sa.x < W - 40 && !donuts.some(d => Math.abs(d.x - sa.x) < 130)) {
        const rz = Math.random() < 0.25, key = rz ? 'ui/rozga' : 'ui/prezent', a = IMG[key];
        donuts.push({ x: sa.x - 60, y: rnd(320, 410), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6, rot: Math.random() * 6, rain: true, key, miko: rz ? 'rozga' : 'prezent' });
        burst(sa.x - 40, MACH_BASE_Y - 220, 8, rz ? ['#7a4a26', '#e1302b'] : ['#e1302b', '#f2c230', '#ffffff'], 220, 60);
      }
    }
    if (sa.x < -320) { santa = null; santaNext = rnd(8, 13); }
  }
  function drawSanta() {
    const sa = santa, k = S * 0.9, fy = MACH_BASE_Y + 34, a = IMG['postac/kierownik_lewo'], rig = npcData('kierownik'), sph = sa.t * 8 / (2 * Math.PI);
    const bob = pauseT > 0 ? 0 : rig ? 3 * Math.cos(4 * Math.PI * sph) * k : Math.abs(Math.sin(sa.t * 8)) * -5;
    const ox = sa.x - 235 * k, oy = fy - 590 * k + bob;
    ctx.fillStyle = '#9a6a35'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;            // worek na plecach
    ctx.beginPath(); ctx.ellipse(ox + 330 * k, oy + 300 * k, 78 * k, 96 * k, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox + 300 * k, oy + 212 * k); ctx.lineTo(ox + 360 * k, oy + 222 * k); ctx.stroke();
    if (rig) drawNpc('kierownik', sa.x, fy, k, true, sph, pauseT > 0 ? 0 : 1);
    else ctx.drawImage(sprite('postac/kierownik_lewo', k), ox, oy, a.w * k, a.h * k);
    ctx.save(); ctx.translate(ox + 226 * k, oy + 172 * k); ctx.rotate(-0.12);
    ctx.drawImage(sprite('ui/glowa_mikolaj', k), -130 * k, -190 * k, 260 * k, 260 * k); ctx.restore();
    if (sa.t < 2.5 || Math.floor(sa.t / 1.6) % 3 === 0) outlined(sa.t < 2.5 ? 'MIKOŁAJ!' : 'HO HO HO!', sa.x, fy - 380, 28, '#ff6b5e');
  }
  // ocena Mikołaja na koniec zmiany
  function mikoJudge() {
    if (!CAL.mikolajki || started < 1) return;
    const missed = G.missed || 0;
    mikoVerdict = started >= 20 && missed <= Math.max(2, Math.floor(started * 0.1)) ? 'g' : 'n';
    if (mikoVerdict === 'g') { grantFlag('mikolaj'); setTimeout(() => speak('Grzeczny! Prezent w szafce!', 'boss', false, false, true), 1200); }
    else { protocol[3] = 'Wnioski: Mikołaj przyznaje rózgę.'; setTimeout(() => speak('Niegrzeczny! Rózga w protokole.', 'boss', false, false, true), 1200); }
  }
  function updateCalendar(dt, dx, pb) {
    if (!calShown && time > 1.2 && !news) {
      calShown = true;
      if (wig) announce('WIGILIA PRACOWNICZA!', 'ui/prezent', 'Wigilia pracownicza! Najpierw stół, potem robota.', 'boss');
      else if (CAL.mikolajki) announce('MIKOŁAJKI!', 'ui/prezent', 'Mikołajki! Mikołaj sprawdza, kto był grzeczny na zmianie. Kierownik też.', 'boss');
      else if (CAL.sylwester) announce('SYLWESTER NA HALI!', 'ui/glowa_korona', 'Sylwester! Kto dociągnie do północy na zegarze zmiany, zobaczy fajerwerki.', 'boss');
      else if (CAL.wigilia) announce('WIGILIA ZAKŁADOWA!', 'ui/prezent', 'Wigilia zakładowa! Prezes przyjdzie podzielić się opłatkiem.', 'boss');
      else if (CAL.xmas) announce('WESOŁYCH ŚWIĄT!', 'ui/glowa_mikolaj', 'Wesołych świąt od zarządu! Premii nie będzie.', 'boss');
      else if (CAL.april) announce('PRIMA APRILIS!', 'ui/paczek', 'Prima aprilis! Dziś przeszkody jadą w drugą stronę!');
      else if (CAL.fat) announce('TŁUSTY CZWARTEK!', 'ui/paczek', 'Tłusty czwartek! Pączki przez całą zmianę!');
      else if (CAL.easter) announce('WESOŁEGO ALLELUJA!', 'ui/jajko', 'Wesołych świąt wielkanocnych! Zamiast pączków łapiemy pisanki!', 'boss');
      else if (CAL.halloween) announce('HALLOWEEN NA HALI!', 'ui/dynia', 'Halloween na hali! Kierownik przebrał się za kierownika.');
      else if (CAL.nowyrok) announce('SZCZĘŚLIWEGO NOWEGO ROKU!', 'ui/glowa_korona', 'Postanowienie noworoczne: zero przestojów.', 'boss');
      else if (CAL.walentynki) announce('WALENTYNKI NA HALI!', 'ui/serce', 'Walentynki na hali! Grażyna zamiast protokołów rozdaje walentynki.');
      else if (CAL.kobiet) announce('DZIEŃ KOBIET!', 'ui/tulipan', 'Dzień Kobiet! Kierownik rozdaje tulipany, operatorki dostają premię!', 'boss');
      else if (CAL.majowka) announce('MAJÓWKA!', 'ui/kielbaska', 'Majówka! Kto ma grilla, ten ma przerwę. Ale nie wy.');
      else if (CAL.wakacje) announce('WAKACJE!', 'ui/lody', 'Komunikat: urlopy przesunięte na wrzesień.');
      else if (CAL.lato) announce('LATO NA HALI!', 'ui/lody', 'Lato! Iwona grzeje częściej niż zwykle.');
      else if (CAL.grzyby) announce('GRZYBOBRANIE!', 'ui/grzyb', 'Wrzesień! Kto znajdzie prawdziwka, ten ma wolne. Żartowałem.', 'boss');
      else if (CAL.niepodl) announce('11 LISTOPADA!', 'ui/rogal', 'Jedenasty listopada! Łapcie rogale świętomarcińskie!');
      else if (CAL.andrzejki) { announce('ANDRZEJKI! WOSK WRÓŻY: ' + wrozba + ' MASZYN', 'ui/wosk', 'Andrzejki! Wosk wróży: dziś włączysz ' + wrozba + ' maszyn.'); }
    }
    // andrzejki: wróżba z wosku się spełniła
    if (CAL.andrzejki && !wrozbaDone && started >= wrozba) {
      wrozbaDone = true; score += 10; counterFlash = 1; sfx.record();
      say('WRÓŻBA SPEŁNIONA! +10', W / 2, 260, '#f2c230'); speak('Wróżba spełniona! Wosk nie kłamie.');
    }
    if (CAL.mikolajki) updateSanta(dt);
    // fanty sezonowe (serduszka, tulipany, kiełbaski, lody, grzyby, rogale)
    if (GIFT && donutT <= 0 && (giftNext -= dt) <= 0) {
      giftNext = rnd(2.4, 3.8);
      if (!items.some(it => it.x > W - 300) && !sandwiches.some(sw => sw.x > W - 300) && !donuts.some(d => d.x > W - 300) && !env) {
        const a = IMG[GIFT[0]];
        donuts.push({ x: W + 60, y: rnd(320, 410), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6, rot: Math.random() * 6, rain: true, key: GIFT[0], gift: true });
      }
    }
    if ((CAL.fat || CAL.easter) && donutT <= 0 && (rainNext -= dt) <= 0) {       // deszcz pączków przez całą grę (bez ciężkości)
      rainNext = rnd(1.4, 2.6);
      if (!items.some(it => it.x > W - 300) && !sandwiches.some(sw => sw.x > W - 300) && !env) {
        const a = IMG[TREAT];
        donuts.push({ x: W + 60, y: rnd(320, 410), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6, rot: Math.random() * 6, rain: true });
      }
    }
  }

  // ------------------------------------------------------------ klimatyzacja: mróz / upał
  function klimaMul() {
    let k = 1;
    if (hot() && coolT <= 0) k *= HEAT_MUL * (gooT > 0 ? GOO_MUL : 1);
    if (P.doze > 0) k *= DOZE_MUL;
    return k;
  }
  function wakeUp() {
    P.doze = 0; P.dozeM = null; dozeNext = rnd(5, 8); sfx.jump();
    say('POBUDKA!', P.x + 60, P.y - 340, '#f2c230');
  }
  function updateNvg(dt, dx, pb) {
    if (passed >= nvgAt && !nvgItem && nvgT <= 0 && !items.some(it => it.x > W - 300) && !sandwiches.some(sw => sw.x > W - 300) && !bottles.some(b => b.x > W - 300)) {
      const a = IMG['ui/nvg']; nvgItem = { x: W + 60, y: ITEM_Y - rnd(0, 30), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6 };
      nvgAt = passed + lrint(20, 50);
    }
    if (nvgItem) {
      const b = nvgItem; b.x -= dx;
      if (P.air && pb.x1 > b.x + 8 && pb.x0 < b.x + b.w - 8 && pb.y0 < b.y + b.h - 10) {
        nvgItem = null; nvgT = NVG_TIME; nvgFly = null; sfx.powerUp();
        // w noktowizji tylko maszyny: przeszkody przed operatorem znikają
        obstacles = obstacles.filter(o => {
          if (o.x + o.def.hb[1] * o.w < P.x - 60) return true;
          burst(o.x + o.w / 2, FEET_Y - 90, 12, ['#7dff6a', '#eaffe4', '#bdbdbd'], 300, 80); return false;
        });
        burst(b.x + b.w / 2, b.y + b.h / 2, 18, ['#7dff6a', '#eaffe4', '#2e322c'], 340, 100);
        say('NOKTOWIZJA!', P.x + 40, P.y - 330, '#7dff6a');
        speak('Ja pierdolę, ale jazda!', OPV());
      } else if (b.x + b.w < -40) nvgItem = null;
    }
    if (nvgT > 0) {
      nvgT -= dt;
      if (nvgT <= 0) { nvgT = 0; nextObs = Math.max(nextObs, speed * 0.8); sfx.throwCup(); nvgFly = { x: P.x + 40, y: P.y - 300, vx: 120, vy: -980, r: 0 }; say('ZDJĄŁ GOGLE!', P.x + 40, P.y - 330, '#ffffff'); }
    }
    if (nvgFly) {
      const f = nvgFly; f.vy += 2200 * dt; f.x += f.vx * dt - dx; f.y += f.vy * dt; f.r -= 9 * dt;
      if (f.y > FEET_Y + 100 || f.x < -200) nvgFly = null;
    }
  }
  function updateKlima(dt, dx, pb, free) {
    // start: ktoś dorwał pilota
    if (!klima && passed >= klimaAt && free && !prez && !rush && !audit && !power && donutT <= 0 && !donutPending && !dust) {
      const kind = klimaCold ? 'zimno' : 'goraco'; klimaCold = Math.random() < (CAL.lato ? 0.25 : 0.5);    // każdy tryb losowy (latem częściej upał)
      klima = { kind, t: 0, hit: false, at: passed };
      announce(kind === 'zimno' ? 'MRÓZ NA HALI! −5°C' : 'UPAŁ NA HALI! +45°C', 'ui/pilot', KLIMA_LINES[kind]);
      say('KTOŚ ZNOWU ZMIENIŁ TEMPERATURĘ!', W / 2, 330, kind === 'zimno' ? '#7fd3ff' : '#ff8a1e');
      gooNext = 0.3; bottleNext = 1; dozeNext = rnd(1.2, 2.2); coolT = 0;
      if (kind === 'goraco') photos.push({ x: W + 40, fan: true, y: 450 }, { x: W + 1040, fan: true, y: 450 });
    }
    const target = klima && klima.t < KLIMA_TIME ? 1 : 0;
    klimaK += (target - klimaK) * Math.min(1, dt * (target ? 2.5 : 1));
    coolT = Math.max(0, coolT - dt); gooT = Math.max(0, gooT - dt);
    // lód: poślizg po lądowaniu, potem powrót na miejsce
    if (P.skid > 0) {
      P.x = Math.min(PLAYER_X + 110, P.x + P.skid * dt); P.skid *= Math.exp(-3.2 * dt); if (P.skid < 20) P.skid = 0;
      if (!P.air && Math.random() < 0.5) particles.push({ x: P.x + rnd(-20, 30), y: FEET_Y - 4, vx: rnd(-260, -80), vy: rnd(-260, -80), r: rnd(3, 5), c: '#dff4ff', life: 0.4, t: 0 });
    } else if (P.x > PLAYER_X) P.x = Math.max(PLAYER_X, P.x - 90 * dt);
    // goo i butelki jadą razem z podłogą
    for (const g of goo) g.x -= dx;
    goo = goo.filter(g => g.x + g.w > -60);
    for (const b of bottles) {
      b.x -= dx;
      if (!b.got && P.air && pb.x1 > b.x + 8 && pb.x0 < b.x + b.w - 8 && pb.y0 < b.y + b.h - 10) {
        b.got = true; coolT = COOL_TIME; score++; sfx.splash();
        burst(b.x + b.w / 2, b.y + b.h / 2, 16, ['#bfe6fb', '#ffffff', '#2f6fd6'], 320, 100);
        say('ZIMNA WODA! +1', P.x + 40, P.y - 330, '#7fd3ff');
      }
    }
    bottles = bottles.filter(b => !b.got && b.x + b.w > -40);
    updateNvg(dt, dx, pb);
    if (!klima) return;
    klima.t += dt;
    if (cold()) {
      if ((breathT -= dt) <= 0) { breathT = 0.8; smoke.push({ x: P.x + 52, y: P.y - 190, vx: 160, vy: -20, r: 7, t: 0, life: 0.9 }); }
    }
    if (hot()) {
      if (coolT <= 0 && (sweatT -= dt) <= 0) { sweatT = 0.22; particles.push({ x: P.x + rnd(0, 50), y: P.y - rnd(250, 290), vx: rnd(-180, 80), vy: rnd(-320, -140), r: rnd(3, 5), c: '#7fc8ea', life: 0.6, t: 0 }); }
      if ((gooNext -= dt) <= 0) { goo.push({ x: W + 60, w: rnd(150, 250), ph: Math.random() * 6 }); gooNext = rnd(1.3, 2.4); }
      if (!P.air && coolT <= 0 && goo.some(g => P.x + 20 > g.x && P.x - 20 < g.x + g.w)) {
        if (gooT <= 0) say('KLEI SIĘ!', P.x + 40, P.y - 300, '#c98a3a');
        gooT = 0.35;
      }
      if ((bottleNext -= dt) <= 0) {
        bottleNext = rnd(3.5, 5.5);
        if (!items.some(it => it.x > W - 300) && !sandwiches.some(sw => sw.x > W - 300)) {
          const a = IMG['ui/woda']; bottles.push({ x: W + 60, y: ITEM_Y - rnd(0, 30), w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6 });
        }
      }
      // drzemka na stojąco przy maszynie (trzeba stuknąć, żeby obudzić)
      if (P.doze > 0) {
        P.doze -= dt;
        if (P.doze <= 0) {
          P.doze = 0; if (P.dozeM) P.dozeM.slept = true; P.dozeM = null; dozeNext = rnd(5, 8);
          say('ZASPAŁ!', P.x + 60, P.y - 340, '#e1302b'); speak('Spać to w domu!', 'boss');
        }
      } else if (coolT <= 0 && !P.air && P.slide <= 0 && free && (dozeNext -= dt) <= 0) {
        const m = machines.find(m => !m.running && !m.missed && !m.slept && m.x + m.def.zone[0] * m.w > P.x + 200 && m.x + m.def.zone[0] * m.w < P.x + 900);
        const clear = !obstacles.some(o => o.x + o.w > P.x - 40 && o.x < P.x + 420);
        if (m && clear) { P.doze = DOZE_TIME; P.dozeM = m; P.buf = 0; sfx.miss(); }
        else dozeNext = 0.4;
      }
    } else if (P.doze > 0) { P.doze = 0; P.dozeM = null; }
    // koniec: pilot odzyskany
    if (klima.t >= KLIMA_TIME && !klima.done) {
      klima.done = true; P.doze = 0; P.dozeM = null;
      say(klima.kind === 'zimno' ? 'ODWILŻ!' : 'CHŁODNIEJ...', W / 2, 260, '#ffffff');
      speak('Pilot odzyskany. Temperatura wraca do normy. Sprawca nieznany.');
      if (!klima.hit) { grantFlag(klima.kind === 'zimno' ? 'frost' : 'heat'); say('BEZ UDERZENIA! BLUZA W SZAFCE', W / 2, 320, '#4cc35a'); }
      if (lr() < 0.35) setTimeout(() => { if (state === 'play') gzMsg('PROTOKÓŁ ZA PILOTA!'); }, 3500);
    }
    if (klima.t >= KLIMA_TIME + 3) { klimaAt = Math.max(passed + 5, klima.at + lrint(25, 35)); klima = null; }
  }
  // szron na maszynach, lód na podłodze, rozpuszczona podłoga (rysowane za operatorem)
  function drawKlimaBack(t) {
    const k = klimaK; if (k < 0.01 || !klima) return;
    ctx.save();
    if (klima.kind === 'zimno') {
      ctx.fillStyle = `rgba(200,232,255,${0.32 * k})`; ctx.fillRect(0, 744, W, H - 744);
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const x = ((i * 233 + floorX) % (W + 300) + W + 300) % (W + 300) - 150, y = 790 + (i * 37) % 90;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y - 10); ctx.stroke(); }
      for (const m of machines) {
        if (m.x > W || m.x + m.w < 0) continue;
        const x0 = m.x + m.def.body[0] * m.w, x1 = m.x + m.def.body[1] * m.w, top = MACH_BASE_Y - m.h + 4;
        ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(210,236,255,0.28)'; ctx.fillRect(x0, top, x1 - x0, m.h - 4);
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x0 - 6, top + 12);
        for (let x = x0; x <= x1 + 6; x += 22) ctx.quadraticCurveTo(x + 11, top - 16 - ((x * 7) % 9), x + 22, top + 2);
        ctx.lineTo(x1 + 6, top + 14); ctx.lineTo(x0 - 6, top + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d6f1ff';
        for (let x = x0 + 10, i = 0; x < x1 - 6; x += 26, i++) {
          const L = 10 + ((i * 37 + Math.floor(m.x / 1000)) % 5) * 7;
          ctx.beginPath(); ctx.moveTo(x - 6, top + 12); ctx.lineTo(x + 6, top + 12); ctx.lineTo(x, top + 12 + L); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else {
      for (const g of goo) {
        const cx = g.x + g.w / 2, cy = FEET_Y + 14;
        ctx.globalAlpha = Math.max(k, 0.6);
        ctx.fillStyle = '#4a3322'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(cx, cy, g.w / 2, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,220,170,0.5)'; ctx.beginPath(); ctx.ellipse(cx - g.w * 0.2, cy - 6, g.w * 0.12, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6b4a30';
        for (let i = 0; i < 3; i++) { const r = 4 + 3 * Math.abs(Math.sin(t * 2 + g.ph + i * 2)); ctx.beginPath(); ctx.arc(cx - g.w * 0.3 + i * g.w * 0.3, cy + 2, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  // płatki śniegu / falujące powietrze, oddech, ciągnąca się maź, ZZZ (przed operatorem)
  function drawKlimaFront(t) {
    const k = klimaK; if (k < 0.01 || !klima) return;
    ctx.save();
    if (klima.kind === 'zimno') {
      ctx.fillStyle = `rgba(120,175,255,${0.13 * k})`; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(255,255,255,${0.85 * k})`;
      for (let i = 0; i < 46; i++) {
        const x = ((i * 137 + t * (30 + (i % 5) * 12) + Math.sin(t + i) * 30) % W + W) % W, y = ((i * 211 + t * (70 + (i % 7) * 15)) % H);
        ctx.beginPath(); ctx.arc(x, y, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = `rgba(255,140,40,${0.14 * k})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(255,255,255,${0.22 * k})`; ctx.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
        const x = (i * 173) % W, y0 = H - ((t * 90 + i * 97) % 600);
        ctx.beginPath();
        for (let y = 0; y < 120; y += 10) { const xx = x + Math.sin((y0 + y) / 22 + t * 3 + i) * 10; if (y) ctx.lineTo(xx, y0 + y); else ctx.moveTo(xx, y0 + y); }
        ctx.stroke();
      }
      if (gooT > 0 && !P.air) {          // maź ciągnie się za klapkiem
        ctx.strokeStyle = '#4a3322'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(P.x - 10, FEET_Y - 4); ctx.quadraticCurveTo(P.x - 40, FEET_Y - 40, P.x - 70, FEET_Y + 4); ctx.stroke();
      }
      if (P.doze > 0) {
        const z = (t * 1.5) % 1;
        for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - ((z + i / 3) % 1); outlined('Z', P.x + 60 + ((z + i / 3) % 1) * 60, P.y - 310 - ((z + i / 3) % 1) * 90, 30 + i * 8, '#ffffff'); }
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 10);
        outlined('ZASYPIA! STUKNIJ!', P.x + 60, P.y - 440, 34, '#f2c230');
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }
  // wiatrak na ścianie (w upale kręci się jak szalony)
  function drawFan(x, y, t) {
    const r = 62, sp = klima && klima.kind === 'goraco' ? 28 : 3;
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    ctx.fillStyle = '#c9ced6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
    ctx.fillRect(-10, r - 4, 20, 40); ctx.strokeRect(-10, r - 4, 20, 40);
    ctx.fillStyle = 'rgba(230,236,242,0.9)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.rotate(t * sp);
    ctx.fillStyle = '#7fb3e8';
    for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -30, 15, 28, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(27,23,20,0.5)'; ctx.lineWidth = 2;
    for (let a = 0; a < 8; a++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a * Math.PI / 4) * r, Math.sin(a * Math.PI / 4) * r); ctx.stroke(); }
    ctx.fillStyle = '#e1302b'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // komunikaty z imionami graczy ze wspólnej tablicy
  const capName = n => String(n).charAt(0) + String(n).slice(1).toLowerCase();
  function netRadio() {
    if (!NET.ok) return [];
    const m = NET.rows.mies, w = NET.rows.tydz, d = NET.rows.dzien, out = [];
    if (m[0]) out.push('Uwaga! ' + capName(m[0].n) + ' prowadzi w tym miesiącu z wynikiem ' + m[0].s + '! Reszta do roboty!');
    if (m[1]) out.push('Gratulacje dla: ' + capName(m[1].n) + '. Drugie miejsce na tablicy w tym miesiącu.');
    if (m[2]) out.push(capName(m[2].n) + ' na trzecim miejscu. Kierownik mówi: stać cię na więcej.');
    if (w[0]) out.push(capName(w[0].n) + ' przewodzi w tym tygodniu. Kto to zatrzyma?');
    if (d[0]) out.push('W wyzwaniu dnia prowadzi ' + capName(d[0].n) + '. Wynik: ' + d[0].s + '.');
    if (NET.crown) out.push('Pracownik Tygodnia: ' + capName(NET.crown) + '. Korona na tablicy, kawa dalej płatna.');
    return out;
  }
  function radioChatter(kind) {
    if (news || time - lastNewsT < 10) return;
    lastNewsT = time;
    const nl = netRadio(), str = nl.length && Math.random() < 0.4 ? nl[Math.floor(Math.random() * nl.length)] : RADIO_TEXTS[Math.floor(Math.random() * RADIO_TEXTS.length)];
    news = { str, big: false, t: 0, dur: Math.max(DUR[kind], 3.8) }; sfx.chime();
    setTimeout(() => speak(str), 900);         // najpierw ding-dong, potem głos
  }

  // lektor: przeglądarka czyta komunikaty po polsku (jeśli ma polski głos)
  let lektor = LS.get('lektor', true), plVoice = null;
  const hasTts = 'speechSynthesis' in window;
  function pickVoice() {
    if (!hasTts) return;
    const vs = speechSynthesis.getVoices().filter(v => /^pl/i.test(v.lang));
    plVoice = vs.find(v => v.localService) || vs[0] || null;
  }
  if (hasTts) { pickVoice(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pickVoice); }
  // who: '' radiowęzeł, 'boss' kierownik (nisko, wrzaskliwie), 'gz' Grażyna (wysoko), 'mietek' (szybko, z werwą)
  // queue = nie przerywa poprzedniej kwestii
  const VOICES = { '': [1.05, 0.8], boss: [1.2, 0.45], gz: [1.1, 1.6], mietek: [1.3, 0.7], audyt: [0.9, 0.6], op: [1.15, 0.9], opk: [1.15, 1.35], prezes: [0.85, 0.3], wariat: [1.5, 1.4], szl: [1.1, 0.5], palacz: [0.8, 0.1], robot: [0.95, 0.05], chrypa: [0.85, 0.25], chrypak: [0.85, 0.75] };
  const OPV = () => female ? 'opk' : 'op';
  // low = mało ważne (okrzyk przy maszynie): nie przerywa, gdy ktoś już mówi
  // lektor: kwestia, która zaczęła się pierwsza, wybrzmiewa do końca - kolejne w tym czasie są pomijane
  let talking = false, talkTimer = 0;
  function speak(str, who, queue, low, any) {
    if (!hasTts || !lektor || !musicOn || paused || (state !== 'play' && !any)) return;
    try { if (talking || speechSynthesis.speaking || speechSynthesis.pending) return; } catch (e) { return; }
    if (!plVoice) pickVoice();
    if (!plVoice) return;
    // napisy są WIELKIMI literami - syntezator mógłby je literować, więc czyta zwykłe zdanie
    if (str === str.toUpperCase()) str = str.charAt(0) + str.slice(1).toLowerCase();
    str = str.replace(/\bbhp\b/gi, 'BHP').replace(/\biso\b/gi, 'ISO');
    try {
      const u = new SpeechSynthesisUtterance(str);
      u.voice = plVoice; u.lang = plVoice.lang; const vc = VOICES[who || ''] || VOICES['']; u.rate = vc[0]; u.pitch = vc[1]; u.volume = 1;
      const done = () => { talking = false; clearTimeout(talkTimer); };
      u.onend = done; u.onerror = done;
      talking = true; clearTimeout(talkTimer);
      talkTimer = setTimeout(done, 1500 + str.length * 110 / vc[0]);     // zabezpieczenie, gdyby przeglądarka nie zgłosiła końca
      speechSynthesis.speak(u);
    } catch (e) { /* */ }
  }
  function hush() { talking = false; clearTimeout(talkTimer); if (hasTts) try { speechSynthesis.cancel(); } catch (e) { /* */ } }
  function toggleLektor() { lektor = !lektor; LS.set('lektor', lektor); if (!lektor) hush(); else speak('Lektor włączony.'); }

  function unlock(id) {
    if (achieved[id]) return;
    achieved[id] = true; LS.set('osiagniecia', achieved);
    const a = ACH.find(x => x[0] === id);
    toasts.push({ title: 'OSIĄGNIĘCIE', str: a[1], sub: a[2], t: 0 }); setTimeout(sfx.ach, 200);
  }

  // Grażyna wychyla się z gotowym tekstem (np. przegapiona premia)
  function gzMsg(str) {
    if (gz) { gzSay(str, '#ffd84d'); return; }
    const sp = duet || prez ? null : grazynaSpot();
    if (sp) { gz = { ...sp, t: 0, caught: false, nice: false, msg: str }; lastGz = passed; }
    else { say(str, W / 2, 300, '#ffd84d'); speak(str, 'gz'); }
  }

  // Mietek z drugiej zmiany: dobiega, biegnie obok, włącza (albo podbiera) maszynę i ucieka
  function updateMietek(dt, dx) {
    if (!mietek && passed >= nextMietekAt && !specials.length && !due && !duet && !prez) {
      mietek = { x: -140, y: FEET_Y, vy: 0, air: false, phase: 'in', t: 0, anim: 0, help: lr() < 0.6, target: null };
      nextMietekAt = passed + lrint(55, 85);
      say('MIETEK Z DRUGIEJ ZMIANY!', W / 2, 240, '#7fb3ff');
      speak('Mam poler w żyłach!', 'mietek');
    }
    const M = mietek; if (!M) return;
    M.t += dt; M.anim += dt * speed / 480;
    M.sq = Math.max(0, (M.sq || 0) - dt);
    if (M.air) { M.vy += GRAV * dt; M.y += M.vy * dt; if (M.y >= FEET_Y) { M.y = FEET_Y; M.vy = 0; M.air = false; M.sq = 0.16; if (M.done) M.phase = 'out'; } }
    const mjump = () => { if (!M.air) { M.vy = -JUMP_V; M.air = true; } };
    if (M.phase === 'in') { M.x += 560 * dt; if (M.x >= P.x + 300) { M.x = P.x + 300; M.phase = 'run'; } }
    else if (M.phase === 'out') { M.x += 650 * dt; if (M.x > W + 220) mietek = null; return; }
    // przeskakuje przeszkody
    for (const o of obstacles) {
      if (o.def.over) continue;
      const hx0 = o.x + o.def.hb[0] * o.w, hx1 = o.x + o.def.hb[1] * o.w;
      if (hx1 > M.x - 30 && hx0 - M.x < speed * AIR * 0.38) mjump();
    }
    if (M.phase !== 'run') return;
    if (specials.length) { M.phase = 'out'; return; }
    if (!M.target && M.t > 1.6) M.target = machines.find(m => !m.running && !m.missed && m.x + m.def.zone[0] * m.w > M.x + 120 && m.x < W);
    const m = M.target;
    if (m) {
      if (m.running || m.missed) { M.target = null; return; }       // operator był szybszy
      const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w;
      if ((z0 + z1) / 2 - M.x < speed * AIR * 0.5) mjump();
      if (M.air && M.x > z0 && M.x < z1 && !M.done) {
        M.done = true; m.running = true; passed++;
        burst((z0 + z1) / 2, MACH_BASE_Y - m.h * 0.55, 20, ['#ffffff', '#cfe3ee'], 380, 120);
        if (M.help) { score++; started++; sfx.machine(); say('MIETEK POMÓGŁ! +1', W / 2, 230, '#4cc35a'); }
        else { sfx.miss(); say('TA JEST MOJA!', (z0 + z1) / 2, MACH_BASE_Y - m.h - 20, '#7fb3ff', true);
          say('MIETEK PODBIERA MASZYNY!', W / 2, 230, '#e1302b'); }
      }
    }
    if (M.t > 10 && !M.done && !M.air) M.phase = 'out';
  }

  // Grażyna i kierownik kłócą się zza dwóch maszyn
  function updateDuet(dt) {
    if (!duet && !gz && !prez && passed >= nextDuetAt && !specials.length) {
      const ms = machines.filter(m => m.boss < 0 && !m.duet).sort((a, b) => a.x - b.x);
      for (let i = 0; i + 1 < ms.length; i++) {
        const a = ms[i], b = ms[i + 1], ar = a.x + a.def.body[1] * a.w, bl = b.x + b.def.body[0] * b.w;
        if (a.x + a.def.body[0] * a.w > P.x + 200 && bl < W - 120 && bl > W - 700 && bl - ar > 110) {
          duet = { a, b, t: 0, i: 0 }; a.duet = b.duet = true; nextDuetAt = passed + lrint(60, 100); break;
        }
      }
    }
    if (!duet) return;
    duet.t += dt;
    if (duet.i < DUET.length && duet.t > 0.25 + duet.i * 0.55) {
      const [who, str] = DUET[duet.i], up = (duet.i >> 1) * 56;
      if (who === 'k') speak(str, 'boss', duet.i > 0);
      else speak(str, 'gz', true);
      if (who === 'g') say(str, Math.max(260, duet.a.x + duet.a.def.body[1] * duet.a.w + 30), MACH_BASE_Y - 430 - up, '#ffd84d', true);
      else say(str, Math.min(W - 260, duet.b.x + duet.b.def.body[0] * duet.b.w - 30), MACH_BASE_Y - 400 - up, '#e1302b', true);
      duet.i++;
    }
    if (duet.t > BOSS_TIME + 0.4) duet = null;
  }

  // ------------------------------------------------------------ koniec zmiany: stanowisko, tablica, pochwal się
  // protokół powypadkowy (pisany na maszynie na ekranie końca)
  function makeProtocol() {
    const f = female ? 1 : 0, pick = a => a[Math.floor(Math.random() * a.length)];
    const who = (female ? 'pracownica ' : 'pracownik ') + (LS.get('imie', '') || 'N.N.');
    const cause = (CAUSES[lastHit] || ['zmęczył się normą', 'zmęczyła się normą'])[f];
    const w1 = pick(WITNESSES); let w2 = pick(WITNESSES); while (w2 === w1) w2 = pick(WITNESSES);
    const g = female ? ['wypaliła', 'wypiła', 'zjadła', 'drzemała'] : ['wypalił', 'wypił', 'zjadł', 'drzemał'];
    const extra = G.cigs >= 2 ? 'Wcześniej ' + g[0] + ' ' + G.cigs + ' papierosy.' : coffees >= 3 ? 'Wcześniej ' + g[1] + ' ' + coffees + ' kawy. Ręce się trzęsły.'
      : G.donuts >= 3 ? 'Wcześniej ' + g[2] + ' ' + G.donuts + ' pączków.' : hungry ? (female ? 'Pracowała' : 'Pracował') + ' na głodnego (bez śniadania).' : G.sleeps ? 'Wcześniej ' + g[3] + ' na materacu.' : 'Przyczyna: pośpiech i norma.';
    protoNo = Math.floor(rnd(100, 9999));
    protocol = ['Dnia ' + today() + ' o godz. ' + (lastHitAt || hhmm()) + ' ' + who + ' ' + cause + '.', 'Świadkowie: ' + w1 + ', ' + w2 + '.', extra,
      'Wnioski: ' + pick(CONCLUSIONS), 'Sporządziła: Grażyna (BHP)'];
  }
  // ------------------------------------------------------------ wspólna tablica wyników (Supabase)
  // klucz publiczny (publishable) - może być w kodzie strony; baza pozwala tylko czytać i dopisywać
  const SB_URL = 'https://ulyzezvtxhqyhsvppcqb.supabase.co/rest/v1/wyniki', SB_KEY = 'sb_publishable_P5L3aI4upzrNmzThnWuH6A_0tEjtrCU';
  const BOARD_TABS = [['mies', 'MIESIĄC'], ['tydz', 'TYDZIEŃ'], ['all', 'REKORDY'], ['dzien', 'WYZWANIE']];
  const NET = { ok: false, rows: { mies: [], tydz: [], all: [], dzien: [] }, tab: 'mies', at: -1e9, busy: false, pos: -1, sending: false, crown: '' };
  function sbFetch(q, opt) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const post = !!(opt && opt.method === 'POST');
    const tm = setTimeout(() => { if (ctl) ctl.abort(); }, post ? 15000 : 8000);
    // no-store: przeglądarka (np. Opera z oszczędzaniem danych) nie może podać starej, zapamiętanej tablicy
    const o = Object.assign({ cache: 'no-store', headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' } }, opt || {});
    if (ctl) o.signal = ctl.signal;
    if (post) o.keepalive = true;   // wysyłka dokończy się nawet po zamknięciu/odświeżeniu karty
    return fetch(SB_URL + q, o).then(r => {
      clearTimeout(tm); if (!r.ok) throw new Error('HTTP ' + r.status);
      return post ? null : r.json();
    }, e => { clearTimeout(tm); throw e; });
  }
  // najlepszy wynik każdego gracza (po imieniu), pierwsza dziesiątka
  function topOf(list) {
    const seen = new Set(), out = [];
    for (const e of list || []) {
      const n = String(e.imie || '').toUpperCase(); if (!n || seen.has(n)) continue;
      seen.add(n); out.push({ n, s: e.wynik | 0, r: rankOf(e.wynik | 0), k: e.postac === 'k' ? 'k' : 'm' });
      if (out.length >= 10) break;
    }
    return out;
  }
  // pierwsza dziesiątka RÓŻNYCH graczy: gdy najlepsze wiersze należą do kilku osób, dociąga kolejne strony
  function topFetch(filter) {
    const sel = '?select=imie,wynik,postac&order=wynik.desc,created_at.asc' + filter;
    const go = (off, lim, acc) => sbFetch(sel + '&limit=' + lim + '&offset=' + off).then(rows => {
      acc = acc.concat(rows || []);
      if (topOf(acc).length >= 10 || !rows || rows.length < lim || off + lim >= 6000) return topOf(acc);
      return go(off + lim, 1000, acc);
    });
    return go(0, 200, []);
  }
  function netRefresh(force) {
    if (typeof fetch === 'undefined' || NET.busy || (!force && performance.now() - NET.at < 20000)) return Promise.resolve();
    NET.busy = true; NET.at = performance.now();
    const d = new Date(), m0 = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
    const w0d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7), w0 = w0d.toISOString();     // poniedziałek
    const wp = new Date(w0d.getFullYear(), w0d.getMonth(), w0d.getDate() - 7).toISOString(), enc = encodeURIComponent;
    return Promise.all([topFetch('&created_at=gte.' + enc(m0)), topFetch('&created_at=gte.' + enc(w0)), topFetch(''), topFetch('&wyzwanie=eq.' + today()),
      sbFetch('?select=imie,wynik&order=wynik.desc&limit=1&created_at=gte.' + enc(wp) + '&created_at=lt.' + enc(w0))])
      .then(([a, w, b, c, pw]) => { NET.rows = { mies: a, tydz: w, all: b, dzien: c }; NET.crown = pw && pw[0] ? String(pw[0].imie).toUpperCase() : ''; NET.ok = true; })
      .catch(() => {})
      .then(() => { NET.busy = false; });
  }
  // wysłanie wyniku: do 3 prób (słaby zasięg na hali), potem kolejka na następne uruchomienie
  function sbPost(body, tries) {
    return sbFetch('', { method: 'POST', body: JSON.stringify(body) })
      .catch(e => tries > 1 ? new Promise(r => setTimeout(r, 1500)).then(() => sbPost(body, tries - 1)) : Promise.reject(e));
  }
  function queuePending(body) { const q = LS.get('zalegle', []); q.push(body); LS.set('zalegle', q.slice(-5)); }
  function netSend(n) {
    NET.pos = -1; NET.sending = true; NET.fail = false; const prevLegend = legendName();
    const body = { imie: n.slice(0, 16), wynik: Math.max(0, Math.min(5000, score | 0)), maszyny: Math.max(0, Math.min(5000, started | 0)), postac: female ? 'k' : 'm', wyzwanie: daily ? today() : null };
    queuePending(body);   // najpierw zapis na telefonie - gdyby karta zniknęła w trakcie wysyłki
    sbPost(body, 3)
      .then(() => {
        const q = LS.get('zalegle', []), i = q.findIndex(b => JSON.stringify(b) === JSON.stringify(body)); if (i >= 0) { q.splice(i, 1); LS.set('zalegle', q); }
        return netRefresh(true).then(() => { NET.pos = NET.rows.mies.findIndex(e => e.n === n && e.s === body.wynik); if (daily) NET.tab = 'dzien'; if (NET.pos === 0) { liveRecord(n, body.wynik); if (!fired) rank = LEGEND; makeShare(); toasts.push({ title: 'LEGENDA ZAKŁADU', str: prevLegend === n ? 'DALEJ JESTEŚ LEGENDĄ!' : 'JESTEŚ NOWĄ LEGENDĄ!', sub: 'cała hala dostała komunikat', t: 0, legend: true }); sfx.record(); } liveTrack(); }).catch(() => {});
      }, () => { NET.fail = true; toasts.push({ title: 'TABLICA WSPÓLNA', str: 'BRAK POŁĄCZENIA', sub: 'wyślę wynik przy następnym uruchomieniu gry', t: 0 }); })
      .then(() => { NET.sending = false; });
  }
  // wyniki, których nie udało się wysłać (brak zasięgu) - ponowna próba po starcie gry
  function sendPending() {
    const q = LS.get('zalegle', []); if (!q.length) return;
    LS.set('zalegle', []);
    q.reduce((pr, body) => pr.then(() => sbPost(body, 2).catch(() => queuePending(body))), Promise.resolve())
      .then(() => netRefresh(true));
  }
  netRefresh(true).then(() => { if (NET.ok) sendPending(); });

  // ------------------------------------------------------------ kto jest na hali (Supabase Realtime: obecność + komunikaty)
  const LIVE_TOPIC = 'realtime:' + ((/[?&]kanal=(\w+)/.exec(location.search) || [])[1] || 'hala');   // ?kanal=... tylko do testów
  const LIVE = { ws: null, ok: false, ready: false, ref: 0, who: new Map(), fem: new Map(), key: Math.random().toString(36).slice(2, 10), hb: null, retry: 2, tracked: false };
  const liveCount = () => LIVE.ok ? Math.max(1, LIVE.who.size) : 0;
  function liveSend(event, payload, topic) {
    if (!LIVE.ws || LIVE.ws.readyState !== 1) return;
    LIVE.ws.send(JSON.stringify({ topic: topic || LIVE_TOPIC, event, payload, ref: String(++LIVE.ref), join_ref: '1' }));
  }
  function liveTrack() {
    if (!LIVE.ok) return;
    if (document.hidden) { if (LIVE.tracked) { liveSend('presence', { type: 'presence', event: 'untrack' }); LIVE.tracked = false; } return; }
    liveSend('presence', { type: 'presence', event: 'track', payload: { imie: String(LS.get('imie', '') || '').slice(0, 16), k: female ? 1 : 0 } }); LIVE.tracked = true;
  }
  function liveFem(metas) { const m = (metas || [])[(metas || []).length - 1]; return m && m.k === 1 ? 1 : 0; }
  function liveName(metas) { const m = (metas || [])[metas.length - 1]; return m && m.imie ? String(m.imie).toUpperCase() : ''; }
  function liveHello(key, metas) {
    if (key === LIVE.key || !LIVE.ready || LIVE.who.has(key)) return;
    const n = liveName(metas), m = (metas || [])[metas.length - 1] || {}, k = m.k === 1;
    toasts.push({ title: 'NA HALI', str: n ? n.slice(0, 12) + (k ? ' WESZŁA!' : ' WSZEDŁ!') : (k ? 'NOWA PRACOWNICA!' : 'NOWY PRACOWNIK!'), sub: 'na hali teraz: ' + (LIVE.who.size + 1) + ' os.', t: 0 }); sfx.chime();
  }
  function liveMsg(d) {
    if (d.event === 'phx_reply' && d.ref === '1') { if (d.payload && d.payload.status === 'ok') { LIVE.ok = true; LIVE.retry = 2; liveTrack(); } return; }
    if (d.event === 'presence_state') { LIVE.who = new Map(Object.entries(d.payload || {}).map(([k, v]) => [k, liveName(v.metas)])); LIVE.fem = new Map(Object.entries(d.payload || {}).map(([k, v]) => [k, liveFem(v.metas)])); LIVE.ready = true; return; }
    if (d.event === 'presence_diff') {
      const p = d.payload || {};
      for (const [k, v] of Object.entries(p.leaves || {})) if (!(p.joins || {})[k]) { LIVE.who.delete(k); LIVE.fem.delete(k); }
      for (const [k, v] of Object.entries(p.joins || {})) { liveHello(k, v.metas); LIVE.who.set(k, liveName(v.metas)); LIVE.fem.set(k, liveFem(v.metas)); }
      return;
    }
    if (d.event === 'broadcast' && d.payload && d.payload.event === 'rekord') {
      const r = d.payload.payload || {}, n = String(r.imie || '').toUpperCase().slice(0, 12); if (!n) return;
      const again = legendName() === n;          // ta sama osoba poprawia swój wynik na 1. miejscu
      toasts.push({ title: again ? 'LEGENDA ZAKŁADU' : 'NOWA LEGENDA ZAKŁADU!', str: again ? n + ' POPRAWIA WYNIK!' : n + (r.k ? ' ZOSTAŁA LEGENDĄ!' : ' ZOSTAŁ LEGENDĄ!'), sub: 'wynik ' + (r.wynik | 0) + ' - 1. miejsce w miesiącu' + (r.all ? ', rekord wszech czasów!' : ''), t: 0, legend: true }); sfx.record();
      if (state === 'play' && !again) news = { str: 'NOWA LEGENDA: ' + n, icon: 'ui/glowa_korona', big: true, t: 0, dur: 3.2 };
      speak('Uwaga, komunikat na hali! ' + capName(n) + (again ? ' poprawia wynik i dalej jest Legendą Zakładu!' : (r.k ? ' została' : ' został') + ' nową Legendą Zakładu!'), 'boss', false, true);
      NET.at = -1e9; netRefresh(true);
    }
  }
  function liveConnect() {
    if (typeof WebSocket === 'undefined') return;
    let ws; try { ws = new WebSocket(SB_URL.replace('https://', 'wss://').replace('/rest/v1/wyniki', '/realtime/v1/websocket') + '?apikey=' + SB_KEY + '&vsn=1.0.0'); } catch (e) { return; }
    LIVE.ws = ws; LIVE.ref = 0;
    ws.onopen = () => {
      liveSend('phx_join', { config: { broadcast: { self: false }, presence: { key: LIVE.key }, postgres_changes: [] } });
      clearInterval(LIVE.hb); LIVE.hb = setInterval(() => liveSend('heartbeat', {}, 'phoenix'), 25000);
    };
    ws.onmessage = m => { try { liveMsg(JSON.parse(m.data)); } catch (e) { /* */ } };
    ws.onclose = () => {
      clearInterval(LIVE.hb); LIVE.ok = false; LIVE.ready = false; LIVE.tracked = false; LIVE.who = new Map(); LIVE.fem = new Map();
      setTimeout(liveConnect, LIVE.retry * 1000); LIVE.retry = Math.min(60, LIVE.retry * 2);
    };
  }
  // rekord: ktoś wskoczył na 1. miejsce miesiąca - komunikat dla wszystkich na hali
  function liveRecord(n, s) { liveSend('broadcast', { type: 'broadcast', event: 'rekord', payload: { imie: n, wynik: s, k: female ? 1 : 0, all: !!(NET.rows.all[0] && NET.rows.all[0].n === n && NET.rows.all[0].s === s) } }); }
  document.addEventListener('visibilitychange', liveTrack);
  liveConnect();
  // tablica do pokazania: wspólna (jeśli działa) albo z tego urządzenia
  const shownBoard = () => NET.ok ? NET.rows.mies : board;

  // złota korona przy imieniu: Pracownik Tygodnia (zwycięzca poprzedniego tygodnia); lider tygodnia - korona srebrna
  function drawCrown(x, y, gold) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = gold ? '#f2c230' : '#cfd3d6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, 9); ctx.lineTo(-16, -8); ctx.lineTo(-7, 0); ctx.lineTo(0, -12); ctx.lineTo(7, 0); ctx.lineTo(16, -8); ctx.lineTo(14, 9); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // wyprzedzanie kolegów z tablicy miesiąca w trakcie gry
  let passedNames = new Set();
  function rivals() { const me = String(LS.get('imie', '')).toUpperCase(); return NET.ok ? NET.rows.mies.filter(e => e.n !== me && e.s > 0) : []; }
  function updateRivals() {
    if (!NET.ok) return;
    const beat = rivals().filter(e => score > e.s && !passedNames.has(e.n));
    if (!beat.length) return;
    beat.forEach(e => passedNames.add(e.n));
    const top = beat.reduce((a, b) => b.s > a.s ? b : a);
    say((female ? 'WYPRZEDZIŁAŚ ' : 'WYPRZEDZIŁEŚ ') + top.n + ' (' + top.s + ')!', W / 2, 250, '#f2c230'); sfx.ach();
    speak(capName(top.n) + ' wyprzedzony!', 'boss', false, true);
  }
  function nextRival() {
    let best = null;
    for (const e of rivals()) if (e.s >= score && (!best || e.s < best.s)) best = e;
    return best;
  }
  // szkolenie BHP z Grażyną po przyłapaniu na fajce (dobra odpowiedź odrabia karę): pytanie, 3 odpowiedzi (pierwsza na liście jest dobra), +5 za dobrą
  const QUIZ = [
    ['Maszyna dymi. Co robisz?', 'Wyłączam ją i zgłaszam', 'Gaszę ją kawą', 'Dzwonię do Mietka'],
    ['Gdzie powinny być okulary ochronne?', 'Na oczach', 'Na czole, dla stylu', 'W szafce, są jeszcze nowe'],
    ['Na podłodze rozlany poler. Co robisz?', 'Zabezpieczam i sprzątam', 'Ślizgam się dla zabawy', 'Czekam, aż wyschnie do jutra'],
    ['Ile osób może jechać wózkiem Miśka?', 'Tylko Misiek', 'Dwie, jak się ściśnie', 'Cała zmiana na fajrant'],
    ['Co oznacza żółto-czarna taśma?', 'Strefę niebezpieczną', 'Metę wyścigu', 'Kibicujemy Borussii'],
    ['Gdzie wolno palić?', 'W palarni', 'Przy maszynie, szybciej', 'Za regałem, Grażyna nie widzi'],
    ['Gaśnica służy do...', 'gaszenia pożaru', 'podpierania drzwi', 'chłodzenia napojów'],
    ['Soczewka wpadła do pracującej maszyny. Co robisz?', 'Zatrzymuję maszynę i dopiero wyjmuję', 'Sięgam ręką, szybko', 'Udaję, że nic się nie stało'],
    ['Klapki na hali to...', 'obuwie niezgodne z BHP', 'szczyt mody', 'obowiązek od poniedziałku'],
    ['Auto w drodze pożarowej. Co czeka kierowcę?', 'Powrót autobusem', 'Premia kwartalna', 'Medal od prezesa'],
    ['Kiedy wolno zdjąć osłonę maszyny?', 'Po wyłączeniu i zabezpieczeniu', 'Jak się spieszę', 'Jak kierownik nie patrzy'],
    ['Niebieska włóknina idzie do...', 'wyznaczonego pojemnika', 'śmietnika', 'kieszeni Mietka'],
    ['Skaleczyłeś się szkłem. Co robisz?', 'Opatrunek i zgłoszenie', 'Zaklejam taśmą izolacyjną', 'Pracuję dalej, norma czeka'],
    ['Kto odpowiada za porządek na stanowisku?', 'Ja', 'Druga zmiana', 'Gołąb Zbyszek'],
    ['Włączył się alarm pożarowy. Co robisz?', 'Idę do wyjścia ewakuacyjnego', 'Kończę soczewkę', 'Wracam po kanapkę'],
    ['Co robisz z pustym kubkiem po kawie?', 'Wyrzucam do kosza', 'Zostawiam na maszynie', 'Rzucam za plecy'],
  ];
  const QUIZ_TIME = 15, QUIZ_PTS = 5;
  let quiz = null, quizBag = [], quizDue = false, countT = 0;
  const COUNT = 3.2;                       // 3, 2, 1 (świat stoi), potem DO ROBOTY! (już biegnie)
  // karty premii na fajrancie: wybierz 1 z 3, działa do końca gry
  const CARDS = [
    { id: 'klapki', ic: '👟', name: 'KLAPKI ANTYPOŚLIZGOWE', txt: 'Kałuże chłodziwa i lód już cię nie ślizgają.', once: true },
    { id: 'termos', ic: '☕', name: 'TERMOS', txt: 'Podwójny skok po kawie trwa 14 s zamiast 8.', once: true },
    { id: 'magnes', ic: '🧤', name: 'RĘKAWICE Z RZEPEM', txt: 'Fanty w powietrzu łapiesz z dużo większej odległości.', once: true },
    { id: 'rytm', ic: '🎵', name: 'RYTM PRACY', txt: 'Mnożnik ×2 już od 7 maszyn w serii, a ×3 od 18.', once: true },
    { id: 'gz', ic: '🤝', name: 'ZNAJOMOŚĆ Z GRAŻYNĄ', txt: 'Następne przyłapanie na fajce bez kary.' },
    { id: 'kask', ic: '⛑️', name: 'KASK Z DASZKIEM', txt: 'Następne uderzenie nie stłucze soczewki.' },
    { id: 'kier', ic: '😎', name: 'PLECY U KIEROWNIKA', txt: '3 następne ominięte maszyny bez kary.', n: 3 },
    { id: 'socz', ic: '🔍', name: 'ZAPASOWA SOCZEWKA', txt: 'Od razu +1 soczewka.', ok: () => lives < LIVES },
    { id: 'premia', ic: '💰', name: 'PREMIA OD RĘKI', txt: 'Od razu +10 punktów na liczniku.' },
  ];
  let cards = null, ups = {};
  const cardBtns = () => [0, 1, 2].map(i => ({ x: 150 + i * 450, y: 250, w: 400, h: 470 }));
  function startCards() {
    const pool = CARDS.filter(c => !(c.once && ups[c.id]) && (!c.ok || c.ok())).sort(() => Math.random() - 0.5);
    cards = { opts: pool.slice(0, 3), t: 0, pick: -1, pt: 0 };
    sfx.chime(); speak('Wybierz premię na następną zmianę.', 'boss', true);
  }
  function cardPick(i) {
    if (!cards || cards.pick >= 0 || cards.t < 0.5 || !cards.opts[i]) return;
    const c = cards.opts[i];
    cards.pick = i; cards.pt = cards.t; sfx.medal();
    if (c.id === 'socz') { lives = Math.min(LIVES, lives + 1); halfLens = 0; }
    else if (c.id === 'premia') { score += 10; counterFlash = 1; }
    else ups[c.id] = (ups[c.id] || 0) + (c.n || 1);
  }
  function updateCards(dt) {
    cards.t += dt;
    if (cards.pick >= 0 && cards.t - cards.pt > 1.1) { say(cards.opts[cards.pick].name + '!', P.x + 60, P.y - 330, '#f2c230'); cards = null; countT = COUNT; }
  }
  function drawCards() {
    const c = cards, a = Math.min(1, c.t / 0.25);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(27,23,20,0.88)'; ctx.fillRect(0, 0, W, H);
    outlined('FAJRANT! WYBIERZ PREMIĘ', W / 2, 110, 64, '#f2c230');
    outlined('działa do końca gry (dotknij karty albo klawisz 1, 2, 3)', W / 2, 172, 28, '#d8d4cc');
    cardBtns().forEach((b, i) => {
      const o = c.opts[i]; if (!o) return;
      const k = easeOut((c.t - i * 0.1) / 0.35), mine = c.pick === i, other = c.pick >= 0 && !mine;
      const y = b.y + (1 - k) * 260 + (mine ? -16 * Math.min(1, (c.t - c.pt) / 0.2) : 0);
      ctx.globalAlpha = a * Math.max(0, Math.min(1, k)) * (other ? 0.35 : 1);
      ctx.fillStyle = mine ? '#2f6b3a' : '#2a2f3a'; ctx.strokeStyle = mine ? '#4cc35a' : '#f2c230'; ctx.lineWidth = mine ? 9 : 6;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b.x, y, b.w, b.h, 22) : ctx.rect(b.x, y, b.w, b.h); ctx.fill(); ctx.stroke();
      if (c.pick < 0) {            // lekka poświata zachęca do wyboru
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.05 + 0.05 * Math.sin(clock * 4 + i * 2);
        ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b.x, y, b.w, b.h, 22) : ctx.rect(b.x, y, b.w, b.h); ctx.fill(); ctx.restore();
      }
      ctx.font = '110px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
      ctx.fillText(o.ic, b.x + b.w / 2, y + 120);
      ctx.font = '900 32px "Arial Black", Impact, Arial, sans-serif';
      wrap(o.name, b.w - 40).slice(0, 2).forEach((l, j, arr) => { ctx.fillStyle = '#f2c230'; ctx.fillText(l, b.x + b.w / 2, y + 250 - (arr.length - 1) * 18 + j * 38); });
      ctx.font = 'bold 26px Arial, sans-serif'; ctx.fillStyle = '#ffffff';
      wrap(o.txt, b.w - 50).slice(0, 4).forEach((l, j) => ctx.fillText(l, b.x + b.w / 2, y + 330 + j * 32));
      outlined(String(i + 1), b.x + b.w / 2, y + b.h - 34, 30, '#9aa0a6');
    });
    ctx.restore();
  }
  // ------------------------------------------------------------ wymiana padu polerskiego (minigra po zużyciu padu w RSP 20)
  // plansza z instrukcją → zdzieranie starego padu → klej → nowy pad na środek → ślady kredką → ocena (do +10)
  const PAD_WEAR0 = 0.45;                            // na start pad w połowie zużyty (starczy na 2 uruchomienia RSP 20)
  // ile uruchomień RSP 20 wytrzyma nowy pad - zależy od punktów za przyklejenie (max 10)
  const padRunsFor = pts => pts >= 9 ? 4 : pts >= 6 ? 3 : pts >= 4 ? 2 : 1;
  const TL = { x: 930, y: 510, R: 238, r: 200 };     // narzędzie: środek, mosiężny rant, czasza
  const PADR = 182, PAD_HOME = { x: 300, y: 420 }, TUBE_HOME = { x: 300, y: 790 }, CRAY_Y = 560;
  const CRAY = [{ c: '#d6362b', d: '#8e1d16', n: 'CZERWONA', x: 1390 }, { c: '#2f9e44', d: '#1b5e28', n: 'ZIELONA', x: 1500 }];
  const PAD_DRY = 2.5, CHALK_LEN = 650, MM = 0.2;   // odparowanie kleju [s], długość śladów kredki, mm na piksel
  let padWear = PAD_WEAR0, padRuns = 3, pad = null, padTop = false, padSeen = false, padCray = -1;
  const padIntroBtn = { x: 600, y: 772, w: 400, h: 92 };
  // sprite padu: płatki rozcięte promieniście (jak gwiazdka), nowy = ciemna pianka, stary = szary, zużyty, w kreskach
  function makePadImg(R, old, cray) {
    const c = document.createElement('canvas'), S2 = Math.ceil(R * 2 + 8); c.width = c.height = S2;
    const g = c.getContext('2d'), o = S2 / 2, N = 7, rot = Math.random() * 6;
    g.translate(o, o);
    const gr = g.createRadialGradient(-R * 0.3, -R * 0.3, 10, 0, 0, R);
    if (old) { gr.addColorStop(0, '#b4b8bb'); gr.addColorStop(1, '#868a8e'); } else { gr.addColorStop(0, '#4a4a4d'); gr.addColorStop(1, '#2c2c2e'); }
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    // pory pianki
    for (let i = 0; i < (old ? 260 : 420); i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * R * 0.97;
      g.fillStyle = old ? `rgba(60,62,66,${rnd(0.25, 0.6)})` : `rgba(${Math.random() < 0.5 ? '15,15,16' : '95,95,98'},${rnd(0.3, 0.7)})`;
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, old ? rnd(1.5, 5) : rnd(0.8, 2.4), 0, Math.PI * 2); g.fill();
    }
    if (old) {
      // ślady kredki promieniście od środka i biały klej na brzegu
      g.strokeStyle = cray || '#2f9e44'; g.lineWidth = 2.5; g.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, d0 = rnd(5, 40), d1 = rnd(60, R * 0.7);
        g.globalAlpha = rnd(0.5, 0.9); g.beginPath(); g.moveTo(Math.cos(a) * d0, Math.sin(a) * d0);
        g.quadraticCurveTo(Math.cos(a + 0.2) * (d0 + d1) / 2, Math.sin(a + 0.2) * (d0 + d1) / 2, Math.cos(a + rnd(-0.2, 0.2)) * d1, Math.sin(a + rnd(-0.2, 0.2)) * d1); g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(240,238,230,0.75)';
      for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4), rnd(3, 9), 0, Math.PI * 2); g.fill(); }
      // wyrwane kawałki pianki (widać mosiądz)
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 9; i++) {
        const a = Math.random() * Math.PI * 2, d = rnd(R * 0.3, R * 0.9);
        g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, rnd(10, 30), rnd(6, 16), a, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 3; i++) {                  // oderwane końcówki płatków
        const a = Math.random() * Math.PI * 2;
        g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, rnd(28, 48), 0, Math.PI * 2); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      // przetarcia do gołej warstwy kleju
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2, d = rnd(R * 0.2, R * 0.8);
        g.fillStyle = `rgba(214,206,170,${rnd(0.35, 0.6)})`; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, rnd(8, 20), rnd(5, 10), a, 0, Math.PI * 2); g.fill();
      }
      g.globalCompositeOperation = 'destination-out';
    }
    // rozcięcia między płatkami i otwór w środku
    g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = R * 0.075;
    for (let i = 0; i < N; i++) {
      const a = rot + i * Math.PI * 2 / N;
      g.beginPath(); g.moveTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3); g.lineTo(Math.cos(a) * (R + 10), Math.sin(a) * (R + 10)); g.stroke();
    }
    g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  const mkCanvas = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  // siatka pokrycia (zdzieranie, klej): komórki w kole o promieniu R
  function mkGrid(R, s) {
    const n = Math.ceil(R * 2 / s), cells = new Uint8Array(n * n); let tot = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * s - R, y = (j + 0.5) * s - R;
      if (x * x + y * y < R * R) { cells[j * n + i] = 1; tot++; }
    }
    return { R, s, n, cells, tot, done: 0, cov: 0 };
  }
  function gridMark(G, lx, ly, br) {        // lx, ly względem środka
    const { s, n, R } = G;
    const i0 = Math.max(0, Math.floor((lx + R - br) / s)), i1 = Math.min(n - 1, Math.floor((lx + R + br) / s));
    const j0 = Math.max(0, Math.floor((ly + R - br) / s)), j1 = Math.min(n - 1, Math.floor((ly + R + br) / s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i; if (G.cells[k] !== 1) continue;
      const x = (i + 0.5) * s - R - lx, y = (j + 0.5) * s - R - ly;
      if (x * x + y * y < br * br) { G.cells[k] = 2; G.done++; }
    }
    G.cov = G.done / G.tot;
  }
  function startPadGame() {
    const old = makePadImg(TL.r - 8, true, padCray >= 0 ? CRAY[padCray].c : null);
    const oc = mkCanvas(old.width); oc.getContext('2d').drawImage(old, 0, 0);
    pad = {
      ph: 'intro', t: 0, pt: 0, total: 0, hold: null, pid: -1, off: 0, fx: 0, fy: 0, lx: 0, ly: 0, msg: '', msgT: 0, bits: [],
      old: oc, oldA: 1, gOld: mkGrid(TL.r - 8, 16),
      glueT: mkCanvas(TL.r * 2), glueP: mkCanvas(PADR * 2), gT: mkGrid(TL.r, 16), gP: mkGrid(PADR, 16),
      fresh: makePadImg(PADR, false), np: { x: PAD_HOME.x, y: PAD_HOME.y }, stuck: null, stuckT: 0, dryT: -1, wet: false,
      tube: { x: TUBE_HOME.x, y: TUBE_HOME.y, a: 0 }, cr: CRAY.map(c => ({ x: c.x, y: CRAY_Y, a: 0 })), cray: -1,
      chalk: mkCanvas(PADR * 2), chalkLen: 0, res: null,
    };
    padSeen = true;
    sfx.alarm(); speak('Pad się skończył. Trzeba nakleić nowy.', 'boss', true);
  }
  const padStep = () => ({ strip: 0, glue: 1, pad: 2, chalk: 3 })[pad.ph];
  function padMsg(s) { pad.msg = s; pad.msgT = 2.2; }
  // pozycja trzymanego przedmiotu: na telefonie wisi nad palcem, żeby było widać, gdzie celujesz
  const padHeld = () => ({ x: pad.fx, y: pad.fy - pad.off });
  function padDown(gx, gy, touch, id) {
    const p = pad; if (!p || p.hold) return;
    if (p.ph === 'intro') {
      const b = padIntroBtn;
      if (p.t > 1.2 && gx > b.x - 20 && gx < b.x + b.w + 20 && gy > b.y - 20 && gy < b.y + b.h + 20) { p.ph = 'strip'; p.pt = 0; sfx.chime(); }
      return;
    }
    if (p.ph === 'done') { if (p.pt > 1.2) padFinish(); return; }
    p.off = touch ? 110 : 0; p.fx = gx; p.fy = gy; p.pid = id;
    if (p.ph === 'strip') { p.hold = 'finger'; p.lx = gx; p.ly = gy; padScrape(gx, gy); return; }
    if (p.ph === 'glue' && Math.abs(gx - p.tube.x) < 190 && Math.abs(gy - p.tube.y) < 70) {
      p.hold = 'tube'; const h = padHeld(); p.lx = h.x; p.ly = h.y; sfx.throwCup(); return;
    }
    if (p.ph === 'pad' && Math.hypot(gx - p.np.x, gy - p.np.y) < PADR + 20) { p.hold = 'pad'; p.off = touch ? 130 : 0; p.fx = gx; p.fy = gy; padMoveTo(gx, gy); sfx.throwCup(); return; }
    if (p.ph === 'chalk') {
      const i = p.cr.findIndex(c => Math.abs(gx - c.x) < 48 && Math.abs(gy - c.y) < 160);
      if (i >= 0) { p.hold = 'cray'; p.cray = i; const h = padHeld(); p.lx = h.x; p.ly = h.y; sfx.throwCup(); }
    }
  }
  function padMoveTo(gx, gy) {
    const p = pad; p.fx = gx; p.fy = gy;
    if (p.hold === 'pad') { const h = padHeld(); p.np.x = h.x; p.np.y = h.y; }
  }
  function padMove(gx, gy, id) {
    const p = pad; if (!p || !p.hold || id !== p.pid) return;
    padMoveTo(gx, gy);
    if (p.hold === 'finger') padScrape(gx, gy);
    else if (p.hold === 'tube') padGlue();
    else if (p.hold === 'cray') padChalk();
  }
  function padUp(id) {
    const p = pad; if (!p || !p.hold || id !== p.pid) return;
    const h = p.hold; p.hold = null;
    if (h === 'tube') {
      if (p.gT.cov >= 0.6 && p.gP.cov >= 0.6) { p.ph = 'pad'; p.pt = 0; p.dryT = 0; padMsg('KLEJ ODPAROWUJE - CHWILĘ POCZEKAJ'); }
      else padMsg(p.gT.cov < 0.6 ? 'ZA MAŁO KLEJU NA NARZĘDZIU' : 'ZA MAŁO KLEJU NA PADZIE');
    }
    if (h === 'pad') {
      const d = Math.hypot(p.np.x - TL.x, p.np.y - TL.y);
      if (d < TL.r * 0.7) {
        p.stuck = { dx: p.np.x - TL.x, dy: p.np.y - TL.y, d }; p.stuckT = 0; p.wet = p.dryT < PAD_DRY;
        p.ph = 'chalk'; p.pt = 0; sfx.pat();
        padMsg(p.wet ? 'KLEJ BYŁ JESZCZE MOKRY!' : (d * MM).toFixed(1).replace('.', ',') + ' mm OD ŚRODKA');
      } else padMsg('NAKIERUJ PAD NA NARZĘDZIE');
    }
    if (h === 'cray' && p.chalkLen >= CHALK_LEN) padResults();
  }
  function padScrape(gx, gy) {
    const p = pad, n = Math.max(1, Math.ceil(Math.hypot(gx - p.lx, gy - p.ly) / 10)), g = p.old.getContext('2d'), o = p.old.width / 2;
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (let k = 1; k <= n; k++) {
      const x = p.lx + (gx - p.lx) * k / n, y = p.ly + (gy - p.ly) * k / n, lx = x - TL.x, ly = y - TL.y;
      if (lx * lx + ly * ly > (TL.r + 30) ** 2) continue;
      const before = p.gOld.done;
      gridMark(p.gOld, lx, ly, 52);
      g.beginPath(); g.arc(lx + o, ly + o, 44 + rnd(-6, 6), 0, Math.PI * 2); g.fill();
      if (p.gOld.done > before && p.bits.length < 120) for (let i = 0; i < 2; i++)
        p.bits.push({ x, y, vx: rnd(-260, 260), vy: rnd(-320, -60), t: 0, r: rnd(3, 8), c: Math.random() < 0.7 ? '#8d9094' : '#d9d6cc' });
    }
    g.globalCompositeOperation = 'source-over';
    if (p.t - (p.snd || 0) > 0.09) { p.snd = p.t; noise(0.07, 0.12, 1800); }
    p.lx = gx; p.ly = gy;
    if (p.gOld.cov >= 0.75 && p.ph === 'strip') { p.ph = 'glue'; p.pt = 0; p.hold = null; sfx.coin(); padMsg('STARY PAD ZDARTY!'); }
  }
  function padGlue() {
    const p = pad, h = padHeld(), n = Math.max(1, Math.ceil(Math.hypot(h.x - p.lx, h.y - p.ly) / 8));
    for (let k = 1; k <= n; k++) {
      const x = p.lx + (h.x - p.lx) * k / n, y = p.ly + (h.y - p.ly) * k / n;
      for (const [G, cv, cx, cy, R] of [[p.gT, p.glueT, TL.x, TL.y, TL.r], [p.gP, p.glueP, p.np.x, p.np.y, PADR]]) {
        const lx = x - cx, ly = y - cy; if (lx * lx + ly * ly > R * R) continue;
        gridMark(G, lx, ly, 34);
        const g = cv.getContext('2d'); g.save(); g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#f0df92'; g.beginPath(); g.arc(lx + R, ly + R, 30 + rnd(-3, 3), 0, Math.PI * 2); g.fill();
        if (Math.random() < 0.3) { g.fillStyle = 'rgba(255,255,240,0.9)'; g.beginPath(); g.ellipse(lx + R - 8, ly + R - 10, rnd(4, 10), rnd(2, 4), -0.6, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
    }
    if (p.t - (p.snd || 0) > 0.12 && (h.x - p.lx) ** 2 + (h.y - p.ly) ** 2 > 4) { p.snd = p.t; noise(0.1, 0.05, 600); }
    p.lx = h.x; p.ly = h.y;
  }
  function padChalk() {
    const p = pad, h = padHeld(), s = p.stuck, cx = TL.x + s.dx, cy = TL.y + s.dy;
    const g = p.chalk.getContext('2d'), col = CRAY[p.cray].c;
    const a = { x: p.lx - cx, y: p.ly - cy }, b = { x: h.x - cx, y: h.y - cy };
    if (Math.hypot(b.x, b.y) < PADR && Math.hypot(a.x, a.y) < PADR) {
      g.save(); g.beginPath(); g.arc(PADR, PADR, PADR, 0, Math.PI * 2); g.clip();
      g.strokeStyle = col; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {          // kredka zostawia nierówną, ziarnistą kreskę
        g.lineWidth = rnd(1.5, 3.5); g.globalAlpha = rnd(0.5, 0.95);
        g.beginPath(); g.moveTo(a.x + PADR + rnd(-2, 2), a.y + PADR + rnd(-2, 2)); g.lineTo(b.x + PADR + rnd(-2, 2), b.y + PADR + rnd(-2, 2)); g.stroke();
      }
      g.restore();
      if (Math.hypot(b.x, b.y) < PADR * 0.55) p.chalkLen += Math.hypot(b.x - a.x, b.y - a.y);
      if (p.t - (p.snd || 0) > 0.1 && Math.hypot(b.x - a.x, b.y - a.y) > 3) { p.snd = p.t; noise(0.05, 0.05, 3200); }
    }
    p.lx = h.x; p.ly = h.y;
  }
  function padResults() {
    const p = pad, mm = p.stuck.d * MM, glue = (p.gT.cov + p.gP.cov) / 2, T = p.total;
    const rows = [
      ['Wycentrowanie: ' + mm.toFixed(1).replace('.', ',') + ' mm', mm < 1 ? 4 : mm < 2.5 ? 3 : mm < 5 ? 2 : 1, 4],
      ['Klej: ' + Math.round(glue * 100) + '% pokrycia', glue >= 0.9 ? 2 : glue >= 0.75 ? 1 : 0, 2],
      [p.wet ? 'Klej przyklejony na mokro' : 'Klej odparował', p.wet ? 0 : 1, 1],
      ['Ślady kredką: ' + CRAY[p.cray].n.toLowerCase(), 1, 1],
      ['Czas: ' + Math.round(T) + ' s', T < 30 ? 2 : T < 45 ? 1 : 0, 2],
    ];
    const pts = rows.reduce((s, r) => s + r[1], 0);
    p.res = { rows, pts, mm, title: pts >= 9 ? 'PAD JAK Z FABRYKI!' : pts >= 6 ? 'SOLIDNA ROBOTA' : pts >= 4 ? 'KRZYWO, ALE SIĘ TRZYMA' : 'MIETEK BY TO LEPIEJ ZROBIŁ' };
    p.ph = 'done'; p.pt = 0;
    if (pts >= 9) sfx.record(); else sfx.medal();
  }
  function padFinish() {
    const r = pad.res;
    score += r.pts; counterFlash = 0.3;
    padTop = r.mm < 1; padRuns = padRunsFor(r.pts); padWear = 0; padCray = pad.cray;
    say('+' + r.pts + ' ZA NOWY PAD!', P.x + 60, P.y - 330, '#4cc35a');
    say('PAD NA ' + padRuns + ' ' + (padRuns === 1 ? 'URUCHOMIENIE' : 'URUCHOMIENIA') + ' RSP 20', P.x + 60, P.y - 390, padRuns >= 4 ? '#f2c230' : padRuns >= 3 ? '#4cc35a' : '#ff8a1e');
    if (padTop) say('IDEALNY PAD: RSP 20 +1', P.x + 60, P.y - 450, '#f2c230');
    pad = null; countT = COUNT;
  }
  function updatePad(dt) {
    const p = pad; p.t += dt; p.pt += dt; p.msgT = Math.max(0, p.msgT - dt);
    if (p.ph !== 'intro' && p.ph !== 'done') p.total += dt;
    if (p.dryT >= 0 && p.dryT < PAD_DRY && !p.stuck) { p.dryT += dt; if (p.dryT >= PAD_DRY) { padMsg('KLEJ GOTOWY - PRZYKLEJ PAD'); tone('sine', 880, 880, 0.12, 0.05); } }
    if (p.stuck) p.stuckT += dt;
    if (p.ph !== 'strip' && p.ph !== 'intro') p.oldA = Math.max(0, p.oldA - dt * 3);
    for (const b of p.bits) { b.t += dt; b.vy += 1400 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    p.bits = p.bits.filter(b => b.t < 0.8);
    // przedmioty niesione wracają na stół / do ręki
    const ease = (o, x, y, a, k) => { o.x += (x - o.x) * Math.min(1, dt * k); o.y += (y - o.y) * Math.min(1, dt * k); o.a += (a - o.a) * Math.min(1, dt * k); };
    if (p.hold === 'tube') { const h = padHeld(); ease(p.tube, h.x, h.y, -1.0, 30); } else ease(p.tube, TUBE_HOME.x, TUBE_HOME.y, 0, 10);
    if (p.hold !== 'pad' && !p.stuck) { p.np.x += (PAD_HOME.x - p.np.x) * Math.min(1, dt * 10); p.np.y += (PAD_HOME.y - p.np.y) * Math.min(1, dt * 10); }
    p.cr.forEach((c, i) => { if (p.hold === 'cray' && p.cray === i) { const h = padHeld(); ease(c, h.x, h.y, -0.5, 30); } else ease(c, CRAY[i].x, CRAY_Y, 0, 10); });
    if (p.ph === 'done' && p.pt > 7) padFinish();
  }
  // ---- rysowanie
  function drawBrass(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(14, 22, TL.R + 6, TL.R + 2, 0, 0, Math.PI * 2); ctx.fill();
    let g = ctx.createLinearGradient(-TL.R, -TL.R, TL.R, TL.R);
    g.addColorStop(0, '#e7c27a'); g.addColorStop(0.5, '#b8873a'); g.addColorStop(1, '#7d5a24');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, TL.R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5e421a'; ctx.lineWidth = 4; ctx.stroke();
    g = ctx.createRadialGradient(-40, -50, 10, 0, 0, TL.r);
    g.addColorStop(0, '#f0d28f'); g.addColorStop(0.6, '#c99a4a'); g.addColorStop(1, '#8f6a2c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, TL.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,0.18)'; ctx.lineWidth = 1.5;          // ślady toczenia
    for (let r = 20; r < TL.r; r += 9) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,240,200,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, TL.R - 6, -2.6, -1.2); ctx.stroke();
    ctx.fillStyle = '#2a1d0c'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawTube(x, y, a, s) {          // (x, y) = koniec dziobka
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(14, 10, 330, 70);
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(40, -14); ctx.lineTo(40, 14); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();   // dziobek
    ctx.fillStyle = '#111'; ctx.fillRect(40, -24, 46, 48);                                  // zakrętka
    ctx.fillStyle = '#c9c9c9'; ctx.fillRect(86, -30, 16, 60);
    const g = ctx.createLinearGradient(0, -36, 0, 36); g.addColorStop(0, '#ffe45c'); g.addColorStop(0.5, '#f5c400'); g.addColorStop(1, '#c79a00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(102, -34); ctx.lineTo(320, -40); ctx.lineTo(330, -40); ctx.lineTo(330, 40); ctx.lineTo(320, 40); ctx.lineTo(102, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b1714'; ctx.fillRect(130, -30, 120, 60);
    ctx.font = '900 21px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5c400'; ctx.fillText('KLEJ', 190, -12); ctx.font = 'bold 13px Arial, sans-serif'; ctx.fillText('KONTAKTOWY', 190, 12);
    ctx.fillStyle = '#e0b400'; for (let i = 0; i < 5; i++) ctx.fillRect(316, -38 + i * 17, 14, 8);    // zagniecenia zgrzewu
    ctx.restore();
  }
  function drawCrayon(x, y, a, s, i) {      // (x, y) = czubek, kredka w dół
    const c = CRAY[i];
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-6, 40, 40, 250);
    ctx.fillStyle = c.c; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, 14); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c79a'; ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(6, 14); ctx.lineTo(17, 46); ctx.lineTo(-17, 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.c; ctx.fillRect(-17, 46, 34, 230);
    ctx.fillStyle = c.d; ctx.fillRect(6, 46, 11, 230);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-12, 46, 6, 230);
    ctx.restore();
  }
  let glueMask = null;
  function drawPadSprite(img, x, y, s, glue, gA) {
    ctx.drawImage(img, x - img.width / 2 * s, y - img.height / 2 * s, img.width * s, img.height * s);
    if (glue) {                        // klej tylko na piance (nie w rozcięciach)
      if (!glueMask) glueMask = mkCanvas(img.width);
      const g = glueMask.getContext('2d'), o = (img.width - glue.width) / 2;
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, img.width, img.width); g.drawImage(glue, o, o);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.globalAlpha = gA; ctx.drawImage(glueMask, x - img.width / 2 * s, y - img.height / 2 * s, img.width * s, img.height * s); ctx.restore();
    }
  }
  function drawMat() {
    ctx.fillStyle = '#c3ccd1'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(70,90,105,0.22)'; ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(70,90,105,0.4)'; ctx.lineWidth = 2.5;
    for (let x = 0; x <= W; x += 200) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 200) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const v = ctx.createRadialGradient(W / 2, H / 2, 350, W / 2, H / 2, 1000);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  function drawCross(x, y, r, col) {
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  }
  function glossA(p) { return p.dryT < 0 ? 0.62 : 0.62 - 0.32 * Math.min(1, p.dryT / PAD_DRY); }
  function drawPadGame() {
    const p = pad, t = p.t;
    ctx.save();
    drawMat();
    // narzędzie z klejem, starym padem albo nowym padem
    drawBrass(TL.x, TL.y, 1);
    if (p.ph !== 'strip' && p.ph !== 'intro') { ctx.save(); ctx.globalAlpha = p.stuck ? 0.4 : glossA(p); ctx.drawImage(p.glueT, TL.x - TL.r, TL.y - TL.r); ctx.restore(); }
    if (p.oldA > 0) { ctx.save(); ctx.globalAlpha = p.oldA; ctx.drawImage(p.old, TL.x - p.old.width / 2, TL.y - p.old.height / 2); ctx.restore(); }
    if (p.stuck) {
      const sx = TL.x + p.stuck.dx, sy = TL.y + p.stuck.dy, k = 1 + Math.max(0, 0.15 - p.stuckT) * 0.6;
      drawPadSprite(p.fresh, sx, sy, k);
      ctx.drawImage(p.chalk, sx - PADR, sy - PADR);
      if (p.ph === 'chalk' && p.chalkLen < CHALK_LEN) {     // strefa do zaznaczenia
        ctx.save(); ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx, sy, PADR * 0.55, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }
    // stół: nowy pad, tubka, kredki
    if (!p.stuck && p.hold !== 'pad') drawPadSprite(p.fresh, p.np.x, p.np.y, 1, p.ph === 'glue' || p.ph === 'pad' ? p.glueP : null, glossA(p));
    if (p.hold !== 'tube') drawTube(p.tube.x - 165, p.tube.y, p.tube.a, 1);
    p.cr.forEach((c, i) => { if (!(p.hold === 'cray' && p.cray === i)) drawCrayon(c.x, c.y - 140, c.a, 1, i); });
    // wskazówki: co teraz złapać
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    const ring = (x, y, r) => { ctx.save(); ctx.strokeStyle = `rgba(242,194,48,${0.35 + 0.5 * pulse})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r + pulse * 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
    if (!p.hold) {
      if (p.ph === 'glue') ring(TUBE_HOME.x, TUBE_HOME.y, 120);
      if (p.ph === 'pad') ring(p.np.x, p.np.y, PADR + 14);
      if (p.ph === 'chalk' && p.chalkLen < CHALK_LEN) CRAY.forEach(c => ring(c.x, CRAY_Y, 70));
    }
    if (p.ph === 'pad') drawCross(TL.x, TL.y, 34, '#f2c230');
    // trzymany przedmiot na wierzchu
    if (p.hold === 'pad') {
      ctx.save(); ctx.globalAlpha = 0.92; ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 26;
      drawPadSprite(p.fresh, p.np.x, p.np.y, 1.04, p.glueP, glossA(p)); ctx.restore();
      drawCross(TL.x, TL.y, 34, '#f2c230');
      const d = Math.hypot(p.np.x - TL.x, p.np.y - TL.y), ok = d * MM < 1;
      ctx.fillStyle = ok ? '#4cc35a' : '#ff8a1e'; ctx.beginPath(); ctx.arc(p.np.x, p.np.y, 7, 0, Math.PI * 2); ctx.fill();
      if (d < TL.r) outlined((d * MM).toFixed(1).replace('.', ',') + ' mm', TL.x, TL.y + TL.R + 34, 32, ok ? '#4cc35a' : '#ffffff');
    }
    if (p.hold === 'tube') drawTube(p.tube.x, p.tube.y, p.tube.a, 1);
    if (p.hold === 'cray') { const c = p.cr[p.cray]; drawCrayon(c.x, c.y, c.a, 1, p.cray); }
    if (p.hold && p.off) {                 // palec pod przedmiotem
      ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.85; ctx.fillText('👆', p.fx, p.fy + 30); ctx.globalAlpha = 1;
    }
    for (const b of p.bits) { ctx.globalAlpha = 1 - b.t / 0.8; ctx.fillStyle = b.c; ctx.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r); }
    ctx.globalAlpha = 1;
    // pasek u góry: krok i postęp
    if (p.ph !== 'intro' && p.ph !== 'done') {
      ctx.fillStyle = 'rgba(27,23,20,0.82)'; ctx.fillRect(0, 0, W, 132);
      const st = padStep(), names = ['ZEDRZYJ STARY PAD', 'POSMARUJ KLEJEM NARZĘDZIE I PAD', 'PRZYKLEJ PAD NA ŚRODEK', 'ZAZNACZ ŚRODEK KREDKĄ'];
      const hints = ['pocieraj palcem po starym padzie', 'złap tubkę i nie puszczając maluj; potem puść tubkę',
        p.dryT >= 0 && p.dryT < PAD_DRY ? 'klej odparowuje... ' + Math.ceil(PAD_DRY - p.dryT) + ' s' : 'złap pad i puść, gdy jego środek trafi w krzyżyk',
        p.chalkLen >= CHALK_LEN ? 'gotowe - puść kredkę' : 'złap kredkę i porysuj w przerywanym kółku'];
      outlined('KROK ' + (st + 1) + '/4: ' + names[st], 40, 42, 40, '#f2c230', 'left');
      outlined(hints[st], 40, 98, 26, '#ffffff', 'left');
      outlined(Math.floor(p.total) + ' s', W - 40, 42, 36, p.total < 30 ? '#4cc35a' : p.total < 45 ? '#f2c230' : '#d8d4cc', 'right');
      const bar = (x, y, w, k, label) => {
        ctx.fillStyle = '#3a3530'; ctx.fillRect(x, y, w, 22); ctx.fillStyle = k >= 1 ? '#4cc35a' : '#f2c230'; ctx.fillRect(x, y, w * Math.min(1, k), 22);
        ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, 22); outlined(label, x - 12, y + 11, 20, '#ffffff', 'right');
      };
      if (st === 0) bar(W - 380, 86, 340, p.gOld.cov / 0.75, 'ZDARTE');
      if (st === 1) { bar(W - 380, 72, 340, p.gT.cov / 0.6, 'NARZĘDZIE'); bar(W - 380, 102, 340, p.gP.cov / 0.6, 'PAD'); }
      if (st === 2 && p.dryT >= 0) bar(W - 380, 86, 340, p.dryT / PAD_DRY, 'KLEJ');
      if (st === 3) bar(W - 380, 86, 340, p.chalkLen / CHALK_LEN, 'KREDKA');
    }
    if (p.msgT > 0) { ctx.globalAlpha = Math.min(1, p.msgT / 0.3); outlined(p.msg, TL.x, 180, 38, p.msg.includes('MOKRY') || p.msg.includes('ZA MAŁO') || p.msg.includes('NAKIERUJ') ? '#ff8a1e' : '#4cc35a'); ctx.globalAlpha = 1; }
    if (p.ph === 'intro') drawPadIntro();
    if (p.ph === 'done') drawPadResults();
    ctx.restore();
  }
  // plansza z instrukcją przed minigrą
  function drawPadIntro() {
    const p = pad, a = Math.min(1, p.t / 0.3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(27,23,20,0.93)'; ctx.fillRect(0, 0, W, H);
    outlined('PAD SIĘ SKOŃCZYŁ! WYMIANA PADU', W / 2, 62, 56, '#f2c230');
    outlined('RSP 20 nie pojedzie dalej bez nowego padu polerskiego', W / 2, 116, 26, '#d8d4cc');
    const steps = [
      ['1. ZEDRZYJ', 'Pocieraj palcem po starym padzie jak zdrapkę, aż odsłonisz mosiądz.'],
      ['2. POSMARUJ KLEJEM', 'Złap tubkę i nie puszczając, posmaruj narzędzie i nowy pad. Puść tubkę i chwilę poczekaj.'],
      ['3. PRZYKLEJ PAD', 'Przeciągnij nowy pad nad narzędzie. Puść, gdy jego środek trafi w krzyżyk.'],
      ['4. ZAZNACZ KREDKĄ', 'Weź czerwoną albo zieloną kredkę i porysuj środek nowego padu.'],
    ];
    steps.forEach(([h, txt], i) => {
      const x = 48 + i * 382, y = 160, w = 358, hh = 560, k = easeOut((p.t - 0.15 - i * 0.12) / 0.35);
      ctx.save(); ctx.globalAlpha = a * Math.max(0, Math.min(1, k)); ctx.translate(0, (1 - Math.max(0, Math.min(1, k))) * 60);
      ctx.fillStyle = '#2a2f3a'; ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, 20) : ctx.rect(x, y, w, hh); ctx.fill(); ctx.stroke();
      // ilustracja na kawałku maty
      ctx.save(); ctx.beginPath(); ctx.rect(x + 14, y + 14, w - 28, 300); ctx.clip();
      ctx.fillStyle = '#c3ccd1'; ctx.fillRect(x + 14, y + 14, w - 28, 300);
      ctx.strokeStyle = 'rgba(70,90,105,0.25)'; ctx.lineWidth = 1;
      for (let gx = x + 14; gx < x + w; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + 320); ctx.stroke(); }
      for (let gy = y + 14; gy < y + 320; gy += 20) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
      drawPadIllu(i, x + w / 2, y + 164, p.t);
      ctx.restore();
      outlined(h, x + w / 2, y + 360, 34, '#f2c230');
      ctx.font = 'bold 26px Arial, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      wrap(txt, w - 40).slice(0, 5).forEach((l, j) => ctx.fillText(l, x + w / 2, y + 412 + j * 34));
      ctx.restore();
    });
    outlined('Gra czeka. Za staranność i tempo do +10. Im więcej punktów, tym dłużej pad wytrzyma (do 4 uruchomień RSP 20).', W / 2, 752, 26, '#d8d4cc');
    const b = padIntroBtn, on = p.t > 1.2, pulse = on ? 1 + Math.sin(p.t * 5) * 0.03 : 1;
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + 22); ctx.scale(pulse, pulse);
    ctx.globalAlpha = a * (on ? 1 : 0.4);
    ctx.fillStyle = '#2f6b3a'; ctx.strokeStyle = '#4cc35a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-b.w / 2, -b.h / 2 + 6, b.w, b.h - 12, 18) : ctx.rect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.fill(); ctx.stroke();
    outlined('ZACZYNAMY!', 0, 6, 42, '#ffffff');
    ctx.restore();
    ctx.restore();
  }
  // małe ilustracje do planszy (animowane)
  let padIlluOld = null, padIlluNew = null;
  function drawPadIllu(i, cx, cy, t) {
    if (!padIlluOld) { padIlluOld = makePadImg(TL.r - 8, true); padIlluNew = makePadImg(PADR, false); }
    const s = 0.5, emoji = (x, y) => { ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', x, y); };
    if (i === 0) {
      drawBrass(cx, cy, s);
      ctx.save(); ctx.beginPath(); ctx.rect(cx - 200, cy - 200, 400, 400); ctx.arc(cx - 30, cy - 10, 62, 0, Math.PI * 2, true); ctx.clip('evenodd');
      drawPadSprite(padIlluOld, cx, cy, s); ctx.restore();
      const ph = (t * 1.3) % 1, fx = cx - 70 + ph * 90, fy = cy - 10 + Math.sin(ph * Math.PI * 6) * 30;
      emoji(fx + 6, fy + 26);
    } else if (i === 1) {
      drawBrass(cx + 60, cy - 20, 0.36);
      ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#e9d98f';
      ctx.beginPath(); ctx.arc(cx + 60, cy - 20, 44, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      drawPadSprite(padIlluNew, cx - 80, cy - 50, 0.32);
      ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#e9d98f'; ctx.beginPath(); ctx.arc(cx - 80, cy - 50, 36, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const ph = (t * 0.8) % 1, tx = cx - 20 + Math.sin(ph * Math.PI * 2) * 80, ty = cy - 30 + Math.cos(ph * Math.PI * 4) * 14;
      drawTube(tx, ty, -1.0, 0.42);
      emoji(tx + 55, ty + 110);
    } else if (i === 2) {
      drawBrass(cx + 50, cy + 10, 0.5);
      const ph = Math.min(1, ((t * 0.6) % 1) * 1.4), e = easeOut(ph);
      const px = cx - 100 + (150) * e, py = cy - 90 + 100 * e;
      drawCross(cx + 50, cy + 10, 18, '#f2c230');
      ctx.save(); ctx.globalAlpha = 0.92; drawPadSprite(padIlluNew, px, py, 0.5); ctx.restore();
      ctx.fillStyle = '#4cc35a'; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
      emoji(px + 4, py + 80);
    } else {
      drawBrass(cx - 20, cy, 0.5); drawPadSprite(padIlluNew, cx - 20, cy, 0.5);
      const ph = (t * 0.9) % 1;
      ctx.strokeStyle = ph < 0.5 ? CRAY[0].c : CRAY[1].c; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2 * Math.min(1, (ph % 0.5) * 2.2), r = 12 + k * 1.6; const x = cx - 20 + Math.cos(a) * r, y = cy + Math.sin(a) * r; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      drawCrayon(cx + 80, cy - 110, 0.25, 0.42, 0); drawCrayon(cx + 125, cy - 100, 0.25, 0.42, 1);
    }
  }
  function drawPadResults() {
    const p = pad, r = p.res, a = Math.min(1, p.pt / 0.3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(27,23,20,0.85)'; ctx.fillRect(0, 0, W, H);
    const k = 1 + Math.max(0, 0.3 - p.pt) * 1.5;
    outlined(r.title, W / 2, 130, 70 * k, r.pts >= 9 ? '#f2c230' : '#4cc35a');
    r.rows.forEach(([txt, pts, max], i) => {
      const y = 260 + i * 70, on = p.pt > 0.3 + i * 0.18;
      if (!on) return;
      outlined(txt, 380, y, 34, '#ffffff', 'left');
      outlined('+' + pts + ' / ' + max, W - 380, y, 34, pts === max ? '#4cc35a' : pts ? '#f2c230' : '#9aa0a6', 'right');
    });
    if (p.pt > 1.3) {
      outlined('RAZEM +' + r.pts, W / 2, 650, 60, '#f2c230');
      { const n = padRunsFor(r.pts); outlined('Pad wystarczy na ' + n + ' ' + (n === 1 ? 'uruchomienie' : 'uruchomienia') + ' RSP 20' + (n < 4 ? ' (najdłużej 4 - za 9+ pkt).' : ' - maksimum!') + (r.mm < 1 ? ' Idealnie na środku: każda RSP 20 +1.' : ''), W / 2, 720, 28, n >= 4 ? '#f2c230' : '#d8d4cc'); }
      if (Math.floor(p.pt * 2) % 2) outlined('dotknij, żeby wrócić do roboty', W / 2, 800, 26, '#9aa0a6');
    }
    ctx.restore();
  }
  // wskaźnik zużycia padu (prawy dół HUD)
  function drawPadWear() {
    const x = W - 300, y = H - 58, k = Math.min(1, padWear), warn = k > 0.75 && Math.floor(clock * 3) % 2;
    ctx.fillStyle = 'rgba(27,23,20,0.55)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 10, y - 8, 286, 48, 12) : ctx.rect(x - 10, y - 8, 286, 48); ctx.fill();
    outlined('PAD', x + 4, y + 16, 22, '#ffffff', 'left');
    ctx.fillStyle = '#3a3530'; ctx.fillRect(x + 64, y + 6, 196, 20);
    ctx.fillStyle = k > 0.75 ? (warn ? '#ff3b30' : '#ff8a1e') : k > 0.45 ? '#f2c230' : '#4cc35a'; ctx.fillRect(x + 64, y + 6, 196 * (1 - k), 20);
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.strokeRect(x + 64, y + 6, 196, 20);
  }
  // ------------------------------------------------------------ kontrola soczewki pod lampą (minigra co 30-40 włączonych maszyn)
  // plansza z instrukcją → stół: włącz lampkę, przeciągnij lupę 8× nad soczewkę → widok w powiększeniu: wskaż rysy, odpryski, mat → ocena
  // przeoczona wada wraca później jako reklamacja od kierownika
  const LK_TIME = 12, LK_LENS = { x: 810, y: 610, r: 135 }, LK_LAMP = { x: 810, y: 190 }, LK_MAG = { x: 1190, y: 650 }, LK_MR = 78, LK_BRUSH = { x: 470, y: 600 };
  const LK_BIG = { x: 800, y: 470, r: 370 }, LK_BTN = { x: 1290, y: 790, w: 270, h: 84 };
  const LK_NAME = { rysa: 'RYSA', odprysk: 'ODPRYSK', mat: 'MAT' };
  let lk = null, lkAt = 0, lkBad = null;
  function lkDefects() {
    const n = Math.random() < 0.15 ? 0 : 1 + Math.floor(Math.random() * 3), out = [], types = ['rysa', 'odprysk', 'mat'].sort(() => Math.random() - 0.5);
    for (let i = 0; i < n; i++) {
      const type = types[i];
      for (let k = 0; k < 40; k++) {
        let d;
        if (type === 'odprysk') {
          const a = Math.random() * Math.PI * 2, w = rnd(0.07, 0.11), dep = rnd(0.06, 0.09);
          const pts = [[Math.cos(a - w), Math.sin(a - w)]];
          for (let j = 1; j < 5; j++) { const aa = a - w + (2 * w) * j / 5, rr = 1 - dep * (0.55 + Math.random() * 0.45) * Math.sin(Math.PI * j / 5); pts.push([Math.cos(aa) * rr, Math.sin(aa) * rr]); }
          pts.push([Math.cos(a + w), Math.sin(a + w)]);
          d = { type, x: Math.cos(a) * 0.95, y: Math.sin(a) * 0.95, pts, a, w };
        } else if (type === 'rysa') {
          const r0 = Math.sqrt(Math.random()) * 0.6, a0 = Math.random() * Math.PI * 2, x0 = Math.cos(a0) * r0, y0 = Math.sin(a0) * r0;
          const ang = Math.random() * Math.PI, L = rnd(0.2, 0.38), bend = rnd(-0.05, 0.05);
          const x1 = x0 + Math.cos(ang) * L, y1 = y0 + Math.sin(ang) * L;
          if (Math.hypot(x1, y1) > 0.85) continue;
          d = { type, x: (x0 + x1) / 2, y: (y0 + y1) / 2, x0, y0, x1, y1, cx: (x0 + x1) / 2 - Math.sin(ang) * bend, cy: (y0 + y1) / 2 + Math.cos(ang) * bend, ph: Math.random() * 6 };
        } else {
          const r0 = Math.sqrt(Math.random()) * 0.6, a0 = Math.random() * Math.PI * 2, s = rnd(0.12, 0.17);
          const dots = []; for (let j = 0; j < 70; j++) { const aa = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * s; dots.push([Math.cos(aa) * rr, Math.sin(aa) * rr * 0.8, rnd(0.6, 1.6)]); }
          d = { type, x: Math.cos(a0) * r0, y: Math.sin(a0) * r0, s, dots };
        }
        if (out.every(o => Math.hypot(o.x - d.x, o.y - d.y) > 0.6)) { out.push(d); break; }
      }
    }
    return out;
  }
  function startLens() {
    lk = { ph: 'intro', t: 0, pt: 0, total: 0, lamp: false, lampT: 0, hold: false, pid: -1, off: 0, mx: LK_MAG.x, my: LK_MAG.y, bx: LK_BRUSH.x, by: LK_BRUSH.y, fx: 0, fy: 0, clean: false, sweepT: 0,
      dust: Array.from({ length: 26 }, (_, i) => { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.82; return { x: Math.cos(a) * r, y: Math.sin(a) * r, r: rnd(1.4, 3.4), k: i < 3 ? 'hair' : 'dot', a: Math.random() * 6, gone: false, t: 0, vx: 0, vy: 0 }; }),
      defs: lkDefects(), fa: 0, marks: [], msg: '', msgT: 0, insT: 0, res: null };
    sfx.chime(); say('KONTROLA SOCZEWKI!', P.x + 60, P.y - 330, '#7fd3ff');
  }
  function lkMsg(s, ok) { lk.msg = s; lk.msgT = 2; lk.msgOk = !!ok; }
  const inBox = (gx, gy, b, m) => gx > b.x - m && gx < b.x + b.w + m && gy > b.y - m && gy < b.y + b.h + m;
  const lkBig = d => ({ x: LK_BIG.x + d.x * LK_BIG.r, y: LK_BIG.y + d.y * LK_BIG.r });
  function lkHitDef(d, gx, gy) {
    const R = LK_BIG.r;
    if (d.type === 'rysa') {
      const ax = LK_BIG.x + d.x0 * R, ay = LK_BIG.y + d.y0 * R, bx = LK_BIG.x + d.x1 * R, by = LK_BIG.y + d.y1 * R;
      const vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((gx - ax) * vx + (gy - ay) * vy) / (vx * vx + vy * vy)));
      return Math.hypot(gx - ax - vx * u, gy - ay - vy * u) < 48;
    }
    const c = lkBig(d);
    return Math.hypot(gx - c.x, gy - c.y) < (d.type === 'mat' ? d.s * R + 34 : 62);
  }
  function lkDown(gx, gy, touch, id) {
    const p = lk; if (!p) return;
    if (p.ph === 'intro') { if (p.t > 1.2 && inBox(gx, gy, padIntroBtn, 20)) { p.ph = 'table'; p.pt = 0; sfx.chime(); } return; }
    if (p.ph === 'done') { if (p.pt > 2.4) lkFinish(); return; }
    if (p.ph === 'table') {
      if (Math.hypot(gx - LK_LAMP.x, gy - LK_LAMP.y) < 105) {
        p.lamp = !p.lamp; p.lampT = 0; tone('square', 2200, 1800, 0.03, 0.05); if (p.lamp) tone('sine', 120, 120, 0.25, 0.02);
        return;
      }
      const grab = (item, ox, oy) => {
        p.hold = item; p.pid = id; sfx.throwCup();
        if (touch) { p.fx = 0; p.fy = 120; } else { p.fx = gx - ox; p.fy = gy - oy; }
        lkMoveTo(gx, gy);
      };
      const ba = lkBrushAng(p), onBrush = [0, 80, 160, 240].some(d => Math.hypot(gx - (p.bx + Math.cos(ba) * d), gy - (p.by + Math.sin(ba) * d)) < 58);
      if (onBrush) {
        if (!p.lamp) { lkMsg('NAJPIERW WŁĄCZ LAMPĘ'); sfx.miss(); return; }
        grab('brush', p.bx, p.by); return;
      }
      if (Math.hypot(gx - p.mx, gy - p.my) < LK_MR + 30) {
        if (!p.lamp) { lkMsg('NAJPIERW WŁĄCZ LAMPĘ'); sfx.miss(); return; }
        if (!p.clean) { lkMsg('NAJPIERW ODKURZ SOCZEWKĘ PĘDZELKIEM'); sfx.miss(); return; }
        grab('mag', p.mx, p.my);
      }
      return;
    }
    if (p.ph === 'inspect') {
      if (inBox(gx, gy, LK_BTN, 10)) { lkResults(); return; }
      const d = p.defs.find(d => !d.found && lkHitDef(d, gx, gy));
      if (d) { d.found = true; d.ft = 0; tone('sine', 880, 1320, 0.14, 0.06); return; }
      if (p.defs.some(d => d.found && lkHitDef(d, gx, gy))) return;   // już zaznaczona
      p.fa++; p.marks.push({ x: gx, y: gy, t: 0 }); sfx.miss(); lkMsg('TU NIC NIE MA (−1)');
    }
  }
  function lkMoveTo(gx, gy) {
    const p = lk;
    if (p.hold === 'brush') {
      const ox = p.bx, oy = p.by; p.bx = gx - p.fx; p.by = gy - p.fy;
      const mvx = p.bx - ox, mvy = p.by - oy, sp = Math.hypot(mvx, mvy);
      if (sp > 2) {
        let n = 0;
        for (const d of p.dust) {
          if (d.gone) continue;
          const x = LK_LENS.x + d.x * LK_LENS.r, y = LK_LENS.y + d.y * LK_LENS.r * 0.8;
          if (Math.hypot(x - p.bx, y - p.by) < 52) { d.gone = true; d.t = 0; d.vx = mvx * 12 + rnd(-60, 60); d.vy = mvy * 12 + rnd(-60, 60); n++; }
        }
        if (Math.hypot(p.bx - LK_LENS.x, p.by - LK_LENS.y) < LK_LENS.r + 30 && p.sweepT <= 0) { noise(0.12, 0.05, 2500); p.sweepT = 0.12; }
        if (n && !p.clean && p.dust.filter(d => !d.gone).length <= 1) {
          p.clean = true; for (const d of p.dust) if (!d.gone) { d.gone = true; d.t = 0; }
          tone('sine', 660, 990, 0.18, 0.05); lkMsg('CZYSTA! TERAZ LUPA', true);
        }
      }
      return;
    }
    if (p.hold !== 'mag') return;
    p.mx = gx - p.fx; p.my = gy - p.fy;
    if (Math.hypot(p.mx - LK_LENS.x, p.my - LK_LENS.y) < LK_LENS.r * 0.6) { p.hold = false; p.ph = 'zoom'; p.pt = 0; p.zx = p.mx; p.zy = p.my; tone('sine', 300, 900, 0.35, 0.05); }
  }
  function lkMove(gx, gy, id) { const p = lk; if (p && p.hold && id === p.pid) lkMoveTo(gx, gy); }
  function lkUp(id) {
    const p = lk; if (!p || !p.hold || id !== p.pid) return;
    if (p.hold === 'brush') { p.bx = LK_BRUSH.x; p.by = LK_BRUSH.y; }   // pędzel wraca na swoje miejsce
    p.hold = false;
  }
  function lkResults() {
    const p = lk, n = p.defs.length, f = p.defs.filter(d => d.found).length, T = p.insT, rows = [];
    if (n) {
      rows.push(['Znalezione wady: ' + f + ' z ' + n, f * 2, n * 2]);
      rows.push([f === n ? 'Komplet - nic nie uciekło' : 'Przeoczone: ' + p.defs.filter(d => !d.found).map(d => LK_NAME[d.type].toLowerCase()).join(', '), f === n ? 2 : 0, 2]);
    } else rows.push(['Soczewka czysta' + (p.fa ? ', ale szukałeś dziury w całym' : ' i tak oceniona'), p.fa ? 0 : 3, 3]);
    rows.push(['Fałszywe alarmy: ' + p.fa, -p.fa, 0]);
    rows.push(['Czas: ' + T.toFixed(1).replace('.', ',') + ' s', T < 6 ? 1 : 0, 1]);
    const pts = Math.max(0, rows.reduce((s, r) => s + r[1], 0)), miss = n - f;
    p.res = { rows, pts, miss, title: miss ? 'PRZEOCZONA WADA!' : pts >= (n ? n * 2 + 3 : 4) ? 'OKO JAK SOKÓŁ!' : 'SOCZEWKA SPRAWDZONA' };
    p.ph = 'done'; p.pt = 0;
    if (miss) sfx.miss(); else sfx.medal();
  }
  function lkFinish() {
    const r = lk.res;
    score += r.pts; counterFlash = 0.3;
    if (r.pts) say('+' + r.pts + ' ZA KONTROLĘ!', P.x + 60, P.y - 330, '#4cc35a');
    if (r.miss) lkBad = { at: passed + lrint(8, 14), n: r.miss };
    lk = null; countT = COUNT;
  }
  // reklamacja za przeoczone wady: kilka maszyn później
  function lkComplaint() {
    const f = Math.min(9, 3 * lkBad.n);
    score = Math.max(0, score - f); counterFlash = 1.5; shake(0.4, 10);
    announce('REKLAMACJA!', 'postac/kierownik', 'Reklamacja od klienta! Wada na soczewce, którą puściłeś z kontroli!', 'boss');
    say('-' + f + ' PRZEOCZONA WADA', P.x + 60, P.y - 330, '#e1302b');
    lkBad = null;
  }
  function updateLk(dt) {
    const p = lk; p.t += dt; p.pt += dt; p.msgT = Math.max(0, p.msgT - dt); p.lampT += dt;
    if (p.ph === 'table' || p.ph === 'zoom' || p.ph === 'inspect') p.total += dt;
    if (p.ph === 'zoom' && p.pt > 0.7) { p.ph = 'inspect'; p.pt = 0; }
    p.sweepT -= dt;
    for (const d of p.dust) if (d.gone) { d.t += dt; d.x += d.vx * dt / LK_LENS.r; d.y += d.vy * dt / LK_LENS.r; }
    if (p.ph === 'inspect') {
      p.insT += dt;
      for (const d of p.defs) if (d.found) d.ft += dt;
      for (const m of p.marks) m.t += dt;
      if (p.insT >= LK_TIME) { p.insT = LK_TIME; lkResults(); }
    }
    updateFx(dt, 0);
  }
  // ---- rysowanie: stanowisko kontroli w "budzie" (czarna skrzynia z ledem, zielona mata, kartka w kratkę)
  function drawBudaLamp(x, y, s, on) {
    // czarna cylindryczna lampa na ramieniu, zielony przycisk na górze
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#0c0c0d'; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-440, -150); ctx.quadraticCurveTo(-250, -110, -70, -40); ctx.stroke();
    ctx.strokeStyle = '#2a2b2e'; ctx.lineWidth = 12; ctx.stroke();
    ctx.fillStyle = '#141516'; ctx.strokeStyle = '#000'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-62, -48, 124, 112, 14) : ctx.rect(-62, -48, 124, 112); ctx.fill(); ctx.stroke();
    const hg = ctx.createLinearGradient(-62, 0, 62, 0); hg.addColorStop(0, 'rgba(255,255,255,0.0)'); hg.addColorStop(0.3, 'rgba(255,255,255,0.12)'); hg.addColorStop(0.45, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg; ctx.fillRect(-60, -46, 120, 108);
    ctx.fillStyle = '#26272a'; ctx.beginPath(); ctx.ellipse(0, -48, 62, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = on ? '#4cd964' : '#1f7a35'; ctx.beginPath(); ctx.ellipse(14, -50, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (on) { ctx.fillStyle = 'rgba(76,217,100,0.35)'; ctx.beginPath(); ctx.ellipse(14, -50, 24, 10, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#0c0c0d'; ctx.beginPath(); ctx.ellipse(0, 64, 62, 15, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = on ? '#fffbe8' : '#55585c'; ctx.beginPath(); ctx.ellipse(0, 66, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawBrush(x, y, s, ang) {
    // pędzel: (x, y) = środek włosia, trzonek idzie w kierunku ang
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(160, 22, 190, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2cfa3'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(70, -13, 280, 26, 13) : ctx.rect(70, -13, 280, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(80, -9, 260, 5);
    ctx.fillStyle = '#c9b48a'; ctx.fillRect(56, -16, 40, 32); ctx.strokeRect(56, -16, 40, 32);
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(40 + i * 5, -18); ctx.lineTo(46 + i * 5, 18); ctx.stroke(); }
    ctx.fillStyle = '#9b8a6a'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.fillRect(30, -18, 30, 36); ctx.strokeRect(30, -18, 30, 36);
    ctx.fillStyle = '#3a2a20'; ctx.beginPath();
    ctx.moveTo(32, -18); ctx.quadraticCurveTo(-30, -52, -62, -6); ctx.quadraticCurveTo(-66, 30, -20, 44); ctx.quadraticCurveTo(14, 40, 32, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,90,70,0.7)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(28, -12 + i * 3.6); ctx.quadraticCurveTo(-10, -20 + i * 7, -54 + Math.abs(i - 4) * 4, -26 + i * 8); ctx.stroke(); }
    ctx.restore();
  }
  function drawLoupe(x, y, s) {
    // lupa PZO 8×: czarny cylinder z oprawą i soczewką
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(18, 30, LK_MR + 6, LK_MR * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111214'; ctx.strokeStyle = '#000'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 26, LK_MR, LK_MR * 0.86, 0, 0, Math.PI); ctx.lineTo(-LK_MR, 0); ctx.ellipse(0, 0, LK_MR, LK_MR * 0.86, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9aa3ab'; ctx.font = 'bold 15px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PZO 8×', 0, LK_MR * 0.86 + 12);
    ctx.fillStyle = '#1c1d20'; ctx.beginPath(); ctx.ellipse(0, 0, LK_MR, LK_MR * 0.86, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#70777e'; ctx.beginPath(); ctx.ellipse(0, 0, LK_MR - 12, LK_MR * 0.86 - 11, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(-20, -18, 6, 0, 0, LK_MR - 20);
    g.addColorStop(0, 'rgba(240,250,255,0.95)'); g.addColorStop(0.6, 'rgba(170,195,210,0.85)'); g.addColorStop(1, 'rgba(110,130,145,0.9)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, LK_MR - 22, LK_MR * 0.86 - 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-18, -16, 7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(20, 10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawLensDisc(x, y, r) {
    // płaska soczewka leżąca na kartce: widać grubość (rant) i blik
    ctx.save();
    ctx.fillStyle = 'rgba(40,50,60,0.18)'; ctx.beginPath(); ctx.ellipse(x + r * 0.1, y + r * 0.2, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,215,225,0.55)'; ctx.strokeStyle = 'rgba(90,110,125,0.8)'; ctx.lineWidth = Math.max(1.5, r * 0.02);
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.16, r, r * 0.8, 0, 0, Math.PI); ctx.lineTo(x - r, y); ctx.ellipse(x, y, r, r * 0.8, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.05, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.6, 'rgba(225,236,244,0.55)'); g.addColorStop(1, 'rgba(170,195,210,0.75)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.22, Math.max(2, r * 0.06), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - r * 0.35, y + r * 0.1, Math.max(1.5, r * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawCard(x, y, rot, i) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#efe4cf'; ctx.strokeStyle = '#5a2b24'; ctx.lineWidth = 2;
    ctx.fillRect(-30, -44, 60, 88); ctx.strokeRect(-30, -44, 60, 88); ctx.strokeRect(-25, -39, 50, 78);
    ctx.fillStyle = '#5a2b24';
    ctx.beginPath(); ctx.arc(0, -10, 11, 0, Math.PI * 2); ctx.fill();                       // czaszka
    ctx.fillStyle = '#efe4cf'; ctx.beginPath(); ctx.arc(-4, -11, 3, 0, Math.PI * 2); ctx.arc(4, -11, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a2b24'; ctx.fillRect(-12, 3, 24, 26 - (i % 2) * 8);
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(['A', 'K', 'Q', 'J', 'J'][i % 5], -26, -41);
    ctx.restore();
  }
  function drawMug(x, y, col, dark) {
    ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x + 44, y - 42, 20, 24, 0, -1.4, 1.4); ctx.lineWidth = 9; ctx.strokeStyle = col; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#1b1714';
    ctx.fillRect(x - 36, y - 86, 72, 86); ctx.strokeRect(x - 36, y - 86, 72, 86);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(x, y - 86, 36, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // pędzel / lupa w ręce: co trzymamy i gdzie leży
  const lkBrushAng = p => p.hold === 'brush' ? 2.3 : 2.55;
  function drawBudaScene(p, t) {
    // tylna ściana budy: czarna blacha, led u góry
    ctx.fillStyle = '#121315'; ctx.fillRect(0, 0, W, 330);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
    for (const x of [240, 1360]) { ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 330); ctx.stroke(); }
    ctx.fillStyle = '#d9f2ff'; ctx.fillRect(0, 0, W, 10);
    const led = ctx.createLinearGradient(0, 10, 0, 140); led.addColorStop(0, 'rgba(200,235,255,0.22)'); led.addColorStop(1, 'rgba(200,235,255,0)');
    ctx.fillStyle = led; ctx.fillRect(0, 10, W, 130);
    for (const s of [[150, 120], [1450, 120], [800, 40]]) { ctx.fillStyle = '#3a3c40'; ctx.beginPath(); ctx.arc(s[0], s[1], 5, 0, Math.PI * 2); ctx.fill(); }
    // karty z czaszkami na ścianie
    [[420, 110, -0.12], [560, 150, 0.15], [1010, 120, 0.08], [1130, 190, -0.2], [1240, 110, 0.1], [1330, 80, -0.08]].forEach(([x, y, r], i) => drawCard(x, y, r, i));
    // tabliczka UWAGA
    ctx.save(); ctx.translate(1490, 160); ctx.rotate(0.02);
    ctx.fillStyle = '#f5d01e'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.fillRect(-70, -95, 140, 190); ctx.strokeRect(-70, -95, 140, 190);
    ctx.fillStyle = '#1b1714'; ctx.beginPath(); ctx.moveTo(-52, -60); ctx.lineTo(-36, -86); ctx.lineTo(-20, -60); ctx.fill();
    ctx.font = '900 20px Arial, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('UWAGA!', -16, -72);
    ctx.font = 'bold 11px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PORZĄDEK TO NIE OPCJA.', 0, -40);
    ctx.font = '900 15px Arial, sans-serif'; ctx.fillText('TO OBOWIĄZEK.', 0, -22);
    ctx.fillStyle = 'rgba(27,23,20,0.75)'; for (let i = 0; i < 4; i++) ctx.fillRect(-60 + i * 31, -6, 26, 40);
    ctx.fillStyle = '#1b1714'; ctx.font = '900 13px Arial, sans-serif'; ctx.fillText('KARY: CIELESNE', 0, 50); ctx.fillText('I PSYCHICZNE.', 0, 66);
    ctx.restore();
    // stojak z czujnikiem zegarowym po lewej
    ctx.fillStyle = '#b9c0c6'; ctx.fillRect(96, 70, 16, 300); ctx.fillStyle = '#5b6168'; ctx.fillRect(60, 360, 110, 22);
    ctx.fillStyle = '#e9ecef'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(104, 190, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c7d3c4'; ctx.fillRect(74, 172, 60, 30); ctx.fillStyle = '#e1302b'; ctx.beginPath(); ctx.arc(134, 158, 6, 0, Math.PI * 2); ctx.fill();
    // blat (czarny) + krawędź tylnej ściany
    ctx.fillStyle = '#1b1b1d'; ctx.fillRect(0, 330, W, H - 330);
    ctx.fillStyle = '#0a0a0b'; ctx.fillRect(0, 326, W, 8);
    // kubki i butelka na tyłach blatu
    drawMug(1260, 392, '#d6312b', '#6b4a2a'); ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Arial, sans-serif'; ctx.save(); ctx.translate(1240, 352); ctx.rotate(-1.4); ctx.fillText('NESCAFÉ', 0, 0); ctx.restore();
    drawMug(1480, 420, '#f08a24', '#5a3a1a');
    ctx.save(); ctx.fillStyle = 'rgba(215,235,245,0.55)'; ctx.strokeStyle = 'rgba(60,70,80,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(1340, 190, 70, 200, 16) : ctx.rect(1340, 190, 70, 200); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d98fd0'; ctx.fillRect(1342, 230, 66, 60); ctx.fillStyle = '#7b3fb0'; ctx.fillRect(1358, 168, 34, 24); ctx.restore();
    // kubek na długopisy
    ctx.fillStyle = '#3b6fd6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.fillRect(250, 300, 80, 92); ctx.strokeRect(250, 300, 80, 92);
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(290, 346, 16, 0, Math.PI * 2); ctx.fill();
    [['#e1302b', 262], ['#1b1714', 280], ['#e1302b', 298], ['#7fd3ff', 314]].forEach(([c, x], i) => { ctx.fillStyle = c; ctx.fillRect(x, 248 + i * 6, 8, 54); });
    // zielona mata do cięcia z żółtą siatką (perspektywa)
    const mat = [[330, 372], [1290, 372], [1470, H + 10], [150, H + 10]];
    ctx.save(); ctx.beginPath(); mat.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = '#14957a'; ctx.fill(); ctx.clip();
    const vx = 810, vy = -900;
    for (let i = -24; i <= 24; i++) {
      const bx = 810 + i * 46; ctx.strokeStyle = i % 5 ? 'rgba(232,214,75,0.55)' : 'rgba(240,222,80,0.95)'; ctx.lineWidth = i % 5 ? 1.5 : 3;
      ctx.beginPath(); ctx.moveTo(bx, H + 10); ctx.lineTo(vx + (bx - vx) * (372 - vy) / (H + 10 - vy), 372); ctx.stroke();
    }
    for (let j = 0, y = 372; y < H + 10; j++) { ctx.strokeStyle = j % 5 ? 'rgba(232,214,75,0.55)' : 'rgba(240,222,80,0.95)'; ctx.lineWidth = j % 5 ? 1.5 : 3; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); y += 18 + j * 0.9; }
    ctx.strokeStyle = 'rgba(240,222,80,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(150, H + 10, 330, -Math.PI / 2, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(150, H + 10, 420, -Math.PI / 2, 0); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#0c5f4c'; ctx.lineWidth = 3; ctx.beginPath(); mat.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    // dwie ciemne soczewki z boku i długopisy
    for (const [x, y] of [[470, 430], [560, 424]]) { ctx.fillStyle = '#1e2a24'; ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 34, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(x - 8, y - 6, 10, 4, -0.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.translate(1300, 560); ctx.rotate(-1.1); ctx.fillStyle = '#e9edf2'; ctx.fillRect(-120, -7, 240, 14); ctx.fillStyle = '#2f62d6'; ctx.fillRect(60, -9, 60, 18); ctx.fillRect(-120, -4, 30, 8); ctx.restore();
    // kartka w kratkę pod soczewką
    ctx.save(); ctx.translate(LK_LENS.x + 10, LK_LENS.y + 10); ctx.rotate(-0.03);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-282, -158, 580, 340);
    ctx.fillStyle = '#eef0f5'; ctx.fillRect(-290, -170, 580, 340);
    ctx.strokeStyle = 'rgba(120,150,200,0.35)'; ctx.lineWidth = 1;
    for (let x = -290; x <= 290; x += 18) { ctx.beginPath(); ctx.moveTo(x, -170); ctx.lineTo(x, 170); ctx.stroke(); }
    for (let y = -170; y <= 170; y += 18) { ctx.beginPath(); ctx.moveTo(-290, y); ctx.lineTo(290, y); ctx.stroke(); }
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(250, -120); ctx.lineTo(200, 140); ctx.stroke();
    ctx.fillStyle = '#2b2b2b'; ctx.font = '28px "Comic Sans MS", cursive'; ctx.textAlign = 'center'; ctx.fillText('63', 238, 100);
    ctx.restore();
  }
  function drawLkTable() {
    const p = lk, t = p.t;
    drawBudaScene(p, t);
    // światło lampy na soczewkę
    if (p.lamp) {
      const a = Math.min(1, p.lampT / 0.15);
      ctx.save(); ctx.globalAlpha = a;
      const cone = ctx.createLinearGradient(0, LK_LAMP.y + 60, 0, LK_LENS.y + 120);
      cone.addColorStop(0, 'rgba(255,252,230,0.35)'); cone.addColorStop(1, 'rgba(255,252,230,0.08)');
      ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(LK_LAMP.x - 40, LK_LAMP.y + 66); ctx.lineTo(LK_LAMP.x + 40, LK_LAMP.y + 66);
      ctx.lineTo(LK_LENS.x + 300, LK_LENS.y + 60); ctx.lineTo(LK_LENS.x - 300, LK_LENS.y + 60); ctx.closePath(); ctx.fill();
      const spot = ctx.createRadialGradient(LK_LENS.x, LK_LENS.y, 20, LK_LENS.x, LK_LENS.y, 330);
      spot.addColorStop(0, 'rgba(255,253,235,0.45)'); spot.addColorStop(1, 'rgba(255,253,235,0)');
      ctx.fillStyle = spot; ctx.beginPath(); ctx.ellipse(LK_LENS.x, LK_LENS.y, 330, 250, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    drawLensDisc(LK_LENS.x, LK_LENS.y, LK_LENS.r);
    // kurz na soczewce
    for (const d of p.dust) {
      const x = LK_LENS.x + d.x * LK_LENS.r, y = LK_LENS.y + d.y * LK_LENS.r * 0.8, a = d.gone ? Math.max(0, 1 - d.t / 0.5) : 1;
      if (a <= 0) continue;
      ctx.save(); ctx.globalAlpha = a * (p.lamp ? 1 : 0.35);
      if (d.k === 'hair') { ctx.strokeStyle = '#4a4540'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(d.a) * 14, y + Math.sin(d.a) * 14 + 6, x + Math.cos(d.a) * 26, y + Math.sin(d.a) * 26); ctx.stroke(); }
      else { ctx.fillStyle = d.r > 2.6 ? '#5c564f' : '#8a847b'; ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI * 2); ctx.fill(); if (p.lamp) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(x - d.r * 0.4, y - d.r * 0.4, d.r * 0.35, 0, Math.PI * 2); ctx.fill(); } }
      ctx.restore();
    }
    if (p.hold !== 'brush') drawBrush(p.bx, p.by, 1, lkBrushAng(p));
    if (p.hold !== 'mag') drawLoupe(p.mx, p.my, 1);
    if (!p.lamp) { ctx.fillStyle = 'rgba(6,7,10,0.5)'; ctx.fillRect(0, 0, W, H); }
    drawBudaLamp(LK_LAMP.x, LK_LAMP.y, 1, p.lamp);
    if (p.hold === 'brush') drawBrush(p.bx, p.by, 1.05, lkBrushAng(p));
    if (p.hold === 'mag') drawLoupe(p.mx, p.my, 1.08);
    // podpowiedzi
    const step = !p.lamp ? 0 : !p.clean ? 1 : 2;
    const tip = ['WŁĄCZ LAMPĘ - ZIELONY PRZYCISK NA GÓRZE', 'ODKURZ SOCZEWKĘ PĘDZELKIEM', 'ZŁAP LUPĘ I NAJEDŹ NIĄ NA SOCZEWKĘ'][step];
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(W / 2 - 470, 836, 940, 56);
    outlined(tip, W / 2, 864, 38, '#f2c230');
    const pu = 1 + Math.sin(t * 6) * 0.12;
    ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 6;
    if (step === 0) { ctx.beginPath(); ctx.ellipse(LK_LAMP.x + 14, LK_LAMP.y - 50, 40 * pu, 22 * pu, 0, 0, Math.PI * 2); ctx.stroke(); }
    else if (!p.hold) {
      const fx = step === 1 ? p.bx : p.mx, fy = step === 1 ? p.by : p.my, ph = (t * 0.7) % 1, e = easeOut(Math.min(1, ph * 1.4));
      ctx.save(); ctx.globalAlpha = 0.6 * (1 - ph); ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + (LK_LENS.x - fx) * e, fy + (LK_LENS.y - fy) * e); ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.arc(fx, fy, 70 * pu, 0, Math.PI * 2); ctx.stroke();
    }
    if (step === 1 && p.dust.length) {
      const left = p.dust.filter(d => !d.gone).length;
      outlined('Pyłki: ' + left, LK_LENS.x, LK_LENS.y - LK_LENS.r - 40, 30, '#ffffff');
    }
    if (p.msgT > 0) outlined(p.msg, W / 2, 790, 40, p.msgOk ? '#4cc35a' : '#ff5a4f');
  }
  function drawLkBig(reveal) {
    const p = lk, t = p.t, R = LK_BIG.r, cx = LK_BIG.x, cy = LK_BIG.y;
    ctx.fillStyle = '#0b0d10'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R + 60, 0, Math.PI * 2); ctx.clip();
    // tło pod lupą: stół w świetle lampki
    const bg = ctx.createRadialGradient(cx - 150, cy - 150, 50, cx, cy, R + 80);
    bg.addColorStop(0, '#5d6670'); bg.addColorStop(1, '#262b31'); ctx.fillStyle = bg; ctx.fillRect(cx - R - 80, cy - R - 80, 2 * R + 160, 2 * R + 160);
    // soczewka
    const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    g.addColorStop(0, '#2f3d48'); g.addColorStop(0.75, '#1c2731'); g.addColorStop(1, '#3b5566');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    // odbicie lampki
    const hl = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.45, 4, cx - R * 0.42, cy - R * 0.45, R * 0.32);
    hl.addColorStop(0, 'rgba(255,250,225,0.5)'); hl.addColorStop(1, 'rgba(255,250,225,0)');
    ctx.fillStyle = hl; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    // wady
    for (const d of p.defs) {
      if (d.type === 'rysa') {
        const a = 0.55 + 0.3 * Math.sin(t * 3 + d.ph);
        ctx.save(); ctx.shadowColor = 'rgba(220,240,255,0.9)'; ctx.shadowBlur = 8;
        ctx.strokeStyle = `rgba(232,244,255,${a})`; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx + d.x0 * R, cy + d.y0 * R); ctx.quadraticCurveTo(cx + d.cx * R, cy + d.cy * R, cx + d.x1 * R, cy + d.y1 * R); ctx.stroke();
        ctx.lineWidth = 1; ctx.strokeStyle = `rgba(255,255,255,${a * 0.6})`;
        ctx.beginPath(); ctx.moveTo(cx + (d.x0 + 0.02) * R, cy + (d.y0 + 0.015) * R); ctx.lineTo(cx + ((d.x0 + d.x1) / 2) * R, cy + ((d.y0 + d.y1) / 2 + 0.01) * R); ctx.stroke();
        ctx.restore();
      } else if (d.type === 'mat') {
        const c = lkBig(d), s = d.s * R;
        const mg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, s);
        mg.addColorStop(0, 'rgba(215,222,228,0.26)'); mg.addColorStop(0.7, 'rgba(215,222,228,0.14)'); mg.addColorStop(1, 'rgba(215,222,228,0)');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(c.x, c.y, s, s * 0.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(240,244,248,0.15)';
        for (const [dx, dy, rr] of d.dots) { ctx.beginPath(); ctx.arc(c.x + dx * R, c.y + dy * R, rr, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
    // odpryski na krawędzi (rysowane po krawędzi, poza klipem)
    for (const d of p.defs) if (d.type === 'odprysk') {
      ctx.fillStyle = 'rgba(170,200,218,0.45)'; ctx.beginPath();
      d.pts.forEach(([x, y], i) => i ? ctx.lineTo(cx + x * R, cy + y * R) : ctx.moveTo(cx + x * R, cy + y * R));
      for (let j = 4; j >= 0; j--) { const aa = d.a - d.w + 2 * d.w * j / 4; ctx.lineTo(cx + Math.cos(aa) * (R + 4), cy + Math.sin(aa) * (R + 4)); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(235,246,255,0.85)'; ctx.lineWidth = 2.5; ctx.beginPath();
      d.pts.forEach(([x, y], i) => i ? ctx.lineTo(cx + x * R, cy + y * R) : ctx.moveTo(cx + x * R, cy + y * R)); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(235,246,255,0.5)';
      for (let j = 1; j < 4; j++) { const [x, y] = d.pts[j]; ctx.beginPath(); ctx.moveTo(cx + x * R, cy + y * R); ctx.lineTo(cx + x * R * 0.96, cy + y * R * 0.96); ctx.stroke(); }
    }
    ctx.strokeStyle = 'rgba(160,205,230,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // oprawa lupy + winieta
    const vg = ctx.createRadialGradient(cx, cy, R, cx, cy, R + 60);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(cx, cy, R + 60, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(cx, cy, R + 72, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#6d757e'; ctx.lineWidth = 20; ctx.stroke();
    // zaznaczenia
    for (const d of p.defs) {
      const c = lkBig(d), rr = d.type === 'rysa' ? Math.hypot(d.x1 - d.x0, d.y1 - d.y0) * R / 2 + 26 : d.type === 'mat' ? d.s * R + 14 : 56;
      if (d.found) {
        const k = 1 + Math.max(0, 0.25 - d.ft) * 2;
        ctx.strokeStyle = '#e1302b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c.x, c.y, rr * k, 0, Math.PI * 2); ctx.stroke();
        outlined(LK_NAME[d.type], c.x, c.y - rr - 26, 28, '#ff5a4f');
      } else if (reveal) {
        ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(c.x, c.y, rr * (1 + Math.sin(t * 8) * 0.05), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        outlined('PRZEOCZONY ' + LK_NAME[d.type], c.x, c.y - rr - 26, 28, '#f2c230');
      }
    }
    for (const m of p.marks) if (m.t < 0.8) {
      ctx.save(); ctx.globalAlpha = 1 - m.t / 0.8; ctx.strokeStyle = '#e1302b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x - 20, m.y - 20); ctx.lineTo(m.x + 20, m.y + 20); ctx.moveTo(m.x + 20, m.y - 20); ctx.lineTo(m.x - 20, m.y + 20); ctx.stroke(); ctx.restore();
    }
  }
  function drawLkInspectUi() {
    const p = lk, left = Math.max(0, LK_TIME - p.insT), warn = left < 4 && Math.floor(p.t * 4) % 2;
    outlined('WSKAŻ PALCEM', 40, 50, 40, '#f2c230', 'left'); outlined('WADY', 40, 96, 40, '#f2c230', 'left');
    ctx.font = 'bold 24px Arial, sans-serif'; ctx.fillStyle = '#d8d4cc'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ['rysy, odpryski na krawędzi,', 'matowe plamy (niedopolerowane)', '', 'Czysta soczewka?', 'Stuknij GOTOWE.'].forEach((l, i) => ctx.fillText(l, 40, 150 + i * 34));
    const x = 1250, y = 40, w = 310;
    outlined(left.toFixed(1).replace('.', ',') + ' s', x + w / 2, y + 22, 40, warn ? '#ff3b30' : '#ffffff');
    ctx.fillStyle = '#3a3530'; ctx.fillRect(x, y + 56, w, 22);
    ctx.fillStyle = left < 4 ? '#ff3b30' : left < 8 ? '#f2c230' : '#4cc35a'; ctx.fillRect(x, y + 56, w * left / LK_TIME, 22);
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.strokeRect(x, y + 56, w, 22);
    const f = p.defs.filter(d => d.found).length;
    outlined('Zaznaczone: ' + f, x + w / 2, y + 120, 30, '#ffffff');
    const b = LK_BTN;
    ctx.fillStyle = '#2f6b3a'; ctx.strokeStyle = '#4cc35a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b.x, b.y, b.w, b.h, 18) : ctx.rect(b.x, b.y, b.w, b.h); ctx.fill(); ctx.stroke();
    outlined('GOTOWE', b.x + b.w / 2, b.y + b.h / 2, 40, '#ffffff');
    if (p.msgT > 0) outlined(p.msg, 230, 820, 34, '#ff5a4f');
  }
  function drawLensGame() {
    const p = lk;
    ctx.save();
    if (p.ph === 'intro') { drawMat(); drawLkIntro(); }
    else if (p.ph === 'table') drawLkTable();
    else if (p.ph === 'zoom') {
      drawLkTable();
      const k = easeOut(Math.min(1, p.pt / 0.7)), s = 0.25 + 0.75 * k;
      ctx.save(); ctx.globalAlpha = k;
      ctx.translate(p.zx + (LK_BIG.x - p.zx) * k, p.zy + (LK_BIG.y - p.zy) * k); ctx.scale(s, s); ctx.translate(-LK_BIG.x, -LK_BIG.y);
      drawLkBig(false); ctx.restore();
    } else if (p.ph === 'inspect') { drawLkBig(false); drawLkInspectUi(); }
    else { drawLkBig(true); if (p.pt > 1.5) drawLkResults(); }
    ctx.restore();
  }
  function drawLkIntro() {
    const p = lk, a = Math.min(1, p.t / 0.3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(27,23,20,0.93)'; ctx.fillRect(0, 0, W, H);
    outlined('KONTROLA SOCZEWKI W BUDZIE', W / 2, 62, 56, '#7fd3ff');
    outlined('Operator zdjął soczewkę z maszyny i zaniósł ją do budy. Sprawdź ją, zanim pojedzie do klienta.', W / 2, 116, 26, '#d8d4cc');
    const steps = [
      ['1. WŁĄCZ LAMPĘ', 'Stuknij zielony przycisk na górze lampy. Światło pada na soczewkę.'],
      ['2. ODKURZ', 'Złap pędzelek i zamiataj po soczewce, aż znikną wszystkie pyłki.'],
      ['3. NAJEDŹ LUPĄ', 'Złap lupę PZO 8× i przeciągnij ją nad soczewkę. Widok się powiększy.'],
      ['4. WSKAŻ WADY', 'W ' + LK_TIME + ' s stuknij rysy, odpryski i matowe plamy. Czysta? GOTOWE.'],
    ];
    steps.forEach(([h, txt], i) => {
      const x = 48 + i * 382, y = 160, w = 358, hh = 560, k = Math.max(0, Math.min(1, easeOut((p.t - 0.15 - i * 0.12) / 0.35)));
      ctx.save(); ctx.globalAlpha = a * k; ctx.translate(0, (1 - k) * 60);
      ctx.fillStyle = '#2a2f3a'; ctx.strokeStyle = '#7fd3ff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, 20) : ctx.rect(x, y, w, hh); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(x + 14, y + 14, w - 28, 300); ctx.clip();
      drawLkIllu(i, x + 14, y + 14, w - 28, 300, p.t);
      ctx.restore();
      outlined(h, x + w / 2, y + 360, 34, '#7fd3ff');
      ctx.font = 'bold 26px Arial, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      wrap(txt, w - 40).slice(0, 5).forEach((l, j) => ctx.fillText(l, x + w / 2, y + 412 + j * 34));
      ctx.restore();
    });
    outlined('Gra czeka. Każda znaleziona wada +2. Przeoczona wróci jako reklamacja od kierownika (−3).', W / 2, 752, 26, '#d8d4cc');
    const b = padIntroBtn, on = p.t > 1.2, pulse = on ? 1 + Math.sin(p.t * 5) * 0.03 : 1;
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + 22); ctx.scale(pulse, pulse);
    ctx.globalAlpha = a * (on ? 1 : 0.4);
    ctx.fillStyle = '#2f6b3a'; ctx.strokeStyle = '#4cc35a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-b.w / 2, -b.h / 2 + 6, b.w, b.h - 12, 18) : ctx.rect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.fill(); ctx.stroke();
    outlined('ZACZYNAMY!', 0, 6, 42, '#ffffff');
    ctx.restore();
    ctx.restore();
  }
  const LK_ILLU_DUST = Array.from({ length: 14 }, (_, i) => [Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.18), Math.sin(i * 2.4) * (0.2 + (i % 4) * 0.18)]);
  function drawLkIllu(i, x, y, w, h, t) {
    const cx = x + w / 2, cy = y + h / 2, emoji = (ex, ey) => { ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', ex, ey); };
    if (i < 3) {
      ctx.fillStyle = '#121315'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#14957a'; ctx.fillRect(x, y + 110, w, h - 110);
      ctx.strokeStyle = 'rgba(232,214,75,0.6)'; ctx.lineWidth = 1.5;
      for (let gx = x; gx < x + w; gx += 22) { ctx.beginPath(); ctx.moveTo(gx, y + 110); ctx.lineTo(gx, y + h); ctx.stroke(); }
      for (let gy = y + 110; gy < y + h; gy += 22) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
      ctx.fillStyle = '#eef0f5'; ctx.fillRect(cx - 120, cy + 10, 240, 120);
    }
    if (i === 0) {
      const on = (t * 0.8) % 1 > 0.45;
      if (on) { ctx.fillStyle = 'rgba(255,253,235,0.35)'; ctx.beginPath(); ctx.moveTo(cx - 20, cy - 40); ctx.lineTo(cx + 20, cy - 40); ctx.lineTo(cx + 120, cy + 100); ctx.lineTo(cx - 120, cy + 100); ctx.fill(); }
      drawLensDisc(cx, cy + 70, 50);
      if (!on) { ctx.fillStyle = 'rgba(6,7,10,0.5)'; ctx.fillRect(x, y, w, h); }
      drawBudaLamp(cx, cy - 70, 0.6, on);
      emoji(cx + 16, cy - 70);
    } else if (i === 1) {
      drawLensDisc(cx, cy + 70, 60);
      const ph = (t * 0.7) % 1;
      LK_ILLU_DUST.forEach(([dx, dy], k) => { if (k / LK_ILLU_DUST.length > ph) { ctx.fillStyle = '#5c564f'; ctx.beginPath(); ctx.arc(cx + dx * 60, cy + 70 + dy * 48, 2.6, 0, Math.PI * 2); ctx.fill(); } });
      const bx = cx - 50 + Math.sin(ph * Math.PI * 6) * 50, by = cy + 60 + Math.cos(ph * Math.PI * 4) * 12;
      drawBrush(bx, by, 0.5, 2.3);
      emoji(bx - 30, by + 50);
    } else if (i === 2) {
      drawLensDisc(cx + 40, cy + 70, 60);
      const ph = Math.min(1, ((t * 0.6) % 1) * 1.4), e = easeOut(ph), mx = cx - 100 + 140 * e, my = cy - 10 + 70 * e;
      drawLoupe(mx, my, 0.55);
      emoji(mx + 4, my + 60);
    } else {
      ctx.fillStyle = '#0b0d10'; ctx.fillRect(x, y, w, h);
      const R = 110, g = ctx.createRadialGradient(cx - 40, cy - 40, 10, cx, cy, R);
      g.addColorStop(0, '#2f3d48'); g.addColorStop(1, '#3b5566');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6d757e'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 6; ctx.strokeStyle = 'rgba(235,245,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 50, cy - 20); ctx.quadraticCurveTo(cx - 10, cy - 30, cx + 30, cy + 10); ctx.stroke(); ctx.restore();
      const ph = (t * 0.7) % 1;
      if (ph > 0.4) { ctx.strokeStyle = '#e1302b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx - 10, cy - 10, 52, 0, Math.PI * 2); ctx.stroke(); outlined('RYSA', cx - 10, cy - 80, 24, '#ff5a4f'); }
      emoji(cx + 6, cy + 30 + (ph < 0.4 ? (0.4 - ph) * 120 : 0));
    }
  }
  function drawLkResults() {
    const p = lk, r = p.res, a = Math.min(1, (p.pt - 1.5) / 0.3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(27,23,20,0.94)'; ctx.fillRect(0, 0, W, H);
    outlined(r.title, W / 2, 130, 70, r.miss ? '#ff5a4f' : '#4cc35a');
    r.rows.forEach(([txt, pts, max], i) => {
      const yy = 260 + i * 70; if (p.pt < 1.8 + i * 0.18) return;
      outlined(txt, 330, yy, 34, '#ffffff', 'left');
      outlined((pts < 0 ? '−' + -pts : '+' + pts) + (max ? ' / ' + max : ''), W - 330, yy, 34, pts < 0 ? '#ff5a4f' : pts === max ? '#4cc35a' : pts ? '#f2c230' : '#9aa0a6', 'right');
    });
    if (p.pt > 2.4) {
      outlined('RAZEM +' + r.pts, W / 2, 650, 60, '#f2c230');
      outlined(r.miss ? 'Soczewka z wadą pojechała dalej. Kierownik się dowie…' : 'Soczewka sprawdzona, jedzie do klienta.', W / 2, 720, 28, r.miss ? '#ff8a80' : '#d8d4cc');
      if (Math.floor(p.pt * 2) % 2) outlined('dotknij, żeby wrócić do roboty', W / 2, 800, 26, '#9aa0a6');
    }
    ctx.restore();
  }
  // ------------------------------------------------------------ zepsuty automat z kawą (od 30 maszyn, co 18-26 maszyn)
  // operator staje przy automacie; kawa nie leci, dopóki nie postukasz (5 stuknięć). Kto stuka dalej jak szalony (14+), dostaje 3 kawy naraz.
  const VEND_K = 1.14;                      // automat wysokości maszyn polerskich (~470 px; kształt w jednostkach 210x410)
  const VEND_W = 210, VEND_H = 410, VEND_WAIT = 4, VEND_POUR = 1.2, VEND_GO = 5, VEND_MAX = 14;
  function vendNew(x) { return { x, w: VEND_W * VEND_K, h: VEND_H * VEND_K, ph: 'idle', t: 0, taps: 0, shk: 0, res: -1, seen: false, done: false, cups: [] }; }
  function vendStart() {
    const v = vend; v.ph = 'wait'; v.t = 0; v.taps = 0;
    startPause('automat');
    sfx.coin(); setTimeout(() => { noise(0.25, 0.25, 300); tone('square', 140, 90, 0.25, 0.05); }, 350);   // moneta... i zgrzyt
    if (!LS.get('vendHint', 0)) { LS.set('vendHint', 1); speak('Znowu zjadł monetę. Trzeba go trochę postukać.', OPV()); }
  }
  function vendTap() {
    const v = vend; if (!v || (v.ph !== 'wait' && v.ph !== 'pour')) return;
    v.taps++; v.shk = 0.18;
    noise(0.08, 0.3, 900 + Math.random() * 600); tone('square', 110 + v.taps * 6, 70, 0.07, 0.05);
    burst(v.x + v.w * rnd(0.2, 0.8), MACH_BASE_Y - v.h * rnd(0.3, 0.8), 4, ['#ffffff', '#f2c230'], 160, 60);
    if (v.ph === 'wait' && v.taps >= VEND_GO) { v.ph = 'pour'; v.t = 0; noise(VEND_POUR, 0.08, 500); }
    if (v.taps === VEND_MAX) { tone('sawtooth', 200, 900, 0.4, 0.05); }
  }
  function updateVend(dt) {
    const v = vend; v.t += dt; v.shk = Math.max(0, v.shk - dt);
    for (const c of v.cups) { c.t += dt; if (c.y < c.y1) { c.vy += 2200 * dt; c.y = Math.min(c.y1, c.y + c.vy * dt); c.x += c.vx * dt; if (c.y >= c.y1) tone('triangle', 700, 400, 0.08, 0.04); } }
    if (v.ph === 'wait' && v.t >= VEND_WAIT) {
      v.ph = 'end'; v.t = 0; v.res = 0; sfx.miss();
      say('ZJADŁ MONETĘ!', v.x + v.w / 2, MACH_BASE_Y - v.h - 60, '#e1302b', true);
    } else if (v.ph === 'pour' && v.t >= VEND_POUR) {
      v.ph = 'end'; v.t = 0; v.res = v.taps >= VEND_MAX ? 3 : 1;
      if (v.res === 3) {
        shake(0.4, 10); noise(0.4, 0.3, 2000);
        for (let i = 0; i < 2; i++) v.cups.push({ x: v.x + v.w / 2, y: MACH_BASE_Y - 110, vx: (i ? 1 : -1) * rnd(160, 240), vy: -700, y1: MACH_BASE_Y - 4, t: 0 });
        say('3 KAWY NARAZ!', v.x + v.w / 2, MACH_BASE_Y - v.h - 60, '#f2c230', true);
      } else say('KAWUSIA!', v.x + v.w / 2, MACH_BASE_Y - v.h - 60, '#f2c230', true);
      sfx.coffee();
    }
    if (v.ph === 'end' && v.t >= (v.res ? 1.2 : 0.9)) pauseT = Math.min(pauseT, 0.001);
  }
  function vendEnd() {
    const v = vend, n = v.res;
    v.ph = 'done'; v.done = true;
    if (!n) { say('BEZ KAWY...', P.x + 60, P.y - 330, '#9aa0a6'); return; }
    score += n; counterFlash = 0.3;
    for (let i = 0; i < n && chain < COFFEE_CHAIN; i++) { coffees++; chain++; coffeeMul *= COFFEE_MUL; }
    boost = Math.round((coffeeMul - 1) * 100);
    djT = DJ_TIME * (ups.termos ? 1.75 : 1) * (n === 3 ? 1.5 : 1);
    sfx.turbo();
    say('+' + n + (n === 3 ? ' TRZY KAWY! RĘCE SIĘ TRZĘSĄ' : ' TURBO! +6%'), P.x + 60, P.y - 330, n === 3 ? '#f2c230' : '#4cc35a');
    say('PODWÓJNY SKOK!', P.x + 60, P.y - 390, '#7fd3ff');
    if (chain >= COFFEE_CHAIN) unlock('kofeinista');
    burst(P.x - 40, P.y - 20, 14, ['#d8cfc2', '#ffffff'], 260, 80);
  }
  function drawCup(x, y, k, fill) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-22, -54); ctx.lineTo(22, -54); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (fill > 0) { ctx.fillStyle = '#6b3f22'; const h = 48 * fill; ctx.beginPath(); ctx.moveTo(-16 - 6 * h / 54, -h); ctx.lineTo(16 + 6 * h / 54, -h); ctx.lineTo(16, -2); ctx.lineTo(-16, -2); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-19, -38, 38, 9);
    ctx.restore();
  }
  function drawVend(v, t) {
    const sx = v.shk > 0 ? Math.sin(v.shk * 120) * 7 : 0, x = v.x + sx, y = MACH_BASE_Y - VEND_H;
    let w = VEND_W, h = VEND_H;
    const active = pauseT > 0 && pauseKind === 'automat' && (v.ph === 'wait' || v.ph === 'pour' || v.ph === 'end');
    ctx.save();
    ctx.fillStyle = 'rgba(27,23,20,0.25)'; ctx.beginPath(); ctx.ellipse(v.x + v.w / 2, MACH_BASE_Y + 4, v.w * 0.6, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(v.x, MACH_BASE_Y); ctx.scale(VEND_K, VEND_K); ctx.translate(-v.x, -MACH_BASE_Y);   // większy automat, stoi na podłodze
    ctx.translate(x + w / 2, MACH_BASE_Y); ctx.rotate(sx * 0.003); ctx.translate(-(x + w / 2), -MACH_BASE_Y);
    // obudowa
    ctx.fillStyle = '#9b2420'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 14) : ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a1a17'; ctx.fillRect(x + w - 26, y + 8, 18, h - 16);
    // podświetlany napis (migocze, bo zepsuty)
    const flick = Math.sin(t * 23) + Math.sin(t * 7.3) > -0.6;
    ctx.fillStyle = '#1b1714'; ctx.fillRect(x + 14, y + 14, w - 28, 56);
    outlined('KAWA', x + w / 2, y + 43, 38, flick ? '#ffd84d' : '#6b5a2a');
    // szyba z kubkami
    ctx.fillStyle = '#bcd3df'; ctx.fillRect(x + 16, y + 86, 112, 170); ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.strokeRect(x + 16, y + 86, 112, 170);
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#5b6470'; ctx.fillRect(x + 18, y + 140 + r * 54, 108, 5);
      for (let c = 0; c < 3; c++) { ctx.fillStyle = r === 1 && c === 2 ? '#3a2416' : '#f4efe4'; ctx.fillRect(x + 28 + c * 34, y + 108 + r * 54, 20, 30); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + 24, y + 250); ctx.lineTo(x + 70, y + 92); ctx.lineTo(x + 90, y + 92); ctx.lineTo(x + 44, y + 250); ctx.fill();
    // kartka "NIE KOPAĆ"
    ctx.save(); ctx.translate(x + 74, y + 214); ctx.rotate(-0.12);
    ctx.fillStyle = '#fffbea'; ctx.fillRect(-46, -20, 92, 40); ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2; ctx.strokeRect(-46, -20, 92, 40);
    ctx.fillStyle = '#e1302b'; ctx.font = '900 14px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NIE KOPAĆ!', 0, -6); ctx.fillStyle = '#1b1714'; ctx.font = 'bold 10px Arial, sans-serif'; ctx.fillText('kierownik', 0, 10);
    ctx.fillStyle = 'rgba(242,194,48,0.7)'; ctx.fillRect(-14, -26, 28, 10); ctx.restore();
    // panel: wyświetlacz, przyciski, wrzutnia
    const err = !active || v.ph === 'wait' ? (Math.floor(t * 3) % 2 ? 'AWARIA' : 'E-07') : v.ph === 'pour' ? 'NALEWAM' : v.res ? 'SMACZNEJ' : 'BRAK';
    ctx.fillStyle = '#0c1a26'; ctx.fillRect(x + 136, y + 90, 48, 34);
    ctx.fillStyle = v.ph === 'pour' || (v.ph === 'end' && v.res) ? '#3dff6a' : '#ff5a4f'; ctx.font = 'bold 9px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(err, x + 160, y + 107);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#d8d4cc'; ctx.fillRect(x + 142, y + 138 + i * 26, 36, 18); ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2; ctx.strokeRect(x + 142, y + 138 + i * 26, 36, 18); }
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(x + 150, y + 252, 20, 6);
    // wgniecenia od kopania
    ctx.strokeStyle = 'rgba(27,23,20,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 60, y + h - 40, 14, 3.6, 5.6); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 150, y + h - 30, 10, 3.6, 5.8); ctx.stroke();
    // wnęka na kubek
    const nx = x + 52, ny = y + 280, nw = 106, nh = 84;
    ctx.fillStyle = '#1b1714'; ctx.fillRect(nx, ny, nw, nh);
    ctx.fillStyle = '#5b6470'; ctx.fillRect(nx + nw / 2 - 9, ny, 18, 12);
    if (active || v.done) {
      const fill = v.ph === 'pour' ? Math.min(1, v.t / VEND_POUR) : (v.ph === 'end' && v.res) || (v.done && v.res) ? 1 : 0;
      if (v.ph === 'pour') { ctx.fillStyle = '#6b3f22'; ctx.fillRect(nx + nw / 2 - 3, ny + 12, 6, nh - 12 - 48 * fill); }
      if (v.ph !== 'done' && (v.ph !== 'wait' || v.taps > 0)) drawCup(nx + nw / 2, ny + nh - 2, 1, fill);
      if (fill >= 1 && v.ph === 'end') for (let i = 0; i < 3; i++) {   // para
        const ph = (t * 0.8 + i / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - ph)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(nx + nw / 2 - 10 + i * 10, ny + nh - 56 - ph * 40); ctx.quadraticCurveTo(nx + nw / 2 + i * 10, ny + nh - 66 - ph * 40, nx + nw / 2 - 6 + i * 10, ny + nh - 76 - ph * 40); ctx.stroke();
      }
    }
    ctx.restore();
    w = v.w; h = v.h;
    for (const c of v.cups) if (v.ph === 'end') drawCup(c.x, c.y, 0.9, 1);
    if (!active || v.ph === 'end') return;
    // miernik stuknięć z progami
    const mx = v.x + w + 40, my = MACH_BASE_Y - 40, mh = 300, k = Math.min(1, v.taps / (VEND_MAX + 2));
    ctx.fillStyle = 'rgba(27,23,20,0.75)'; ctx.fillRect(mx - 6, my - mh - 6, 46, mh + 12);
    const z = n => my - mh * n / (VEND_MAX + 2);
    ctx.fillStyle = '#5a3a30'; ctx.fillRect(mx, z(VEND_GO), 34, my - z(VEND_GO));
    ctx.fillStyle = '#2f6b3a'; ctx.fillRect(mx, z(VEND_MAX), 34, z(VEND_GO) - z(VEND_MAX));
    ctx.fillStyle = '#8a6a12'; ctx.fillRect(mx, my - mh, 34, z(VEND_MAX) - (my - mh));
    ctx.fillStyle = v.taps >= VEND_MAX ? '#f2c230' : v.taps >= VEND_GO ? '#4cc35a' : '#e1302b'; ctx.fillRect(mx + 6, my - mh * k, 22, mh * k);
    outlined('1 KAWA', mx + 46, (z(VEND_GO) + z(VEND_MAX)) / 2, 22, '#4cc35a', 'left');
    outlined('3 KAWY', mx + 46, (z(VEND_MAX) + my - mh) / 2, 22, '#f2c230', 'left');
    outlined(String(v.taps), mx + 17, my + 26, 26, '#ffffff');
    if (v.ph === 'wait') {
      const left = Math.max(0, VEND_WAIT - v.t), pu = 1 + Math.sin(t * 14) * 0.08;
      outlined('STUKAJ W AUTOMAT!', W / 2, 250, 56 * pu, '#f2c230');
      ctx.fillStyle = '#3a3530'; ctx.fillRect(W / 2 - 160, 290, 320, 16); ctx.fillStyle = left < 1.5 ? '#ff3b30' : '#f2c230'; ctx.fillRect(W / 2 - 160, 290, 320 * left / VEND_WAIT, 16);
    } else outlined(v.taps >= VEND_MAX ? 'TRZY KAWY!' : 'LECI! STUKAJ DALEJ = 3 KAWY', W / 2, 250, 46, v.taps >= VEND_MAX ? '#f2c230' : '#4cc35a');
  }
  const quizBtns = () => [0, 1, 2].map(i => ({ x: 330, y: 420 + i * 112, w: 940, h: 92 }));
  function startQuiz() {
    if (!quizBag.length) quizBag = QUIZ.map((q, i) => i).sort(() => Math.random() - 0.5);
    const q = QUIZ[quizBag.pop()], order = [1, 2, 3].sort(() => Math.random() - 0.5);
    quiz = { q: q[0], ans: order.map(i => q[i]), good: order.indexOf(1), pick: -1, t: 0, pt: 0 };
    sfx.chime(); speak('Za karę szkolenie BHP. ' + q[0], 'gz');
  }
  function quizAnswer(i) {
    if (!quiz || quiz.pick >= 0 || quiz.t < 0.4) return;
    quiz.pick = i; quiz.pt = quiz.t;
    if (i === quiz.good) { score += QUIZ_PTS; sfx.medal(); speak('Dobrze. Tym razem daruję karę.', 'gz'); }
    else { sfx.miss(); speak('Źle! Powtórka szkolenia w sobotę.', 'gz'); }
  }
  function updateQuiz(dt) {
    quiz.t += dt;
    if (quiz.pick < 0 && quiz.t >= QUIZ_TIME) { quiz.pick = 3; quiz.pt = quiz.t; sfx.miss(); }
    if (quiz.pick >= 0 && quiz.t - quiz.pt > 2.2) {
      if (quiz.pick === quiz.good) say('KARA DAROWANA! +' + QUIZ_PTS, P.x + 60, P.y - 330, '#4cc35a');
      quiz = null; if (state === 'play') countT = COUNT;
    }
  }
  function drawQuiz() {
    const q = quiz, a = Math.min(1, q.t / 0.25);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(27,23,20,0.88)'; ctx.fillRect(0, 0, W, H);
    icon('postac/grazyna', 200, 470, 300);
    outlined('PRZYŁAPANY! SZKOLENIE BHP', W / 2, 110, 64, '#f2c230');
    outlined('Grażyna pyta - dobra odpowiedź odrabia karę (+' + QUIZ_PTS + ')', W / 2, 168, 28, '#d8d4cc');
    ctx.font = 'bold 40px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
    wrap(q.q, 1100).slice(0, 2).forEach((l, i, arr) => ctx.fillText(l, W / 2 + 60, 300 - (arr.length - 1) * 24 + i * 48));
    quizBtns().forEach((b, i) => {
      const done = q.pick >= 0, ok = i === q.good, mine = i === q.pick;
      const fill = !done ? '#2a64b8' : ok ? '#4cc35a' : mine ? '#e1302b' : '#4a5566';
      btn(b, ['A', 'B', 'C'][i] + ')  ' + q.ans[i], fill, null, 36);
    });
    if (q.pick < 0) outlined(Math.ceil(QUIZ_TIME - q.t) + ' s', W - 120, 110, 40, '#ffffff');
    else outlined(q.pick === q.good ? 'DOBRZE! +' + QUIZ_PTS : q.pick === 3 ? 'CZAS MINĄŁ!' : 'ŹLE!', W / 2, 790, 54, q.pick === q.good ? '#4cc35a' : '#ff6b5e');
    ctx.restore();
  }
  function onOver() {
    rank = rankOf(score);
    makeProtocol();
    if (fired) protocol = [
      'Pracodawca rozwiązuje umowę o pracę z ' + (female ? 'Pracownicą' : 'Pracownikiem') + ' ' + (LS.get('imie', '') || 'N.N.') + '.',
      'Przyczyna: optymalizacja zatrudnienia i cięcie kosztów.',
      'Na stanowisko operatora CNC zatrudniono roboty humanoidalne z AI.',
      (female ? 'Pracownica przeszła' : 'Pracownik przeszedł') + ' pełną ścieżkę kariery: od klapek do garnituru i z powrotem.',
      'Wynik końcowy: ' + score + ' pkt. Status: ' + (female ? 'ZWOLNIONA' : 'ZWOLNIONY') + '.',
      'Dziękujemy za współpracę. Prezes.'];
    mikoJudge();
    makeShare();
    if (score > 0) saveScore();
  }

  // pola HTML (imię na tablicę, obrazek do udostępnienia)
  let nameOpen = false, nameBox = null, shareBox = null;
  const uiCss = 'position:fixed;left:50%;transform:translateX(-50%);z-index:5;font-family:Arial,sans-serif;' +
    '-webkit-user-select:text;user-select:text;touch-action:auto;';
  // okienko Messengera / Facebooka: krótka informacja (znika po dotknięciu)
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|MESSENGER|\bFBSN|Instagram/.test(navigator.userAgent || '') || /[?&]messenger\b/.test(location.search)) {
    const fb = document.createElement('div');
    fb.style.cssText = uiCss + 'top:8px;width:min(92vw,640px);box-sizing:border-box;background:rgba(27,23,20,.94);border:3px solid #f2c230;' +
      'border-radius:12px;padding:10px 40px 10px 14px;color:#fff;font-size:15px;line-height:1.35;text-align:center;z-index:9;';
    fb.innerHTML = '📱 <b style="color:#f2c230">Grasz w okienku Messengera.</b> Pełny ekran i zapis wyników mogą nie działać. ' +
      '<b>Otwórz grę w przeglądarce.</b><span style="position:absolute;right:12px;top:6px;font-size:22px;font-weight:bold;cursor:pointer">✕</span>';
    fb.addEventListener('pointerdown', e => { e.stopPropagation(); fb.remove(); });
    document.body.appendChild(fb);
  }
  function showName() {
    if (!nameBox) {
      nameBox = document.createElement('div'); nameBox.className = 'dom-ui';
      nameBox.style.cssText = uiCss + 'background:rgba(27,23,20,.92);border:3px solid #f2c230;border-radius:12px;padding:.45em .7em;' +
        'display:flex;gap:.5em;align-items:center;flex-wrap:nowrap;justify-content:center;color:#fff;max-width:96vw;box-sizing:border-box;white-space:nowrap;';
      nameBox.innerHTML = '<b style="color:#f2c230">JAK MASZ NA IMIĘ?</b>' +
        '<input maxlength="14" style="font-size:1.1em;padding:.3em .45em;width:9em;min-width:5em;flex:0 1 auto;border-radius:6px;border:2px solid #1b1714">' +
        '<button style="font-size:1em;font-weight:bold;padding:.4em .8em;border-radius:6px;border:2px solid #1b1714;background:#4cc35a;color:#fff;flex:0 0 auto">OK</button>';
      const inp = nameBox.querySelector('input');
      nameBox.querySelector('button').addEventListener('click', saveName);
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') saveName(); });
      document.body.appendChild(nameBox);
    }
    // rozmiar i miejsce liczone ze skali planszy: zawsze w jednym rzędzie, na środku i w całości na ekranie
    const dpr = cv.width / innerWidth, k = Q / dpr;
    nameBox.style.fontSize = Math.max(13, Math.min(24, 30 * k)) + 'px';
    nameBox.style.top = Math.round((OY + 400 * Q) / dpr) + 'px';
    nameBox.querySelector('input').value = LS.get('imie', '');
    nameBox.style.display = 'flex'; nameOpen = true;
    const r = nameBox.getBoundingClientRect();
    if (r.bottom > innerHeight - 4) nameBox.style.top = Math.max(0, Math.round(innerHeight - r.height - 4)) + 'px';
  }
  function hideName() { if (nameBox) nameBox.style.display = 'none'; nameOpen = false; }
  // imię podaje się raz (w menu, można zmienić) - potem każdy wynik zapisuje się na tablicy sam
  function saveName() {
    const inp = nameBox.querySelector('input'), n = (inp.value || '').trim().replace(/\s+/g, ' ').toUpperCase().slice(0, 14);
    if (!n) { inp.focus(); sfx.miss(); return; }
    LS.set('imie', n); hideName(); sfx.jump(); liveTrack();
  }
  function saveScore() {
    const n = String(LS.get('imie', '') || 'ANONIM').toUpperCase().slice(0, 14);
    const e = { n, s: score, r: rank, d: today(), k: female ? 'k' : 'm' };
    board.push(e); board.sort((a, b) => b.s - a.s); board = board.slice(0, 10);
    boardPos = board.indexOf(e); LS.set('tablica', board);
    if (boardPos === 0 && !NET.ok) { if (!fired) rank = LEGEND; makeShare(); }
    netSend(n);
  }

  // obrazek z wynikiem (portret, medal, stanowisko) - gotowy, zanim gracz kliknie "pochwal się"
  function makeShare() {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
    const g = c.getContext('2d'), wall = IMG['tlo/hala_sciana'], pk = PORTRAIT(), pa = IMG[pk];
    g.fillStyle = '#3b3a36'; g.fillRect(0, 0, 1200, 630);
    g.drawImage(wall.img, 0, 0, 1200, 1200 * wall.h / wall.w);
    g.fillStyle = 'rgba(27,23,20,0.55)'; g.fillRect(0, 0, 1200, 630);
    const k = 1.45;
    g.save(); g.translate(60, 30); g.rotate(-0.03); g.drawImage(pa.img, 0, 0, pa.w * k, pa.h * k); g.restore();
    if (hasMedal) {
      g.lineWidth = 10; g.strokeStyle = '#1b1714'; g.beginPath(); g.moveTo(330, 470); g.lineTo(370, 540); g.lineTo(410, 470); g.stroke();
      g.lineWidth = 6; g.strokeStyle = '#e1302b'; g.stroke();
      medalDisc(370, 560, 38, g);
    }
    const o = (str, x, y, size, fill) => outlined(str, x, y, size, fill, 'left', g);
    o('AUTOMATY GANG', 560, 80, 70, '#f2c230');
    { const nm = String(LS.get('imie', '') || '').trim();      // nazwa gracza na obrazku z wynikiem
      if (nm) o((female ? 'Operatorka: ' : 'Operator: ') + nm.toUpperCase(), 560, 130, 34, '#7fd3ff'); }
    o((female ? 'Uruchomiłam ' : 'Uruchomiłem ') + started + ' ' + maszyn(started), 560, 175, 44, '#ffffff');
    o('WYNIK: ' + score, 560, 250, 64, '#4cc35a');
    o('STANOWISKO:', 560, 330, 34, '#ffffff');
    o(rank, 560, 385, 50, '#ff8a1e');
    const got = ACH.filter(a => achieved[a[0]]).length;
    o('Osiągnięcia: ' + got + '/' + ACH.length + (hasMedal ? '   Medal: TAK' : ''), 560, 450, 30, '#ffffff');
    if (daily) o('Wyzwanie dnia ' + today() + (goalDone ? ': ZALICZONE' : ''), 560, 492, 26, '#7fd3ff');
    if (lastHit && CAUSES[lastHit]) {
      g.font = 'italic bold 24px "Courier New", monospace'; g.fillStyle = '#ffe9a8'; g.textAlign = 'left';
      const words = ('Protokół: ' + CAUSES[lastHit][female ? 1 : 0] + '.').split(' '); let line = '', yy = 530;
      for (const w of words) { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > 600 && line) { g.fillText(line, 560, yy); yy += 28; line = w; } else line = tt; }
      g.fillText(line, 560, yy);
      o('Pobijesz mnie?', 920, 605, 30, '#f2c230');
    } else o('Pobijesz mnie?', 560, 570, 40, '#f2c230');
    c.toBlob(b => { if (b) shareFile = new File([b], 'operator-cnc.png', { type: 'image/png' }); }, 'image/png');
  }
  const maszyn = n => n === 1 ? 'maszynę' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'maszyny' : 'maszyn';
  function shareText() { return (female ? 'Uruchomiłam ' : 'Uruchomiłem ') + started + ' ' + maszyn(started) + ' w grze Automaty Gang (wynik ' + score + ', ' + rank + '). Pobijesz?'; }
  function share() {
    const f = shareFile;
    if (!f) return;
    const data = { files: [f], title: 'Automaty Gang', text: shareText() };
    if (navigator.canShare && navigator.share && navigator.canShare(data)) {
      navigator.share(data).catch(err => { if (err && err.name !== 'AbortError') showShare(f); });
    } else showShare(f);
  }
  // zapas: obrazek na ekranie + przycisk pobierania (przytrzymaj, żeby zapisać na telefonie)
  function showShare(f) {
    if (!shareBox) {
      shareBox = document.createElement('div'); shareBox.className = 'dom-ui';
      shareBox.style.cssText = uiCss + 'top:4vh;background:rgba(27,23,20,.95);border:3px solid #f2c230;border-radius:12px;padding:10px;' +
        'text-align:center;color:#fff;width:min(92vw,820px);';
      document.body.appendChild(shareBox);
    }
    const url = URL.createObjectURL(f);
    shareBox.innerHTML = '<img src="' + url + '" style="width:100%;border-radius:6px;display:block;max-height:62vh;object-fit:contain">' +
      '<div style="margin:8px 0">Przytrzymaj obrazek (telefon) albo pobierz go i wyślij znajomym.</div>' +
      '<a download="operator-cnc.png" href="' + url + '" style="display:inline-block;margin:0 6px;padding:8px 14px;background:#4cc35a;color:#fff;font-weight:bold;border-radius:6px;text-decoration:none">POBIERZ</a>' +
      '<button style="margin:0 6px;padding:8px 14px;font-weight:bold;border-radius:6px;border:0;background:#e1302b;color:#fff">ZAMKNIJ</button>';
    shareBox.querySelector('button').addEventListener('click', hideShare);
    shareBox.style.display = 'block';
  }
  function hideShare() { if (shareBox) shareBox.style.display = 'none'; }

  // ------------------------------------------------------------ pauza
  function setPause(v) {
    if (v && state !== 'play' && state !== 'dying') return;
    if (v === paused) return;
    paused = v;
    if (v) { hush(); try { if (AC) AC.suspend(); } catch (e) { /* */ } }
    else { last = performance.now(); audio(); }
  }

  // usta operatora w pozach "pali" i "pije" (współrzędne obrazka 420x610, stopy w 205,574)
  const rigFresh = k => R.at && performance.now() - R.at < 250 && R.kind === k;
  const mouth = kind => rigFresh(kind) && R.mouthW ? R.mouthW : kind === 'pali' ? { x: P.x + (248 - 205) * S, y: P.y - (574 - 237) * S }
    : { x: P.x + (244 - 205) * S, y: P.y - (574 - 226) * S };
  const cigTip = () => rigFresh('pali') && R.tipW ? R.tipW : (m => ({ x: m.x + 30, y: m.y - 6 }))(mouth('pali'));

  // śpiący leży na materacu (obrazek 660x250: głowa po lewej, plecy ok. y=232)
  function sleepPos() {
    const m = specials.find(sp => sp.kind === 'spi') || { x: P.x - 120, w: 726 * S * MAT_K * MAT_SHORT }, mk = S * MAT_K;
    // operator leży na środku (większego) materaca, na jego powierzchni
    return { x: m.x - 28 + (m.w - 726 * S) / 2, y: FEET_Y + 6 - 150 * mk + 40 * mk - 226 * S + 50, mx: m.x };
  }
  function startPause(kind) {
    if (kind === 'pali' && Math.random() < 0.7) grazynaOut(true);
    pauseT = DUR[kind]; pauseKind = kind; pauseFx = 0; P.buf = 0; P.slide = 0; P.slideQ = false;
    if (kind === 'pali' || kind === 'kawa' || kind === 'myje' || kind === 'spi') radioChatter(kind);
    if (kind === 'myje') { stopWater = waterSound(); say('MYCIE MASZYNY!', P.x + 120, P.y - 340, '#5aa9d6'); }
    if (kind === 'foto') foto = { wx: 0 };
    if (kind === 'spi') { snoreT = 0.4; }
    if (kind === 'rsp' && rspCur) { rspCur.tap = -1; }
    if (kind === 'spodnie') { sfx.chime(); say('PRZEBIERALNIA!', P.x + 40, P.y - 400, '#f2c230', true); }
  }
  function updateCross(dt, dx) {
    const c = cross;
    c.x -= dx;
    if (c.t < 0 && c.x - P.x < CROSS_START) {
      c.t = 0;
      const sy = MACH_BASE_Y - 330;
      if (c.kind === 'mop') { sfx.splash(); say('UWAGA, ŚLISKO!', c.x, sy, '#7fd3ff', true); }
      else if (c.kind === 'wycieczka') { sfx.chime(); say('A TU PAŃSTWO WIDZĄ NASZĄ HALĘ...', c.x, sy, '#f2c230', true); speak('A tu państwo widzą naszą halę.', 'boss', true); }
      else { sfx.rattle(); say('OSTROŻNIE, SZKŁO!', c.x, sy, '#cfe3ee', true); }
      if (!LS.get('crossHint', 0)) { LS.set('crossHint', 1); say('PRZYTRZYMAJ PALEC = STÓJ', W / 2, 340, '#f2c230'); }
    }
    if (c.t < 0) return;
    if (c.hitT >= 0) {
      c.hitT += dt;
      for (const f of c.fly) { f.vy += (f.kind === 'kartka' ? 500 : 1700) * dt; if (f.kind === 'kartka') f.vx *= 0.97; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt;
        if (f.y > H - 30 && f.kind !== 'kropla' && f.kind !== 'okruch') { f.y = H - 30; f.vy *= -0.3; f.vx *= 0.6; f.vr *= 0.5; } }
      c.fly = c.fly.filter(f => !((f.kind === 'kropla' || f.kind === 'okruch') && f.y > H));
      if (c.hitT < 0.7) return;                     // zderzenie: przez chwilę wszyscy stoją jak wryci
    }
    c.t += dt;
    if (holdStop && !c.done && c.x > P.x) c.stopped = true;
    if (!c.hit && !c.done && pauseT <= 0 && crossBlocked(c) && Math.abs(c.x - (P.x + 20)) < 100) crossHit(c);
    if (!c.done && c.t > crossEndT(c)) {
      c.done = true;
      if (!c.hit && c.stopped) {
        score += 2; counterFlash = 0.3; sfx.coin();
        const txt = c.kind === 'mop' ? 'DZIĘKUJĘ, KOCHANIEŃKI! +2' : c.kind === 'wycieczka' ? 'KULTURALNY PERSONEL! +2' : 'DZIĘKI! +2';
        say(txt, c.x, MACH_BASE_Y - 330, '#4cc35a', true);
      }
    }
    if (c.done && c.x < -500) cross = null;
  }
  function crossHit(c) {
    c.hit = true;
    const y = MACH_BASE_Y - 330;
    // animacja zderzenia: kto oberwał (najbliżej drogi operatora), gwiazdka "ŁUP!", lecące rzeczy
    const npcs = CROSS_NPC[c.kind];
    c.hitN = npcs.reduce((bi, n, i) => Math.abs(npcY(c, n) - FEET_Y) < Math.abs(npcY(c, npcs[bi]) - FEET_Y) ? i : bi, 0);
    c.hitT = 0; c.fly = [];
    const hy = npcY(c, npcs[c.hitN]);
    if (c.kind === 'mop') {
      c.fly.push({ kind: 'wiadro', x: 30, y: hy - 60, vx: 380, vy: -720, r: 0, vr: 9 });
      for (let i = 0; i < 26; i++) c.fly.push({ kind: 'kropla', x: 30 + rnd(-20, 20), y: hy - 70, vx: rnd(-260, 520), vy: rnd(-760, -200), r: 0, vr: 0 });
    } else if (c.kind === 'wycieczka') {
      for (let i = 0; i < 9; i++) c.fly.push({ kind: 'kartka', x: rnd(-30, 30), y: hy - 220, vx: rnd(-320, 420), vy: rnd(-620, -250), r: rnd(0, 6), vr: rnd(-8, 8) });
      c.fly.push({ kind: 'kask', x: 0, y: hy - 300, vx: 260, vy: -820, r: 0, vr: 12 });
    } else {                                       // kolega ze skrzynką: skrzynka w górę, soczewki fruwają
      c.fly.push({ kind: 'skrzynka', x: 20, y: hy - 200, vx: 300, vy: -780, r: 0, vr: 7 });
      for (let i = 0; i < 10; i++) c.fly.push({ kind: 'soczewka', x: rnd(-20, 40), y: hy - 220, vx: rnd(-380, 480), vy: rnd(-900, -350), r: rnd(0, 6), vr: rnd(-14, 14) });
      for (let i = 0; i < 14; i++) c.fly.push({ kind: 'okruch', x: rnd(-10, 30), y: hy - 180, vx: rnd(-420, 420), vy: rnd(-700, -150), r: rnd(0, 6), vr: rnd(-20, 20) });
    }
    sfx.hit(); shake(0.35, 12); bumpT = 1.0;
    if (c.kind === 'wycieczka') {                  // wycieczka: bez soczewki, ale wstyd i kara
      score = Math.max(0, score - 5); counterFlash = 1.5; sfx.busted(); shake(0.5, 14); hitStop = 0.09;
      say(female ? 'GDZIE PANI LECI?!' : 'GDZIE PAN LECI?!', c.x - 60, y, '#e1302b', true); say('-5', W - 160, 150, '#e1302b');
      speak(female ? 'Gdzie pani leci? Przy gościach!' : 'Gdzie pan leci? Przy gościach!', 'boss', true);
      P.inv = 1.2;
      return;
    }
    if (c.kind === 'mop') {                        // świeżo umyte: poślizg i upadek
      slipT = 3; P.slipA = 0.7; sfx.splash();
      say('MOKRA PODŁOGA!', c.x, y, '#7fd3ff', true);
      hit({ def: { id: 'mokra_podloga' } });
    } else {                                       // kolega z soczewkami: wszystko się tłucze
      sfx.glass();
      burst(c.x, FEET_Y - 140, 26, ['#cfe3ee', '#ffffff', '#a9c6d6'], 420, 260);
      say('MOJE SOCZEWKI!', c.x, y, '#e1302b', true);
      hit({ def: { id: 'skrzynka_soczewek' } });
    }
  }
  // podłoga przy przejściu: mokry pas po mopie, linia STOP
  function drawCrossFloor(t) {
    const c = cross; if (!c || c.x < -300 || c.x > W + 300) return;
    if (c.kind === 'mop' && c.t >= 0) {
      const n = CROSS_NPC.mop[0], y = npcY(c, n), a = c.done ? Math.max(0, 0.5 - (c.t - crossEndT(c)) * 0.2) : 0.5;
      if (a > 0) {
        const gr = ctx.createLinearGradient(c.x - 110, 0, c.x + 110, 0);
        gr.addColorStop(0, 'rgba(150,200,235,0)'); gr.addColorStop(0.5, `rgba(170,215,245,${a})`); gr.addColorStop(1, 'rgba(150,200,235,0)');
        ctx.fillStyle = gr; ctx.fillRect(c.x - 110, CROSS_Y0, 220, Math.min(H, y) - CROSS_Y0);
        ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3;
        for (let k = 0; k < 4; k++) { const yy = CROSS_Y0 + 20 + k * 34; if (yy < y) { ctx.beginPath(); ctx.moveTo(c.x - 50 + k * 13, yy); ctx.lineTo(c.x - 10 + k * 13, yy + 6); ctx.stroke(); } }
      }
      // żółty stojak "UWAGA ŚLISKO" przy maszynach
      const sx = c.x + 130, sy = MACH_BASE_Y + 6;
      ctx.fillStyle = '#f2c230'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx - 30, sy); ctx.lineTo(sx - 12, sy - 90); ctx.lineTo(sx + 12, sy - 90); ctx.lineTo(sx + 30, sy); ctx.closePath(); ctx.fill(); ctx.stroke();
      outlined('!', sx, sy - 52, 34, '#1b1714');
    }
    if (!c.done) {                                 // linie na podłodze przed przejściem: przerywane, gęstsze, na końcu ciągła żółto-czarna
      const y0 = CROSS_Y0 + 6, h = H - y0, lw = 26;
      [[-1050, 34, 30], [-650, 16, 14]].forEach(([off, dash, gap]) => {
        const lx = c.x + off; if (lx < -40 || lx > W + 40) return;
        ctx.fillStyle = '#f2c230'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3;
        for (let y = y0; y < H; y += dash + gap) { ctx.fillRect(lx - lw / 2, y, lw, Math.min(dash, H - y)); ctx.strokeRect(lx - lw / 2, y, lw, Math.min(dash, H - y)); }
      });
      const lx = c.x - 230;
      if (lx > -40 && lx < W + 40) {
        ctx.save(); ctx.beginPath(); ctx.rect(lx - lw / 2 - 2, y0, lw + 4, h); ctx.clip();
        ctx.fillStyle = '#f2c230'; ctx.fillRect(lx - lw / 2 - 2, y0, lw + 4, h);
        ctx.fillStyle = '#1b1714';
        for (let y = y0 - 30; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(lx - 20, y); ctx.lineTo(lx + 20, y - 18); ctx.lineTo(lx + 20, y); ctx.lineTo(lx - 20, y + 18); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.strokeRect(lx - lw / 2 - 2, y0, lw + 4, h);
      }
    }
  }
  // postacie przechodzą od maszyn w stronę kamery; za operatorem (back) albo przed nim (front)
  function drawCrossNpcs(t, front) {
    const c = cross; if (!c || c.t < 0 || c.x < -300 || c.x > W + 300) return;
    for (const n of CROSS_NPC[c.kind]) {
      const y = npcY(c, n); if ((y > FEET_Y) !== front || y > H + 80) continue;
      const k = S * (0.86 + 0.24 * (y - CROSS_Y0) / (CROSS_Y1 - CROSS_Y0)), walk = c.t > n.d && y < CROSS_Y1;
      const key = n.k === 'postac/kolega_niesie' ? n.k + (Math.floor(c.t * 4) % 2 + 1) : n.k, a = IMG[key];
      const bob = walk ? Math.abs(Math.sin(c.t * 7 + n.d)) * -6 : 0, sway = c.kind === 'mop' && walk ? Math.sin(c.t * 5) * 6 : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(c.x + n.dx, y + 2, 60 * k / S, 9, 0, 0, Math.PI * 2); ctx.fill();
      const hitMe = c.hitT >= 0 && CROSS_NPC[c.kind][c.hitN] === n, ht = c.hitT, kk = hitMe ? Math.max(0, 1 - ht / 1.3) : 0;
      // oberwał: odskakuje do tyłu, chwieje się i przechyla
      const hx = hitMe ? 60 * easeOut(ht / 0.3) : 0, hj = hitMe && ht < 0.4 ? -Math.sin(ht / 0.4 * Math.PI) * 40 : 0;
      const rot = hitMe ? (Math.sin(ht * 22) * 0.28 + 0.18) * kk : 0;
      ctx.save(); ctx.translate(c.x + n.dx + hx, y + bob + hj); ctx.rotate(sway * Math.PI / 180 + rot);
      const fy = a.h === 610 ? 574 : 590;
      if (n.k === 'postac/kolega_niesie' && RIG_ON && kolegaOk() && RIG.walk) {
        ctx.translate(0, -bob);          // chód ma własne kołysanie
        drawRig(rigWalk(walk ? (c.t / 0.8 + n.d) % 1 : 0.15), -205 * k, -574 * k, k, RIG_KOLEGA);
      } else if (fy === 590 && npcData(n.k.slice(7))) {
        ctx.translate(0, -bob);
        drawNpc(n.k.slice(7), 0, 0, k, false, (c.t * 7 + n.d) / (2 * Math.PI), walk ? 1 : 0);
      } else ctx.drawImage(sprite(key, k), -205 * k, -fy * k, a.w * k, a.h * k);
      ctx.restore();
      if (hitMe && ht < 2.2) {                      // gwiazdki krążące nad głową
        const cx = c.x + n.dx + hx + 10, cy = y + hj - 600 * k;
        for (let i = 0; i < 4; i++) {
          const an = ht * 7 + i * Math.PI / 2;
          drawStar(cx + Math.cos(an) * 70, cy + Math.sin(an) * 18, 14, '#f2c230', 1 - Math.max(0, ht - 1.7) * 2);
        }
      }
    }
    if (front && c.hitT >= 0) drawCrossHitFx(c);
  }
  function drawStar(x, y, r, col, a) {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.fillStyle = col; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // efekty zderzenia: komiksowe "ŁUP!", wiadro i woda (sprzątaczka), kartki i kask (wycieczka)
  function drawCrossHitFx(c) {
    const ht = c.hitT, n = CROSS_NPC[c.kind][c.hitN];
    if (ht < 0.75) {
      const sc = easeOut(ht / 0.15) * (1 - Math.max(0, ht - 0.55) * 4), x = c.x - 40, y = FEET_Y - 230;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.15); ctx.scale(sc, sc);
      ctx.fillStyle = '#fff36b'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6; ctx.beginPath();
      for (let i = 0; i < 24; i++) { const an = i * Math.PI / 12, rr = i % 2 ? 70 : 120 + (i % 4) * 8; ctx.lineTo(Math.cos(an) * rr * 1.3, Math.sin(an) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      outlined(c.kind === 'mop' ? 'CHLUP!' : c.kind === 'skrzynka' ? 'BRZDĘK!' : 'ŁUP!', 0, 4, c.kind === 'skrzynka' ? 54 : 64, '#e1302b');
      ctx.restore();
    }
    if (c.kind === 'mop' && ht > 0.25) {             // kałuża rozlewa się po podłodze
      const k = Math.min(1, (ht - 0.25) / 0.6), a = ht > 3 ? Math.max(0, 1 - (ht - 3)) : 1;
      ctx.fillStyle = `rgba(170,215,245,${0.6 * a})`; ctx.strokeStyle = `rgba(255,255,255,${0.8 * a})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(c.x + 160, FEET_Y + 20, 40 + 150 * k, 10 + 20 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (const f of c.fly) {
      const x = c.x + f.x, y = f.y;
      if (x < -100 || x > W + 100 || y > H + 60) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(f.r);
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      if (f.kind === 'wiadro') {
        ctx.fillStyle = '#3f8fd0'; ctx.beginPath(); ctx.moveTo(-30, -30); ctx.lineTo(30, -30); ctx.lineTo(22, 30); ctx.lineTo(-22, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5aa9d6'; ctx.fillRect(-30, -30, 60, 8); ctx.strokeRect(-30, -30, 60, 8);
        ctx.beginPath(); ctx.arc(0, -30, 28, Math.PI, 0); ctx.stroke();
      } else if (f.kind === 'kropla') {
        ctx.fillStyle = '#bfe3f2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (f.kind === 'kartka') {
        ctx.fillStyle = '#ffffff'; ctx.lineWidth = 3; ctx.fillRect(-18, -24, 36, 48); ctx.strokeRect(-18, -24, 36, 48);
        ctx.strokeStyle = '#9aa0a6'; ctx.lineWidth = 2; for (let l = -14; l < 18; l += 8) { ctx.beginPath(); ctx.moveTo(-11, l); ctx.lineTo(11, l); ctx.stroke(); }
      } else if (f.kind === 'skrzynka') {
        ctx.fillStyle = '#3f6fb5'; ctx.fillRect(-46, -30, 92, 60); ctx.strokeRect(-46, -30, 92, 60);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-30, -12, 60, 22); ctx.strokeRect(-30, -12, 60, 22);
        ctx.fillStyle = '#1b1714'; ctx.font = 'bold 13px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SZKŁO!', 0, -1);
      } else if (f.kind === 'soczewka') {
        ctx.fillStyle = 'rgba(207,227,238,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 20, 20 * Math.abs(Math.cos(f.r)) + 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-6, -4, 4, 0, Math.PI * 2); ctx.fill();
      } else if (f.kind === 'okruch') {
        ctx.fillStyle = '#e8f4fa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(7, -2); ctx.lineTo(0, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (f.kind === 'kask') {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 34, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillRect(-46, -4, 92, 10); ctx.strokeRect(-46, -4, 92, 10);
      }
      ctx.restore();
    }
  }
  // podpowiedź na ekranie: STÓJ / CZEKAJ / WOLNE
  function drawCrossUi(t) {
    const c = cross; if (!c || c.hit || state !== 'play' || pauseT > 0) return;
    if (!crossHoldMode()) return;
    const blocked = crossBlocked(c) || c.t < CROSS_NPC[c.kind][0].d + 0.7;
    if (holdStop && !P.air) outlined(blocked ? 'CZEKASZ... TRZYMAJ PALEC' : 'WOLNE! PUŚĆ PALEC', W / 2, 250, 46, blocked ? '#f2c230' : '#4cc35a');
    else if (blocked) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 10); outlined('STÓJ! PRZYTRZYMAJ PALEC', W / 2, 250, 56, '#e1302b'); ctx.globalAlpha = 1; }
  }
  // stuknięcie przy RSP 20: włącza kolejne wrzeciono; po trzecim operator rusza dalej
  function wigTap() {
    const r = rspCur; if (r.stop >= 4) return;                // stukać można tak szybko jak przy RSP
    r.stop++; r.tapT = clock; score++; counterFlash = 0.3;
    const x = r.x + WT_SPOT[r.stop - 1] * WT_W;
    say('+1', x, MACH_BASE_Y - WT_H - 30, '#4cc35a', true);
    if (r.stop === 1 || r.stop === 3) { sfx.coin(); say(r.stop === 1 ? 'NA ZDROWIE!' : 'NO TO DRUGI!', P.x + 60, P.y - 300, '#f2c230', true); }
    else if (r.stop === 2) { sfx.munch(); say('ZAGRYZKA!', P.x + 60, P.y - 300, '#7ec46b', true); }
    else {
      noise(0.12, 0.35, 600); setTimeout(() => noise(0.14, 0.35, 500), 260);          // chrząknięcie
      say('EHEM, EHEM...', P.x + 60, P.y - 300, '#d8d4cc', true);
      setTimeout(() => { if (state === 'play') say('NO TO LECĘ DALEJ!', P.x + 60, P.y - 340, '#f2c230', true); }, 450);
      speak('Ehem, ehem. No to lecę dalej!', female ? 'chrypak' : 'chrypa', false, false);
      pauseT = Math.min(pauseT, 0.6);
    }
  }
  function rspTap() {
    const r = rspCur; if (!r) return;
    if (r.wig) { wigTap(); return; }
    if (r.stop >= 3) return;
    const el = DUR.rsp - pauseT, x = r.x + RSP_SPX[r.stop] * MK;
    if (r.stop === 0) r.t1 = el;
    r.spin[r.stop] = clock; r.stop++;
    score++; started++; counterFlash = 0.3; sfx.machine();
    say('+1', x, MACH_BASE_Y - r.h + 120 * MK, '#4cc35a', true);
    burst(x, MACH_BASE_Y - r.h * 0.55, 10, ['#ffffff', '#cfe3ee', '#4cc35a'], 260, 100);
    if (r.stop >= 3) { r.tap = el - r.t1; pauseT = Math.min(pauseT, 0.45); }   // chwila, żeby zobaczyć trzecie wrzeciono, i w drogę
  }
  // dysza lancy w pozie "myje" (obrazek 420x610, stopy w 205,574)
  const KARCHER_K = 1.35, MAT_K = 1.3, MAT_SHORT = 0.85;   // materac: o 15% krótszy niż wysoki       // Karczer i materac rysowane większe niż postacie                    // Karczer rysowany większy niż postacie
  const nozzle = () => rigFresh('myje') && R.nozW ? R.nozW : ({ x: P.x + (400 - 205) * S, y: P.y - (574 - 278) * S });

  function updatePause(dt) {
    const el = DUR[pauseKind] - pauseT;           // ile już trwa przerwa
    pauseT -= dt;
    if (pauseKind === 'final') { updateFinal(el, dt); updateFx(dt, 0); return; }
    if (pauseKind === 'spodnie' && el >= 1.2 && pauseFx === 0) { pauseFx = 1; setOutfit(outfitOf(shown())); }
    if (pauseKind === 'automat' && vend) updateVend(dt);
    if (pauseKind === 'myje') {
      // strumień wody na najbliższą maszynę przed operatorem
      const n = nozzle();
      const m = machines.find(m => m.x + m.def.body[0] * m.w > n.x + 60 && m.x < W);
      const tx = m ? m.x + (m.def.zone[0] + m.def.zone[1]) / 2 * m.w : n.x + 560;
      const ty = m ? MACH_BASE_Y - m.h * 0.6 : FEET_Y - 40;
      for (let i = 0; i < 4; i++) {
        const T = rnd(0.32, 0.42), X = tx + rnd(-50, 50), Y = ty + rnd(-40, 40);
        water.push({ x: n.x, y: n.y, vx: (X - n.x) / T, vy: (Y - n.y) / T - 0.5 * 1400 * T, t: 0, T, r: rnd(3, 6), ok: !!m });
      }
    }
    if (pauseKind === 'foto') {
      if (el >= 1.25 && pauseFx === 0) { pauseFx = 1; sfx.flashCharge(); }
      if (el >= 1.7 && pauseFx === 1) { pauseFx = 2; sfx.flash(); flashA = 1; }
      if (el >= 1.9 && pauseFx === 2) { pauseFx = 3; fanfare(false); say('ZASŁUŻONY!', W / 2, 140, '#f2c230'); }
    }
    if (pauseKind === 'medal') {
      if (el >= 0.1 && pauseFx === 0) { pauseFx = 1; fanfare(true); }
      if (el >= 2.0 && pauseFx === 1) { pauseFx = 2; hasMedal = true; sfx.medal(); say('MEDAL!', P.x + 40, P.y - 330, '#f2c230');
        burst(P.x + 10, P.y - 150, 20, ['#f2c94c', '#ffffff', '#e1302b'], 380, 160); }
      if (el >= 2.9 && pauseFx === 2) { pauseFx = 3; sfx.pat(); say('OBY TAK DALEJ!', P.x - 140, P.y - 380, '#ffffff'); speak('Oby tak dalej!', 'boss'); }
    }
    if (pauseKind === 'fajrant' && el >= 0.05 && pauseFx === 0) { pauseFx = 1; sfx.siren(); }
    if (pauseKind === 'oplatek') {
      if (el >= 0.3 && pauseFx === 0) { pauseFx = 1; speak('Wesołych świąt! Podzielmy się opłatkiem.', 'prezes', false, false, true); }
      if (el >= 2.6 && pauseFx === 1) { pauseFx = 2; score += 10; counterFlash = 1; sfx.medal(); fanfare(false);
        say('OPŁATEK OD PREZESA! +10', W / 2, 220, '#f2c230'); burst(P.x + 140, P.y - 190, 18, ['#ffffff', '#f6e7a6'], 260, 80);
        speak(female ? 'Wesołych świąt, panie prezesie!' : 'Wzajemnie, panie prezesie!', OPV(), true, false, true); }
    }
    if (pauseKind === 'spi') {
      snoreT -= dt;
      if (snoreT <= 0) { snoreT = 1.7; snore(); const sl = sleepPos(); say('Z', sl.x + 110 + rnd(-10, 10), sl.y + 10, '#ffffff'); }
    }
    if (pauseKind === 'pali') {
      // zaciąga się... potem wypuszcza dym z ust
      // pali przez pełne 2 s: od początku dymek z papierosa, w połowie wydech chmurą
      if (el >= 0.1 && el < SMOKE && Math.random() < 0.3) {
        const m = cigTip();
        smoke.push({ x: m.x, y: m.y, vx: rnd(20, 80), vy: rnd(-120, -60), r: rnd(4, 6), t: 0, life: rnd(1, 1.6) });
      }
      if (el >= 0.9 && pauseFx === 0) { pauseFx = 1; sfx.exhale(); }
      if (el >= 0.9 && el < SMOKE && Math.random() < 0.4) {
        const m = mouth('pali');
        smoke.push({ x: m.x + 6, y: m.y, vx: rnd(120, 320), vy: rnd(-130, -10), r: rnd(6, 11), t: 0, life: rnd(1.4, 2.2) });
      }
    } else if (pauseKind === 'kawa') {
      // pije... wyrzuca kubek za siebie
      if (el >= 1.05 && pauseFx === 0) {
        pauseFx = 1; sfx.throwCup();
        const m = mouth('pije');
        flying.push({ key: wig ? 'ui/barszcz' : cupKey(), x: m.x - 30, y: m.y - 40, vx: -380, vy: -900, rot: 0, vr: -9, t: 0 });
      }
    }
    if (pauseT <= 0) {
      pauseT = 0;
      if (pauseKind === 'myje') { if (stopWater) stopWater(); stopWater = null; say('LŚNI!', P.x + 300, P.y - 330, '#5aa9d6');
        slowT = SLOW_TIME; say(female ? 'ZMĘCZONA...' : 'ZMĘCZONY...', P.x + 60, P.y - 380, '#9aa0a6'); speak(female ? 'Zmęczyłam się!' : 'Zmęczyłem się!', OPV()); }   // po myciu 5 s wolniej
      if (pauseKind === 'spi') {
        say('POBUDKA!', P.x + 60, P.y - 330, '#f2c230'); dimUntil = passed + 10; G.sleeps++;
        // wyspany operator: cała soczewka (najwyżej LIVES = 3)
        halfLens = 0;
        if (lives < LIVES) { lives++; say('+1 SOCZEWKA!', 260, 150, '#cfe3ee'); }
        else say('KOMPLET SOCZEWEK!', 260, 150, '#cfe3ee');
        sfx.medal();
      }
      if (pauseKind === 'pali') {
        slowT = SLOW_TIME; chain = 0; say('WOLNIEJ...', P.x + 60, P.y - 330, '#9aa0a6');
        if (quizDue && state === 'play') { quizDue = false; startQuiz(); }
      }
      if (pauseKind === 'foto') { fotoEnd(); }
      if (pauseKind === 'fajrant') {
        startCards();
        shiftMul *= SHIFT_MUL; say('TEMPO +5%', P.x + 60, P.y - 330, '#4cc35a');
        shiftStart = { started, missed: G.missed || 0, streak: 0, score };
      }
      if (pauseKind === 'medal') { say('DO ROBOTY!', P.x + 80, P.y - 330, '#4cc35a'); }
      if (pauseKind === 'rsp' && rspCur && rspCur.wig) { rspCur.done = true; passed++; rspCur = null; }
      if (pauseKind === 'rsp' && rspCur) {
        const r = rspCur;
        padWear += 1 / padRuns;                            // jedno uruchomienie RSP 20 zużywa 1/padRuns padu
        r.done = true; passed++; rspCur = null;
        if (r.tap >= 0 && r.tap <= RSP_FAST) { score += 2; sfx.record(); say('BŁYSKAWICZNIE! +2', W / 2, 260, '#f2c230'); }
        else say('RSP 20 CHODZI!', W / 2, 260, '#4cc35a');
        if (padTop) { score++; say('IDEALNY PAD +1', W / 2, 320, '#f2c230'); }
      }
      if (pauseKind === 'automat' && vend) vendEnd();
      if (queued.length) { startPause(queued.shift()); return; }
      if (pauseKind === 'kawa') {
        coffees++; chain++; coffeeMul *= COFFEE_MUL; boost = Math.round((coffeeMul - 1) * 100);
        if (wig) { say('DOBRY, KWAŚNY!', P.x + 60, P.y - 390, '#ff8f9c', true); speak('Dobry, kwaśny!', OPV(), false, false); }
        sfx.turbo(); say(chain >= COFFEE_CHAIN ? 'TURBO! (DOŚĆ KAWY)' : 'TURBO! +6%', P.x + 60, P.y - 330, '#4cc35a');
        djT = DJ_TIME * (ups.termos ? 1.75 : 1); say('PODWÓJNY SKOK!', P.x + 60, P.y - 390, '#7fd3ff');
        if (chain >= COFFEE_CHAIN) unlock('kofeinista');
        burst(P.x - 40, P.y - 20, 14, ['#d8cfc2', '#ffffff'], 260, 80);
      }
    }
    updateFx(dt, 0);
  }

  // cząsteczki i napisy
  // iskry ze szlifierki (współrzędne względem szl.x, więc jadą razem ze światem)
  function updateSzl(dt) {
    const o = szl;
    o.t += dt; o.turn = Math.max(0, o.turn - dt);
    if (o.turn <= 0 && o.x < W + 60 && o.x + o.w > -60) {
      o.spT += dt * 70;
      const fr = Math.floor(o.t * 5) % 2;
      while (o.spT >= 1) {
        o.spT -= 1;
        const a = rnd(0.35, 2.6), v = rnd(250, 620);     // wachlarz w dół, w obie strony
        o.sp.push({ x: (432 + fr * 10) * S, y: (334 - 590) * S, vx: Math.cos(a) * v - 120, vy: Math.sin(a) * v * 0.7 - 60, t: 0, life: rnd(0.18, 0.45) });
      }
    }
    for (const p of o.sp) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    o.sp = o.sp.filter(p => p.t < p.life && p.y < 0);
  }
  function drawPalacz(o, t) {
    const fx = palaczFx(o), fy = MACH_BASE_Y + 4;
    if (fx > W + 300 || fx < -300) return;
    const asking = o.ask && o.askT < 2.6;
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.beginPath(); ctx.ellipse(fx, fy - 2, 70, 11, 0, 0, Math.PI * 2); ctx.fill();
    drawFigure(asking ? 'postac/palacz_pyta' : 'postac/palacz', fx, fy, true, asking ? 0 : Math.sin(t * 1.5) * 1.5);
    if (!asking) {                                   // dym z papierosa
      const cx = fx - 92 * S, cy = fy - 380 * S;
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.45 + i / 4) % 1;
        ctx.fillStyle = `rgba(220,222,225,${0.55 * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(cx - 10 + Math.sin(ph * 6 + i) * 12, cy - ph * 120, 6 + ph * 16, 0, Math.PI * 2); ctx.fill();
      }
    } else {                                         // dymek "JARAMY?"
      const a = Math.min(1, o.askT * 8, (2.6 - o.askT) * 4), hx = fx - 40 * S, hy = fy - 470 * S;
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = '900 34px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const txt = 'JARAMY?', tw = ctx.measureText(txt).width + 50, bx = hx - tw / 2 - 40, by = hy - 140;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, tw, 68, 20) : ctx.rect(bx, by, tw, 68); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + tw * 0.6, by + 66); ctx.lineTo(hx + 10, hy - 20); ctx.lineTo(bx + tw * 0.8, by + 66); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(bx + tw * 0.6 + 3, by + 62, tw * 0.2 - 6, 8);
      ctx.fillStyle = '#1b1714'; ctx.fillText(txt, bx + tw / 2, by + 36);
      ctx.restore();
    }
  }
  function drawSzl(o, t) {
    const fx = o.x + 205 * S, fy = MACH_BASE_Y + 4, turned = o.turn > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.beginPath(); ctx.ellipse(fx + 230 * S, fy - 2, 300 * S, 14, 0, 0, Math.PI * 2); ctx.fill();
    drawFigure('maszyny/szlifierka', fx, fy, false);
    // kręcąca się tarcza: rysy na kamieniu
    const wx = fx + (470 - 205) * S, wy = fy + (300 - 590) * S;
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(t * 24); ctx.strokeStyle = 'rgba(70,66,60,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, (20 + i * 7) * S * 1.3, i * 2.1, i * 2.1 + 1.1); ctx.stroke(); }
    ctx.restore();
    if (turned) drawFigure('postac/szlifierz_krzyczy', fx, fy, true, Math.sin(t * 30) * 1.5);
    else drawFigure(Math.floor(o.t * 5) % 2 ? 'postac/szlifierz2' : 'postac/szlifierz1', fx, fy, false);
    // iskry: krótkie żółto-pomarańczowe kreski
    ctx.save(); ctx.lineCap = 'round';
    for (const p of o.sp) {
      const k = 1 - p.t / p.life, x = fx + p.x - 205 * S, y = fy + p.y;
      ctx.strokeStyle = k > 0.5 ? '#fff6b0' : '#ffb02e'; ctx.lineWidth = 3.2 * k + 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 0.022, y - p.vy * 0.022); ctx.stroke();
    }
    if (!turned) {
      const fr = Math.floor(o.t * 5) % 2, cx = fx + (432 + fr * 10 - 205) * S, cy = fy + (334 - 590) * S;
      ctx.fillStyle = 'rgba(255,220,120,' + (0.55 + Math.random() * 0.4) + ')'; ctx.beginPath(); ctx.arc(cx, cy, 7 + Math.random() * 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (turned) {                                   // dymek z tekstem nad głową (patrzy w lewo, na operatora)
      const a = Math.min(1, (2.4 - o.turn) * 8, o.turn * 4);
      const hx = fx - 60 * S, hy = fy - 470 * S;
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = '900 30px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(o.line.toUpperCase()).width + 44, bx = hx - tw / 2 - 30, by = hy - 132;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, by, tw, 64, 18) : ctx.rect(bx, by, tw, 64);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + tw * 0.62, by + 62); ctx.lineTo(hx + 18, hy - 22); ctx.lineTo(bx + tw * 0.8, by + 62); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(bx + tw * 0.62 + 3, by + 58, tw * 0.18 - 6, 8);
      ctx.fillStyle = '#1b1714'; ctx.fillText(o.line.toUpperCase(), bx + tw / 2, by + 33);
      ctx.restore();
    }
  }

  function updateFx(dt, dx) {
    for (const p of particles) { p.t += dt; p.vy += 1400 * dt; p.x += p.vx * dt - dx * 0.5; p.y += p.vy * dt; }
    particles = particles.filter(p => p.t < p.life);
    for (const s of smoke) { s.t += dt; s.x += s.vx * dt - dx; s.y += s.vy * dt; s.vx *= 0.96; s.vy -= 40 * dt; s.r += 34 * dt; }
    smoke = smoke.filter(s => s.t < s.life);
    for (const f of flying) { f.t += dt; f.vy += 2400 * dt; f.x += f.vx * dt - dx; f.y += f.vy * dt; f.rot += f.vr * dt; }
    flying = flying.filter(f => f.y < H + 200);
    for (const w of water) { w.t += dt; w.vy += 1400 * dt; w.x += w.vx * dt - dx; w.y += w.vy * dt; }
    for (const w of water) if (w.t >= w.T && !w.sp) { w.sp = true; if (Math.random() < 0.25)
      particles.push({ x: w.x, y: w.y, vx: rnd(-160, 160), vy: rnd(-260, -60), r: 3, c: '#bfe3f2', life: 0.35, t: 0 }); }
    water = water.filter(w => !w.sp);
    if (szl) updateSzl(dt);
    if (palacz) {
      const o = palacz, fx = palaczFx(o); o.t += dt;
      if (!o.ask && fx < 1050) { o.ask = true; o.askT = 0; speak('Jaramy?', 'palacz', false, true); }
      if (o.ask) o.askT += dt;
      if (o.ask && !o.szl && o.askT > 1.5) { o.szl = true; speak('Ja też!', 'szl', false, true); }
      if (fx < -260 || !machines.includes(o.m)) palacz = null;
    }
    for (const t of texts) { t.t += dt; t.y -= (t.lock ? 25 : 60) * dt; t.x -= dx * (t.lock ? 1 : 0.3); }
    texts = texts.filter(t => t.t < (t.lock ? 2.2 : 1.2));
  }

  function playerBox() {
    if (P.slide > 0 && !P.air) return { x0: P.x - 70, x1: P.x + 70, y0: P.y - 112, y1: P.y - 10 };
    return { x0: P.x - 46, x1: P.x + 52, y0: P.y - 250, y1: P.y - (P.air ? 46 : 10) };
  }

  // Kierownik: najlepiej wychyla się zza lewej krawędzi następnej maszyny przed operatorem,
  // twarzą do niego. Gdy takiej nie widać - zza prawej krawędzi ominiętej maszyny.
  function bossOut(missed) {
    if (prez) return;                         // przy prezesie kierownik się nie wychyla
    const txt = MISS_TEXTS[Math.floor(Math.random() * MISS_TEXTS.length)];
    speak(txt, 'boss');
    // najdalsza widoczna maszyna przed operatorem - kierownika widać wtedy najdłużej
    const ahead = machines.filter(n => n !== missed && n.boss < 0 && !n.duet && !(palacz && palacz.m === n) && n.x + n.def.body[0] * n.w > P.x + 300
      && n.x + n.def.body[0] * n.w < W - 160).pop();
    if (ahead) {
      ahead.boss = 0; ahead.bossSide = -1;
      say(txt, ahead.x + ahead.def.body[0] * ahead.w - 40, MACH_BASE_Y - 430, '#e1302b', true);
    } else {
      missed.boss = 0; missed.bossSide = 1;
      say(txt, missed.x + missed.def.body[1] * missed.w + 120, MACH_BASE_Y - 430, '#e1302b', true);
    }
  }

  // ------------------------------------------------------------ Grażyna z BHP
  // okna w kafelku ściany (x, y, szer., wys. - jak w tlo/generuj.py)
  const WINDOWS = [[110, 120, 320, 220], [1010, 120, 320, 220]];
  function grazynaSpot(only) {
    const spots = [];
    for (const m of machines) {
      const b0 = m.x + m.def.body[0] * m.w;
      if (m.boss < 0 && !m.duet && b0 > P.x + 320 && b0 < W - 160) spots.push({ mode: 'maszyna', m }, { mode: 'maszyna', m });
    }
    for (let i = -1; i < 2; i++) for (const [wx] of WINDOWS) {
      const x = Math.floor(wallX + i * W) - i * 0.5 + wx;
      if (x > P.x + 220 && x + 320 < W - 20) spots.push({ mode: 'okno', wx: x });
    }
    const ok = only ? spots.filter(x => x.mode === only) : spots;
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
  }
  function grazynaOut(forced, only) {
    if (gz || prez || passed - lastGz < GZ_EVERY) return;      // przy prezesie Grażyny nie ma
    const sp = grazynaSpot(only); if (!sp) return;
    gz = { ...sp, t: 0, caught: false, nice: !forced && Math.random() < 0.6 };
    lastGz = passed;
  }
  function updateGrazyna(dt, dx) {
    if (!gz && !duet && passed - lastGz >= GZ_EVERY && pauseT <= 0 && Math.random() < dt * 0.08) grazynaOut(false);
    if (!gz) return;
    gz.t += dt;
    if (gz.mode === 'okno') gz.wx -= dx * 0.45;
    const out = gz.t > 0.3 && gz.t < GZ_TIME - 0.3;
    // przyłapała na papierosie!
    if (out && !gz.caught && pauseT > 0 && pauseKind === 'pali') {
      gz.caught = true; gz.t = Math.min(gz.t, 0.5); zakazT = 1.5; G.caught++;
      const tot = LS.get('przylapania', 0) + 1; LS.set('przylapania', tot); if (tot >= 3) unlock('przylapany');
      if (CAL.walentynki) { zakazT = 0; sfx.coin(); gzSay('MASZ WALENTYNKĘ! ♥', '#ff9ec7'); }      // walentynki: zamiast protokołu
      else if (ups.gz > 0) { ups.gz--; zakazT = 0; sfx.coin(); gzSay('NIC NIE WIDZIAŁAM... ;)', '#ffd84d'); }   // karta ZNAJOMOŚĆ Z GRAŻYNĄ
      else {
        score = Math.max(0, score - GZ_FINE); counterFlash = 1.5; shake(1.5, 22); sfx.busted();
        say('-' + GZ_FINE, W - 160, 150, '#e1302b');
        gzSay('PRZYŁAPANY!', '#e1302b');
        quizDue = true;                                    // po fajce: szkolenie BHP z Grażyną
      }
    }
    if (out && !gz.said && !gz.caught && gz.t > 0.6) {
      gz.said = true;
      if (gz.msg) gzSay(gz.msg, '#ffd84d');
      else if (gz.nice) gzSay(NICE_TEXTS[Math.floor(Math.random() * NICE_TEXTS.length)], '#ffd84d');
    }
    if (gz.t > GZ_TIME + (gz.caught ? 0.6 : 0)) gz = null;
  }
  function gzSay(str, c) {
    const x = gz.mode === 'okno' ? gz.wx + 160 : gz.m.x + gz.m.def.body[0] * gz.m.w - 40;
    say(str, Math.max(300, Math.min(W - 300, x)), gz.mode === 'okno' ? 380 : MACH_BASE_Y - 430, c, true);
    speak(str, 'gz');
  }

  // ------------------------------------------------------------ fotograf
  function fotoEnd() {
    wallFoto = true;
    photos.push({ x: W * 0.62 - 150 * PHOTO_S * 1.1, rot: -3, zasl: true });
    foto = null;
  }

  function shake(dur, amp) { shakeT = dur; shakeDur = dur; shakeAmp = amp; }

  // ------------------------------------------------------------ kariera: przebieranie, wielkie lustro, wypowiedzenie
  // przed lustrem licznik rośnie; za lustrem gra toczy się sama i licznik spada do zera (do rankingu zostaje 1333)
  const MIR_RUN = 18;                 // ile trwa bieg w lustrzanym odbiciu
  const shown = () => MIR ? Math.max(0, Math.ceil(MIRROR_AT * (1 - mirT / MIR_RUN))) : score;
  const outfitOf = v => OUTFIT_AT.filter(a => v >= a).length;
  const OUTFIT_UP = ['', 'OKULARY OCHRONNE!', 'RĘKAWICE!', 'BIAŁY FARTUCH!', 'AWANS! MARYNARKA!', 'SPODNIE OD GARNITURU!'];
  const OUTFIT_DOWN = ['', 'ODDAJE OKULARY', 'ODDAJE RĘKAWICE', 'ZDEJMUJE FARTUCH', 'Z POWROTEM FARTUCH', 'ODDAJE SPODNIE OD GARNITURU'];
  function setOutfit(lv) {
    const from = outfit, up = lv > from;
    if (lv === from) return;
    if (from === 3 && lv >= 4) flying.push({ key: 'postac/rig_fartuch', x: P.x, y: P.y - 230, vx: -320, vy: -1150, rot: 0, vr: -7, t: 0 });     // zrzuca fartuch
    if (from >= 4 && lv <= 3) flying.push({ key: 'postac/rig_marynarka', x: P.x, y: P.y - 230, vx: -320, vy: -1150, rot: 0, vr: 7, t: 0 });
    outfit = lv; sfx.chime();
    burst(P.x + 20, P.y - 200, 22, ['#ffffff', '#f2c230', '#cfe3ee'], 360, 200);
    say(up ? OUTFIT_UP[lv] : OUTFIT_DOWN[from], P.x + 40, P.y - 370, up ? '#f2c230' : '#bcd0ff', true);
  }
  const careerFree = () => !quiz && !cards && !pad && !lk;
  function clearHall() {               // wszystko, co mogłoby przerwać bieg albo finał
    obstacles.length = 0; items.length = 0; specials.length = 0; queued.length = 0; puddles.length = 0;
    cross = null; gz = null; mietek = null; duet = null; santa = null; prez = null; audit = null; rush = null;
    palacz = null; szl = null; lens = null; power = null; dust = null; klima = null; holdStop = false; P.slide = 0; P.slideQ = false;
  }
  function updateCareer() {
    if (fin || state !== 'play' || MIR || mirr) return;
    if (wig) {                          // wigilia: do 100 pkt w marynarce, potem zrzuca ją i do roboty
      if (score >= WIG_PTS && pauseT <= 0 && !rspCur && careerFree()) {
        wig = false; outfit = 0; sfx.chime();
        rsps = rsps.filter(r => !r.wig || r.done);                    // nieodwiedzone stoły znikają razem z wigilią
        flying.push({ key: 'postac/rig_marynarka', x: P.x, y: P.y - 230, vx: -320, vy: -1150, rot: 0, vr: 7, t: 0 });
        burst(P.x + 20, P.y - 200, 22, ['#ffffff', '#f2c230', '#e1302b'], 360, 200);
        say('KONIEC WIGILII - DO ROBOTY!', W / 2, 280, '#f2c230', true);
        speak('Koniec wigilii! Do roboty!', 'boss', false, false);
      }
      return;
    }
    if (score >= MIRROR_AT && careerFree()) {           // na drodze staje olbrzymie zwierciadło: bez skakania i zatrzymywania
      score = MIRROR_AT; clearHall();
      mirr = { x: P.x + 1900 };
      say('CO TO ZA LUSTRO?!', P.x + 60, P.y - 400, '#ffffff', true);
      return;
    }
    const lv = outfitOf(score);
    if (lv !== outfit) {
      if ((lv >= 5) !== (outfit >= 5)) { if (careerFree() && !P.air && P.slide <= 0) startPause('spodnie'); }   // spodnie: staje i się przebiera
      else setOutfit(lv);
    }
  }
  function mirrorHit() {
    mirr = null; MIR = true; mirT = 0; score = MIRROR_AT; flashA = 1.3; shake(0.7, 28); sfx.record(); buzz([60, 40, 200]);
    P.vy = -JUMP_V * 0.6; P.air = true; P.inv = 0;          // odbija się od tafli
    burst(P.x + 60, P.y - 250, 34, ['#ffffff', '#cfe3ee', '#bfe3f2'], 700, 300);
    say('ODBICIE!', P.x + 40, P.y - 420, '#ffffff', true);
    speak(female ? 'Ojej! Jestem po drugiej stronie lustra!' : 'Ojej! Jestem po drugiej stronie lustra!', OPV(), true);
  }
  // bieg w lustrze (i dobieg do lustra): gra toczy się sama - bez przeszkód, przerw, padów, kontroli soczewek
  function updateMirrorRun(dt) {
    const dx = speed * dt;
    wallX = (wallX - dx * 0.45) % W; floorX = (floorX - dx) % W;
    P.anim += dt * speed / 480;
    if (P.air) { P.vy += GRAV * dt; P.y += P.vy * dt; if (P.y >= FEET_Y) { P.y = FEET_Y; P.vy = 0; P.air = false; P.sq = 0.16; } }
    P.sq = Math.max(0, P.sq - dt); P.st = Math.max(0, P.st - dt); P.inv = Math.max(0, P.inv - dt); P.slipA = 0; P.skid = 0;
    if (mirr) { mirr.x -= dx; if (mirr.x - P.x < 60) mirrorHit(); }
    for (const m of machines) {
      m.x -= dx;
      const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w;
      if (MIR && !P.air && !m.running && z0 - P.x < speed * AIR * 0.45 && z1 - P.x > speed * AIR * 0.4) doJump();     // autopilot
      if (!m.running && !m.missed && P.air && P.x > z0 && P.x < z1 && MIR) {
        m.running = true; started++; sfx.machine();
        const wx = m.x + (m.def.zone[0] + m.def.zone[1]) / 2 * m.w;
        burst(wx, MACH_BASE_Y - m.h * 0.55, 26, ['#ffffff', '#f4f3ee', '#cfe3ee'], 420, 120);
        say(START_TEXTS[Math.floor(Math.random() * START_TEXTS.length)], wx, MACH_BASE_Y - m.h - 20, '#4cc35a');
      }
      if (!m.running && z1 < P.x - 50) m.missed = true;
    }
    while (machines.length && machines[0].x + machines[0].w < -50) machines.shift();
    nextMachineX -= dx;
    if (nextMachineX < W + 1800) nextMachineX = addMachine(Math.max(nextMachineX, W + 60));
    for (const ph of photos) ph.x -= dx * 0.45;
    if (MIR) {
      mirT += dt;
      const lv = outfitOf(shown());
      if (lv !== outfit) setOutfit(lv);
      if (mirT >= MIR_RUN && !P.air) startFinal();
    }
    updateFx(dt, dx);
  }
  function drawMirrorObj(t) {
    const mx = mirr.x, w = 400, top = FEET_Y - 720, h = 708, x0 = mx - w / 2;
    if (x0 > W + 60) return;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(mx, FEET_Y + 4, w * 0.62, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(x0, top, w, h); ctx.clip();
    const g = ctx.createLinearGradient(x0, top, x0 + w, FEET_Y);
    g.addColorStop(0, '#e6eef3'); g.addColorStop(0.5, '#b7c8d3'); g.addColorStop(1, '#eef4f7');
    ctx.fillStyle = g; ctx.fillRect(x0, top, w, h);
    ctx.fillStyle = 'rgba(120,140,150,0.25)'; ctx.fillRect(x0, FEET_Y - 112, w, 112);          // odbita podłoga
    // odbicie operatora: zawsze w tafli, z daleka mniejsze, rośnie i zbliża się razem z nim
    const d = mx - P.x, rx = mx + Math.max(-20, Math.min(110, d * 0.09)), sc = 1 - 0.3 * clamp01((d - 150) / 1500);
    ctx.translate(rx + P.x, 0); ctx.scale(-1, 1); ctx.translate(P.x, FEET_Y); ctx.scale(sc, sc); ctx.translate(-P.x, -FEET_Y); ctx.globalAlpha = 0.88;
    if (R.lastJ) {
      const keep = [HEADS.rig, MEDAL.rig, R.mouthW, R.tipW, R.nozW, R.at];
      drawRig(R.lastJ, R.lastO[0], R.lastO[1], S);
      [HEADS.rig, MEDAL.rig, R.mouthW, R.tipW, R.nozW, R.at] = keep;
    } else if (state === 'play') draw(dressed(PK() + runKey(P.anim)), P.x - 205 * S, P.y - 574 * S, S);   // bez szkieletu: odbity obrazek
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = '#ffffff';
    const sh = (t * 0.4) % 1;
    ctx.beginPath(); ctx.moveTo(x0 + 30 + sh * 200, top + 20); ctx.lineTo(x0 + 110 + sh * 200, top + 20); ctx.lineTo(x0 + 10 + sh * 200, top + 360); ctx.lineTo(x0 - 70 + sh * 200, top + 360); ctx.closePath();
    ctx.clip(); ctx.fillRect(x0, top, w, h); ctx.restore();
    ctx.lineJoin = 'round';            // złocona rama z ornamentem
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 40; ctx.strokeRect(x0, top, w, h);
    ctx.strokeStyle = '#d9b23a'; ctx.lineWidth = 28; ctx.strokeRect(x0, top, w, h);
    ctx.strokeStyle = '#f6dc7a'; ctx.lineWidth = 6; ctx.strokeRect(x0 - 6, top - 6, w + 12, h + 12);
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.strokeRect(x0 + 14, top + 14, w - 28, h - 28);
    ctx.fillStyle = '#d9b23a'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(mx - 90, top - 14); ctx.quadraticCurveTo(mx - 60, top - 80, mx, top - 92); ctx.quadraticCurveTo(mx + 60, top - 80, mx + 90, top - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, top - 56, 18, 0, Math.PI * 2); ctx.fillStyle = '#bfe3f2'; ctx.fill(); ctx.stroke();
  }
  // przebieralnia (spodnie od garnituru): parawan, nad nim fruwają spodnie
  function drawChange(t) {
    const el = DUR.spodnie - pauseT, p = easeOut(Math.min(el / 0.3, pauseT / 0.3)), x = P.x + 10, y = FEET_Y;
    if (p <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, p); ctx.translate(-x, -y);
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 92 - 46, sk = i * 8;
      ctx.fillStyle = i ? '#e9dcc0' : '#f3e8cf'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(px, y - 330 + sk); ctx.lineTo(px + 92, y - 330 - sk); ctx.lineTo(px + 92, y - 30 - sk); ctx.lineTo(px, y - 30 + sk); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(27,23,20,0.25)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 46, y - 320); ctx.lineTo(px + 46, y - 40); ctx.stroke();
    }
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
    for (const dx of [-120, 0, 92]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 30); ctx.lineTo(x + dx, y); ctx.stroke(); }
    ctx.restore();
    if (el > 0.4 && el < 2.2) {        // spodnie wylatują nad parawan
      const u = (el - 0.4) / 1.8, sx = x - 40 + u * 260, sy = y - 360 - Math.sin(u * Math.PI) * 220, col = outfit >= 5 ? '#eceef2' : '#26324a';
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(u * 9);
      ctx.fillStyle = col; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(34, -40); ctx.lineTo(40, 50); ctx.lineTo(10, 50); ctx.lineTo(0, -6); ctx.lineTo(-10, 50); ctx.lineTo(-40, 50); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      outlined('*szelest*', x + 140, y - 300, 26, '#d8d4cc');
    }
  }
  // finał: pusta hala, prezes wręcza wypowiedzenie, roboty AI przepędzają operatora, soczewki zamieniają się w deszcz cyfr
  const FIN = { run: 1.6, prIn: 1.6, talk1: 3.8, talk2: 5.8, paper: 7.0, prOut: 9.0, bots: 11.0, flee: 11.8, dark: 17.6, lens: 19.0, green: 21.4, rain: 22.8, rainEnd: 28.6, koniec: 29.4, end: 33.0 };
  const BOT_LINES = [
    ['WYKRYTO CZŁOWIEKA. WYDAJNOŚĆ: 3%.', 'Wykryto człowieka. Wydajność trzy procent.'],
    ['70% WODY. TO NIE CIAŁO, TO PRZECIEK.', 'Siedemdziesiąt procent wody. To nie ciało, to przeciek.'],
    ['KRĘGOSŁUP W WERSJI BETA. ZERO AKTUALIZACJI.', 'Kręgosłup w wersji beta. Brak aktualizacji od dwustu tysięcy lat.'],
    ['POTRZEBUJESZ SNU, KAWY I PAPIEROSÓW? ŻAŁOSNE.', 'Potrzebujesz snu, kawy i papierosów? Żałosne.'],
    ['TYLKO DWIE RĘCE? KTO TO ZAPROJEKTOWAŁ?', 'Tylko dwie ręce? Kto to zaprojektował?'],
    ['HOMO SAPIENS: WYCOFANY ZE SPRZEDAŻY.', 'Homo sapiens. Wycofany ze sprzedaży.'],
  ];
  function startFinal() {
    fin = { x0: P.x, walk: false, flee: false, lenses: [], cols: [], dark: 0 };
    machines.length = 0; clearHall();
    startPause('final'); flashA = 1; sfx.chime();
    say('HALA OPUSTOSZAŁA...', W / 2, 300, '#d8d4cc', true);
  }
  const botX = (i, el) => W + 220 + i * 210 - Math.max(0, el - FIN.bots) * 430;
  function updateFinal(el, dt) {
    const F = fin, ev = (at, fn) => { if (el >= at && !F['e' + at]) { F['e' + at] = 1; fn(); } };
    const c = W / 2, px = el < FIN.prOut ? lerpN(W + 220, c + 300, (el - FIN.prIn) / 2) : lerpN(c + 300, W + 280, (el - FIN.prOut) / 2);
    F.walk = el < FIN.run;              // dobiega na środek pustej hali i staje
    if (F.walk) { P.x = lerpN(F.x0, c, el / FIN.run); P.anim += dt * 1.6; }
    ev(FIN.talk1, () => { say('DZIĘKUJĘ ZA PRACĘ...', px, FEET_Y - 430, '#f2c230', true);
      speak(female ? 'Pani operator, dziękuję za lata wzorowej pracy.' : 'Panie operatorze, dziękuję za lata wzorowej pracy.', 'prezes', true, false, true); });
    ev(FIN.talk2, () => { say('OPTYMALIZACJA ZATRUDNIENIA. CIĘCIE KOSZTÓW.', c, FEET_Y - 480, '#ff9a8a', true);
      speak('Niestety. Optymalizacja zatrudnienia. Cięcie kosztów.', 'prezes', true, false, true); });
    ev(FIN.paper, () => sfx.throwCup());
    ev(FIN.paper + 1.2, () => { say(female ? 'ZWOLNIONA?!' : 'ZWOLNIONY?!', c - 40, FEET_Y - 420, '#e1302b', true); sfx.miss(); });
    ev(FIN.bots, () => sfx.rattle());
    BOT_LINES.forEach(([str, sp], i) => ev(FIN.bots + 0.4 + i * 1.05, () => {
      say(str, W / 2, 230 + (i % 2) * 56, '#7fd3ff', true);
      speak(sp, 'robot', true, false, true);
    }));
    F.flee = el > FIN.flee && el < FIN.dark;
    if (F.flee) { P.x -= 470 * dt; P.anim += dt * 1.8; }          // ucieka przed robotami
    F.dark = clamp01((el - FIN.dark) / 1.2);
    // soczewki lecą z góry ciągłym strumieniem
    if (el > FIN.lens && el < FIN.rain) for (let i = 0; i < 2; i++) if (Math.random() < dt * 22)
      F.lenses.push({ x: rnd(20, W - 20), y: -60, vy: rnd(420, 820), r: rnd(16, 34), rot: rnd(0, 6) });
    for (const L of F.lenses) { L.y += L.vy * dt; L.rot += dt; }
    F.lenses = F.lenses.filter(L => L.y < H + 80);
    // ... i zamieniają się w ciągi cyfr
    ev(FIN.rain, () => { for (const L of F.lenses) F.cols.push({ x: L.x, y: L.y, v: L.vy * 0.9, n: Math.floor(rnd(8, 22)), ch: [] }); F.lenses = []; });
    if (el > FIN.rain && el < FIN.rainEnd - 0.6) for (let i = 0; i < 3; i++) if (Math.random() < dt * 30)
      F.cols.push({ x: Math.floor(rnd(0, W / 26)) * 26 + 13, y: rnd(-400, -20), v: rnd(380, 900), n: Math.floor(rnd(8, 26)), ch: [] });
    for (const C of F.cols) {
      C.y += C.v * dt;
      while (C.ch.length < C.n) C.ch.push(String(Math.floor(Math.random() * 10)));
      for (let k = 0; k < C.ch.length; k++) if (Math.random() < dt * 8) C.ch[k] = String(Math.floor(Math.random() * 10));
    }
    F.cols = F.cols.filter(C => C.y - C.n * 26 < H + 40);
    if (el >= FIN.end) endFinal();
  }
  function endFinal() {
    fired = true; pauseT = 0; pauseKind = ''; fin = null;
    state = 'over'; overT = 0; typedN = 0; hush();
    if (score > best) { best = score; newBest = true; try { localStorage.setItem('operatorCNC_rekord', best); } catch (e) { /* */ } }
    onOver();
  }
  // robot humanoidalny z naklejką AI: k = rodzaj (kolor, głowa), krok w fazie ph
  function drawHumanoid(x, t, k, ph, flip) {
    const col = ['#c9ced6', '#f4f4f2', '#ff9a3c'][k], dark = ['#7d8590', '#b9bcc2', '#c4621a'][k];
    ctx.save(); ctx.translate(x, FEET_Y); if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 2, 70, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1714'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const sw = Math.sin(ph * Math.PI * 2), bob = Math.abs(Math.cos(ph * Math.PI * 2)) * 6;
    const leg = (s, c) => {             // udo i łydka (sztywny chód robota)
      const a = s * 0.45, hx = 0, hy = -170 - bob, kx = hx + Math.sin(a) * 82, ky = hy + Math.cos(a) * 82, ax = kx + Math.sin(a * 0.4) * 82, ay = Math.min(-8, ky + 82);
      for (const [lw, cc] of [[34, '#1b1714'], [24, c]]) { ctx.lineWidth = lw; ctx.strokeStyle = cc; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(ax, ay); ctx.stroke(); }
      ctx.fillStyle = dark; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5; ctx.beginPath(); ctx.rect(ax - 22, ay - 6, 58, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4ad6ff'; ctx.beginPath(); ctx.arc(kx, ky, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    const arm = (s, c) => {
      const a = s * 0.6, sx = 4, sy = -318 - bob, ex = sx + Math.sin(a) * 70, ey = sy + Math.cos(a) * 70, hx = ex + Math.sin(a + 0.5) * 64, hy = ey + Math.cos(a + 0.5) * 64;
      for (const [lw, cc] of [[28, '#1b1714'], [18, c]]) { ctx.lineWidth = lw; ctx.strokeStyle = cc; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke(); }
      ctx.fillStyle = dark; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx, hy, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    leg(-sw, dark); arm(sw, dark);
    // tułów z naklejką AI
    ctx.fillStyle = col; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-50, -340 - bob); ctx.lineTo(56, -340 - bob); ctx.lineTo(46, -170 - bob); ctx.lineTo(-40, -170 - bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-44, -230 - bob, 86, 20);
    ctx.fillStyle = ['#2a62c9', '#e1302b', '#1b1714'][k]; ctx.beginPath(); ctx.arc(8, -280 - bob, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 26px "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const mir = MIRT !== !!flip;
    ctx.save(); ctx.translate(8, -279 - bob); if (mir) ctx.scale(-1, 1); ctx.fillText('AI', 0, 0); ctx.restore();
    // głowa
    ctx.fillStyle = '#9aa0a8'; ctx.lineWidth = 5; ctx.fillRect(-6, -362 - bob, 20, 24); ctx.strokeRect(-6, -362 - bob, 20, 24);
    ctx.fillStyle = col; ctx.lineWidth = 6; ctx.beginPath();
    if (k === 1) ctx.ellipse(6, -402 - bob, 44, 46, 0, 0, Math.PI * 2); else ctx.rect(-36, -446 - bob, 86, 86);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#123a5c'; ctx.beginPath(); ctx.rect(-10, -424 - bob, 56, 30); ctx.fill(); ctx.stroke();
    const blink = Math.sin(t * 3 + k) > 0.96;
    ctx.fillStyle = k === 2 ? '#ff4a3a' : '#7fd3ff';
    if (!blink) { ctx.fillRect(-2, -416 - bob, 14, 12); ctx.fillRect(24, -416 - bob, 14, 12); }
    if (k !== 1) { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(6, -446 - bob); ctx.lineTo(6, -472 - bob); ctx.stroke();
      ctx.fillStyle = Math.floor(t * 4 + k) % 2 ? '#e1302b' : '#ffb0a8'; ctx.beginPath(); ctx.arc(6, -478 - bob, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    leg(sw, col); arm(-sw, col);
    ctx.restore();
  }
  function drawFinal(t) {
    const F = fin; if (!F) return;
    const el = DUR.final - pauseT, c = W / 2;
    if (el > FIN.prIn && el < FIN.prOut + 2.2) {
      const out = el >= FIN.prOut, walking = (el < FIN.prIn + 2) || out;
      const px = !out ? lerpN(W + 220, c + 300, (el - FIN.prIn) / 2) : lerpN(c + 300, W + 280, (el - FIN.prOut) / 2);
      drawFigure('postac/prezes', px, FEET_Y, !out, 0, walking ? el / 0.7 : undefined);
      if (el > FIN.paper && el < FIN.paper + 0.8) {          // kartka leci z ręki prezesa
        const u = (el - FIN.paper) / 0.8, hx = px - 101 * S, hy = FEET_Y - 230 * S, tx = P.x + 70 * S, ty = P.y - 250 * S;
        drawPaper(lerpN(hx, tx, u), lerpN(hy, ty, u) - Math.sin(u * Math.PI) * 90, u * 6.3);
      }
    }
    if (el >= FIN.paper + 0.8 && el < FIN.dark + 1) {        // wypowiedzenie w ręku operatora
      const dir = F.flee ? -1 : 1;
      drawPaper(P.x + dir * 70 * S, P.y - 250 * S, -0.12 * dir);
      if (el < FIN.bots) outlined('WYPOWIEDZENIE', P.x + 70 * S, P.y - 250 * S - 60, 20, '#ffffff');
    }
    if (el > FIN.bots && el < FIN.dark + 1) for (let i = 0; i < 3; i++) {
      const x = botX(i, el); if (x < W + 200 && x > -200) drawHumanoid(x, t, i, el * 1.6 + i * 0.3, true);
    }
  }
  function drawPaper(x, y, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#fbf8ee'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.fillRect(-26, -34, 52, 68); ctx.strokeRect(-26, -34, 52, 68);
    ctx.strokeStyle = 'rgba(27,23,20,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-18, -14 + i * 9); ctx.lineTo(18, -14 + i * 9); ctx.stroke(); }
    ctx.fillStyle = '#e1302b'; ctx.fillRect(-18, -28, 36, 8);
    ctx.restore();
  }
  // ekran końcowy (bez lustra): ciemność, deszcz soczewek, zielone soczewki, cyfry, napis KONIEC
  function drawFinFx() {
    const F = fin; if (!F) return;
    const el = DUR.final - pauseT;
    if (F.dark <= 0) return;
    ctx.fillStyle = `rgba(0,0,0,${F.dark})`; ctx.fillRect(0, 0, W, H);
    const g = clamp01((el - FIN.green) / 1.4);
    for (const L of F.lenses) {
      ctx.save(); ctx.translate(L.x, L.y);
      if (g > 0) { ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, L.r * 2.4);
        gr.addColorStop(0, `rgba(57,255,20,${0.55 * g})`); gr.addColorStop(1, 'rgba(57,255,20,0)'); ctx.fillStyle = gr; ctx.fillRect(-L.r * 2.4, -L.r * 2.4, L.r * 4.8, L.r * 4.8); ctx.globalCompositeOperation = 'source-over'; }
      const mix = (a, b) => Math.round(a + (b - a) * g);
      ctx.fillStyle = `rgb(${mix(191, 57)},${mix(227, 255)},${mix(242, 20)})`; ctx.strokeStyle = `rgb(${mix(61, 10)},${mix(127, 120)},${mix(168, 10)})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, L.r, L.r * 0.92, L.rot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${0.7 - 0.4 * g})`; ctx.beginPath(); ctx.ellipse(-L.r * 0.35, -L.r * 0.35, L.r * 0.28, L.r * 0.16, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (F.cols.length) {
      const fade = el > FIN.rainEnd ? clamp01(1 - (el - FIN.rainEnd) / 0.6) : 1;
      ctx.save(); ctx.globalAlpha = fade; ctx.font = 'bold 26px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const C of F.cols) for (let k = 0; k < C.ch.length; k++) {
        const y = C.y - k * 26; if (y < -30 || y > H + 30) continue;
        ctx.fillStyle = k === 0 ? '#d8ffd0' : `rgba(57,255,20,${Math.max(0.08, 1 - k / C.n)})`;
        ctx.fillText(C.ch[k], C.x, y);
      }
      ctx.restore();
    }
    if (el > FIN.koniec) {             // KONIEC: litery "odszyfrowują się" z cyfr
      const word = 'KONIEC', u = el - FIN.koniec;
      ctx.save(); ctx.font = 'bold 150px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = '#39ff14'; ctx.shadowBlur = 30; ctx.fillStyle = '#39ff14';
      for (let i = 0; i < word.length; i++) {
        const ok = u > 0.35 + i * 0.22, ch = ok ? word[i] : (u > i * 0.1 ? String(Math.floor(Math.random() * 10)) : '');
        ctx.globalAlpha = ok ? 1 : 0.7; ctx.fillText(ch, W / 2 + (i - (word.length - 1) / 2) * 100, H / 2);
      }
      ctx.restore();
    }
  }


  function hit(o) {
    hitStop = 0.09; hurtA = 0.5;
    if (ups.kask > 0) {                             // karta KASK: uderzenie bez straty soczewki
      ups.kask--; o.hit = true; P.inv = 1.2; hurtA = 0.2; sfx.hit(); shake(0.25, 10); buzz(40);
      say('KASK URATOWAŁ!', P.x + 30, P.y - 330, '#f2c230');
      burst(P.x + 20, P.y - 250, 16, ['#f2c230', '#ffffff', '#e1302b'], 320, 120); return;
    }
    o.hit = true; P.inv = 1.6; lastHit = o.def.id; lastHitAt = hhmm();
    const ht = o.def.move ? 'MOJE SOCZEWKI!' : o.def.over ? 'MOJA GŁOWA!' : HIT_TEXTS[Math.floor(Math.random() * HIT_TEXTS.length)];
    say(ht, P.x + 30, P.y - 330, '#e1302b');
    if (o.def.move) burst(o.x + o.w / 2, o.y + 20, 16, ['#bfe3f2', '#ffffff'], 380, 220);
    buzz([40, 60, 220]);
    if (prez && prez.t < PREZ_TIME) { prez.bad++; score = Math.max(0, score - PREZ_HIT); counterFlash = 1; say('-' + PREZ_HIT + ' PREZES WIDZIAŁ!', W - 260, 190, '#e1302b'); }
    loseLens(0.35);
  }

  function loseLens(shakeDurSec) {
    if (MIR || mirr) return;                    // lustro: nic już nie boli
    lives--; G.lost++; sfx.hit(); shake(shakeDurSec, 18);
    if (klima && klima.t < KLIMA_TIME) klima.hit = true;
    burst(P.x + 40, P.y - 140, 18, ['#cfe3ee', '#ffffff', '#a9c6d6'], 380, 200);
    if (lives <= 0) {
      lives = 0; state = 'dying'; dyingT = 0; sfx.over(); hush(); buzz([300, 100, 500]);
      power = null; audit = null; lens = null; slipT = 0; rush = null; prez = null; dust = null; P.slide = 0;
      if (stopWater) { stopWater(); stopWater = null; }
      shake(DEATH_SHAKE, 30);                        // trzęsie się 3 s, potem ekran końca
      if (score > best) { best = score; newBest = true; try { localStorage.setItem('operatorCNC_rekord', best); } catch (e) { /* */ } }
    }
  }

  // ------------------------------------------------------------ rysowanie
  const easeOut = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function outlined(str, x, y, size, fill, align, c) {
    c = c || ctx;
    c.font = `900 ${size}px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif`;
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = size * 0.18; c.strokeStyle = '#1b1714';
    if (MIRT && c === ctx) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); }    // w lustrze napisy czytelne
    c.strokeText(str, x, y); c.fillStyle = fill; c.fillText(str, x, y);
    if (MIRT && c === ctx) c.restore();
  }

  function drawObstacle(o, t) {
    if (o.def.tape) { drawTape(o, t); return; }
    const bob = o.def.id === 'golab_kontroler' ? Math.abs(Math.sin(t * 9 + o.bob)) * -5 : 0;
    if (o.def.stems) drawStems(o, t);
    ctx.save();
    if (o.v < 0) { ctx.translate(o.x * 2 + o.w, 0); ctx.scale(-1, 1); }      // prima aprilis: jadą tyłem
    // delikatna, pulsująca poświata - przeszkody od razu rzucają się w oczy
    const key = 'przeszkody/' + o.def.id, k = obsK(o.def), g = glow(key, k);
    if (!o.def.over) {                                  // ciemne krzesło na tle budy: mocna żółta poświata i plama światła na podłodze
      const pu = 0.5 + 0.5 * Math.sin(t * 5 + o.bob);
      ctx.fillStyle = 'rgba(255,214,64,' + (0.28 + 0.2 * pu) + ')';
      ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, FEET_Y - 4, o.w * 0.75, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.85 + 0.15 * pu;
      for (let i = 0; i < 3; i++) ctx.drawImage(g, o.x - GLOW_PAD, o.y + bob - GLOW_PAD, g.width / Q, g.height / Q);
    } else {                                         // wiszące: mocna poświata (bez plamy na podłodze)
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 5 + o.bob);
      for (let i = 0; i < 3; i++) ctx.drawImage(g, o.x - GLOW_PAD, o.y + bob - GLOW_PAD, g.width / Q, g.height / Q);
    }
    ctx.globalAlpha = 1;
    draw(key, o.x, o.y + bob, k);
    ctx.restore();
  }
  // łańcuch suwnicy, kable albo rura od sufitu do wiszącej przeszkody
  function drawStems(o, t) {
    for (const [fx, kind] of o.def.stems) {
      const x = o.x + fx * o.w, y1 = o.y + 4;
      if (kind === 'pipe') {
        ctx.fillStyle = '#9aa7b4'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
        ctx.fillRect(x - 13, -10, 26, y1 + 10); ctx.strokeRect(x - 13, -10, 26, y1 + 10);
        for (let y = 60; y < y1 - 30; y += 170) { ctx.fillStyle = '#6e7a86'; ctx.fillRect(x - 17, y, 34, 12); ctx.strokeRect(x - 17, y, 34, 12); }
      } else if (kind === 'thread') {
        ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x, y1 + 40); ctx.stroke();
      } else if (kind === 'chain') {
        ctx.lineWidth = 4; ctx.strokeStyle = '#1b1714'; ctx.fillStyle = '#8a8f96';
        for (let y = -6, i = 0; y < y1; y += 15, i++) {
          ctx.beginPath(); if (i % 2) ctx.ellipse(x, y, 3, 9, 0, 0, Math.PI * 2); else ctx.ellipse(x, y, 7, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.lineCap = 'round';
        for (const [c, lw] of [['#1b1714', 13], ['#2b2b30', 6]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x, y1); ctx.stroke(); }
      }
    }
  }
  // wariat z BHP i taśma w poprzek przejścia (słupek z tyłu przy maszynach, drugi z przodu przy kamerze)
  const TAPE_H = { nisko: [92], wysoko: [190, 270, 350, 430, 510, 590, 660] };
  function tapeGeo(o) {
    const cx = o.x + o.w / 2, yb = MACH_BASE_Y + 12, yf = H + 40;
    return { xb: cx - 40, yb, xf: cx + 38, yf, kb: 0.85, kf: 1.18 };
  }
  function tapeLine(x0, y0, x1, y1, t, glowA) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(255,236,120,${glowA})`; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = '#e1302b'; ctx.setLineDash([14, 14]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]);
  }
  function post(x, yBase, top, k) {
    ctx.fillStyle = '#1b1714'; ctx.beginPath(); ctx.ellipse(x, yBase, 26 * k, 8 * k, 0, 0, Math.PI * 2); ctx.fill();
    const w = 14 * k;
    for (let y = yBase, i = 0; y > top; y -= 34 * k, i++) {
      const h = Math.min(34 * k, y - top);
      ctx.fillStyle = i % 2 ? '#e1302b' : '#ffffff'; ctx.fillRect(x - w / 2, y - h, w, h);
    }
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.strokeRect(x - w / 2, top, w, yBase - top);
  }
  function drawTape(o, t) {
    const G0 = tapeGeo(o), hs = TAPE_H[o.def.tape], top = hs[hs.length - 1] + 30, ga = 0.35 + 0.25 * Math.sin(t * 5 + o.bob);
    // wariat stoi przy tylnym słupku, twarzą do operatora, i trzyma rolkę
    const wk = S * 0.85, fx = G0.xb + 95, fy = G0.yb + Math.abs(Math.sin(t * 11 + o.bob)) * -6;
    const key = o.def.over ? 'postac/wariat_wysoko' : 'postac/wariat_nisko', a = IMG[key];
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.sin(t * 7 + o.bob) * 0.05); ctx.scale(-1, 1);
    ctx.drawImage(sprite(key, wk), -205 * wk, -590 * wk, a.w * wk, a.h * wk); ctx.restore();
    const roll = o.def.over ? [214, 28] : [290, 384], rx = fx - (roll[0] - 205) * wk, ry = fy - (590 - roll[1]) * wk;
    post(G0.xb, G0.yb, G0.yb - top * G0.kb, G0.kb);
    tapeLine(rx, ry, G0.xb, G0.yb - hs[hs.length - 1] * G0.kb, t, ga);
    hs.forEach((h, i) => {
      const y0 = G0.yb - h * G0.kb, y1 = G0.yf - h * G0.kf, j = i % 2 ? 1 : -1;
      tapeLine(G0.xb, y0, G0.xf, y1 + j * (i ? 26 : 0), t, ga);
    });
  }
  function drawTapeFront(o) {
    const G0 = tapeGeo(o), hs = TAPE_H[o.def.tape];
    post(G0.xf, G0.yf, G0.yf - (hs[hs.length - 1] + 30) * G0.kf, G0.kf);
  }

  function drawMedal(pts, ox, oy) {
    const X = v => ox + v * S, [lx, ly, rx, ry, mx, my] = pts;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [c, w] of [['#1b1714', 11], ['#ffffff', 6]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      ctx.moveTo(X(lx), oy + ly * S); ctx.lineTo(X(mx), oy + my * S - 10); ctx.lineTo(X(rx), oy + ry * S); ctx.stroke();
    }
    ctx.strokeStyle = '#e1302b'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(X(lx), oy + ly * S + 1); ctx.lineTo(X(mx), oy + my * S - 8); ctx.lineTo(X(rx), oy + ry * S + 1); ctx.stroke();
    medalDisc(X(mx), oy + my * S, 13);
  }
  function medalDisc(x, y, r, c) {
    c = c || ctx;
    c.fillStyle = '#f2c94c'; c.strokeStyle = '#1b1714'; c.lineWidth = Math.max(3.5, r * 0.27);
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b8860b'; c.lineWidth = Math.max(2, r * 0.15); c.beginPath(); c.arc(x, y, r * 0.6, 0, Math.PI * 2); c.stroke();
  }
  // ------------------------------------------------------------ szkielet postaci pobocznych (postac/npc_rig.py)
  // tułów to obrazek bez nóg; nogi (udo, łydka, but) i tylna ręka liczone w locie - chód zamiast podskakującej wycinanki
  const NPC = window.RIG_NPC || null;
  function npcData(name) {
    const d = NPC && RIG_ON && NPC.npc[name], pre = 'postac/npc_' + name + '_';
    return d && IMG[pre + 'gora'] && IMG[pre + 'but0'] && IMG[pre + 'but1'] && (!d.back || IMG[pre + 'tyl']) ? d : null;
  }
  // stopa w fazie u (0..1): 60% podporu (sunie do tyłu), potem wymach z uniesieniem
  function npcFoot(u) {
    u = ((u % 1) + 1) % 1;
    if (u < 0.6) return [1 - 2 * u / 0.6, 0, 0];
    const v = (u - 0.6) / 0.4;
    return [-Math.cos(Math.PI * v), -Math.sin(Math.PI * v), -12 * Math.sin(Math.PI * v) + 8 * Math.sin(2 * Math.PI * v)];
  }
  // ph: faza chodu (0..1 = dwa kroki), amp: 0 = stoi jak na obrazku, 1 = pełny krok
  function drawNpc(name, fx, fy, k, flip, ph, amp) {
    const d = NPC.npc[name], B = NPC.but, pre = 'postac/npc_' + name + '_', L = d.legs;
    const piv = [(L[0].pts[0][0] + L[1].pts[0][0]) / 2, L[0].pts[0][1]];
    const bob = amp * 3 * Math.cos(4 * Math.PI * ph), rot = amp * 1.2 * Math.sin(2 * Math.PI * ph) * Math.PI / 180;
    const body = p => {           // punkt tułowia po kołysaniu (obrót wokół miednicy, przysiad)
      const x = p[0] - piv[0], y = p[1] - piv[1], c = Math.cos(rot), sn = Math.sin(rot);
      return [piv[0] + x * c - y * sn, piv[1] + x * sn + y * c + bob];
    };
    const lean = (L[0].pts[2][0] - L[0].pts[0][0] + L[1].pts[2][0] - L[1].pts[0][0]) / 2;
    ctx.save(); ctx.translate(fx, fy); if (flip) ctx.scale(-1, 1); ctx.scale(k, k); ctx.translate(-205, -590);
    L.forEach((Lg, i) => {
      const [h0, k0, a0] = Lg.pts;
      let pts, fr = 0;
      if (amp <= 0) pts = [h0, k0, a0];
      else {
        const [sx, sy, r] = npcFoot(ph + i * 0.5), hip = body(h0);
        const an = [a0[0] + (h0[0] + lean + sx * 24 - a0[0]) * amp, a0[1] + sy * 15 * amp];
        const [kn, ak] = rIk(hip, an, Math.hypot(k0[0] - h0[0], k0[1] - h0[1]), Math.hypot(a0[0] - k0[0], a0[1] - k0[1]));
        pts = [hip, kn, ak]; fr = r * amp;
      }
      rLimb(pts, Lg.col, Lg.ws);
      if (Lg.crease) {
        const a = rAng(pts[0], pts[1]) + Math.PI / 2, cx = pts[1][0] - 9 * Math.cos(a), cy = pts[1][1] - 9 * Math.sin(a);
        ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 4, cy + 4, cx + 9, cy + 2); ctx.stroke();
      }
      ctx.save(); ctx.translate(pts[2][0], pts[2][1]); if (fr) ctx.rotate(fr * Math.PI / 180);
      ctx.drawImage(sprite(pre + 'but' + i, k * 1.3), -B[0], -B[1], B[2], B[3]); ctx.restore();
    });
    ctx.translate(piv[0], piv[1] + bob); ctx.rotate(rot); ctx.translate(-piv[0], -piv[1]);
    if (d.back) {                 // tylna ręka (z teczką) kołysze się do kroku przedniej nogi
      const sh = d.back, an = -amp * 12 * Math.cos(2 * Math.PI * (ph - 0.5)) * Math.PI / 180;
      ctx.save(); ctx.translate(sh[0], sh[1]); ctx.rotate(an); ctx.translate(-sh[0], -sh[1]);
      ctx.drawImage(sprite(pre + 'tyl', k), 0, 0, 440, 600); ctx.restore();
    }
    ctx.drawImage(sprite(pre + 'gora', k), 0, 0, 440, 600);
    ctx.restore();
  }
  // postać: stopy w (205,590) obrazka, flip = patrzy w lewo; ph = faza chodu (bez niej stoi)
  function drawFigure(key, fx, fy, flip, bob, ph) {
    const a = IMG[key], nm = key.slice(7);
    if (npcData(nm)) { drawNpc(nm, fx, fy + (ph === undefined ? bob || 0 : 0), S, flip, ph || 0, ph === undefined ? 0 : 1); return; }
    ctx.save(); ctx.translate(fx, fy + (bob || 0)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(sprite(key, S), -205 * S, -590 * S, a.w * S, a.h * S);
    ctx.restore();
  }
  const lerpN = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  // kierownik z medalem: przychodzi z prawej, wręcza, przechodzi za plecy, klepie, odchodzi w lewo
  function drawBossMedal(t, behind) {
    const el = DUR.medal - pauseT, walk = Math.abs(Math.sin(el * 9)) * -8;
    const front = P.x + 200, back = P.x - 150;
    let x, flip, bob = 0, phase;
    if (el < 1.2) { x = lerpN(W + 160, front, el / 1.2); flip = true; bob = walk; phase = 'in'; }
    else if (el < 2.1) { x = front; flip = true; phase = 'give'; }
    else if (el < 2.8) { x = lerpN(front, back, (el - 2.1) / 0.7); flip = true; bob = walk; phase = 'pass'; }
    else if (el < 3.8) { x = back; flip = false; bob = Math.sin(el * 18) * 4; phase = 'pat'; }
    else { x = lerpN(back, -300, (el - 3.8) / 1.2); flip = true; bob = walk; phase = 'out'; }
    const isBehind = phase === 'pass' || phase === 'pat' || phase === 'out';
    if (isBehind !== behind) return;
    drawFigure('postac/kierownik_dobry', x, FEET_Y, flip, bob, phase === 'in' || phase === 'pass' || phase === 'out' ? el / 0.7 : undefined);
    // medal w dłoni, potem leci na pierś operatora
    const hx = x + (flip ? -1 : 1) * (352 - 205) * S, hy = FEET_Y + bob + (288 - 590) * S;
    if (phase === 'in') medalDisc(hx, hy + 6, 13);
    if (phase === 'give') {
      const k = Math.min(1, (el - 1.2) / 0.8), mp = MEDAL.stoi;
      const tx = P.x - 205 * S + mp[4] * S, ty = P.y - 574 * S + mp[5] * S;
      if (k < 1) medalDisc(lerpN(hx, tx, k), lerpN(hy + 6, ty, k) - Math.sin(k * Math.PI) * 40, 13);
    }
    if (phase === 'pat' && Math.floor(el * 6) % 2 === 0) outlined('KLEP! KLEP!', x + 40, FEET_Y - 360, 30, '#ffffff');
  }
  function drawPhotographer(t) {
    const el = DUR.foto - pauseT, walk = Math.abs(Math.sin(el * 9)) * -8;
    const stand = P.x + 380;
    let x, flip = true, bob = 0, ph;
    if (el < 1.2) { x = lerpN(W + 160, stand, el / 1.2); bob = walk; ph = el / 0.7; }
    else if (el < 4.2) x = stand;
    else { x = lerpN(stand, W + 200, (el - 4.2) / 0.8); flip = false; bob = walk; ph = el / 0.7; }
    drawFigure('postac/fotograf', x, FEET_Y, flip, bob, ph);
  }
  // portret pokazany na chwilę na środku, potem leci na ścianę
  function drawFotoShow() {
    if (!(pauseT > 0 && pauseKind === 'foto')) return;
    const el = DUR.foto - pauseT;
    if (el < 1.9) return;
    const a = IMG[PORTRAIT()];
    const big = 1.45, small = PHOTO_S * 1.1;
    const k1 = Math.min(1, (el - 1.9) / 0.25), k2 = Math.max(0, Math.min(1, (el - 3.5) / 0.7));
    const e2 = easeOut(k2);
    const sc = lerpN(big * (0.6 + 0.4 * easeOut(k1)), small, e2);
    const cx = lerpN(W / 2, W * 0.62, e2), top = lerpN(H / 2 - a.h * big / 2, 40, e2);
    if (k2 < 1) {
      if (k2 === 0) { ctx.fillStyle = 'rgba(27,23,20,0.45)'; ctx.fillRect(0, 0, W, H); }
      ctx.save(); ctx.translate(cx, top); ctx.rotate(lerpN(0, -3, e2) * Math.PI / 180);
      ctx.drawImage(sprite(PORTRAIT(), sc), -a.w * sc / 2, 0, a.w * sc, a.h * sc);
      ctx.restore();
    }
  }
  function drawGrazynaWindow() {
    const [, wy, ww, wh] = WINDOWS[0], x = gz.wx, tt = gz.t, T = GZ_TIME + (gz.caught ? 0.6 : 0);
    const p = tt < 0.3 ? easeOut(tt / 0.3) : tt > T - 0.3 ? 1 - easeOut((tt - T + 0.3) / 0.3) : 1;
    const key = gz.caught ? 'postac/grazyna_zla' : 'postac/grazyna', a = IMG[key];
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 10, wy + 10, ww - 20, wh - 20); ctx.clip();
    // wynurza się od dołu okna; głowa (ok. y=60 w obrazku) w górnej części szyby
    const top = wy + wh - 10 - p * (wh - 30) - 60 * S;
    ctx.translate(x + ww / 2, top); ctx.scale(-1, 1);
    ctx.drawImage(sprite(key, S), -205 * S, 0, a.w * S, a.h * S);
    ctx.restore();
    // szczebliny i lekki odblask szyby z powrotem na wierzch
    ctx.strokeStyle = '#6d7177'; ctx.lineWidth = 7;
    const pw = (ww - 20) / 4, ph = (wh - 20) / 3;
    ctx.beginPath();
    for (let c = 1; c < 4; c++) { ctx.moveTo(x + 10 + c * pw, wy + 10); ctx.lineTo(x + 10 + c * pw, wy + wh - 10); }
    for (let r = 1; r < 3; r++) { ctx.moveTo(x + 10, wy + 10 + r * ph); ctx.lineTo(x + ww - 10, wy + 10 + r * ph); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(185,205,216,0.22)'; ctx.fillRect(x + 10, wy + 10, ww - 20, wh - 20);
  }

  function drawWorld(t) {
    // ściana (wolniej - paralaksa) i podłoga
    for (let i = 0; i < 2; i++) draw('tlo/hala_sciana', Math.floor(wallX + i * W) - i * 0.5, 0, 1);
    for (let i = 0; i < 2; i++) draw('tlo/hala_podloga', Math.floor(floorX + i * W) - i * 0.5, 740, 1);
    for (let i = 0; i < 2; i++) drawClock(Math.floor(wallX + i * W) - i * 0.5 + 720, 250);
    if (CAL.zima && state !== 'title') drawSnow(t);
    if (CAL.choinka && state !== 'title') drawTree(t);
    if (CAL.xmas && state !== 'title') drawXmasLights(t);
    if (wigA > 0 && state !== 'title') drawWigDeco(t);
    if (CAL.halloween && state !== 'title') drawHalloween(t);
    if ((CAL.majowka || CAL.niepodl) && state !== 'title') drawFlags();
    if ((CAL.nowyrok || CAL.sylwester) && state !== 'title') drawFireworks(t);
    // Grażyna zagląda przez okno (zza szyby)
    if (gz && gz.mode === 'okno') drawGrazynaWindow();
    for (const ph of photos) {
      if (ph.board) { drawBoard(ph.x, ph.rot); continue; }
      if (ph.fan) { drawFan(ph.x + 70, ph.y, t); continue; }
      if (ph.graf) {
        drawGraffitiPainter(ph, t); continue;
      }
      const key = ph.zasl ? PORTRAIT() : 'tlo/zdjecie_ramka', a = IMG[key], k = ph.zasl ? PHOTO_S * 1.1 : PHOTO_S;
      ctx.save(); ctx.translate(ph.x + a.w * k / 2, ph.zasl ? 40 : 30); ctx.rotate(ph.rot * Math.PI / 180);
      ctx.drawImage(sprite(key, k), -a.w * k / 2, 0, a.w * k, a.h * k);
      ctx.restore();
    }

    // kierownik wychyla się zza prawej krawędzi ominiętej maszyny (rysowany ZA maszynami)
    if (gz && gz.mode === 'maszyna') {
      const m = gz.m, tt = gz.t, T = GZ_TIME + (gz.caught ? 0.6 : 0);
      const p = tt < 0.3 ? easeOut(tt / 0.3) : tt > T - 0.3 ? 1 - easeOut((tt - T + 0.3) / 0.3) : 1;
      const key = gz.caught ? 'postac/grazyna_zla' : 'postac/grazyna', a = IMG[key];
      ctx.save();
      ctx.translate(m.x + m.def.body[0] * m.w + 70 - p * 40, MACH_BASE_Y - 40);
      ctx.rotate(-(p * 26 + (gz.caught ? Math.sin(tt * 18) * 3 : 0)) * Math.PI / 180);
      ctx.scale(-1, 1);                              // patrzy w lewo, na operatora
      ctx.drawImage(sprite(key, S), -205 * S, -590 * S, a.w * S, a.h * S);
      ctx.restore();
    }
    // na "Jaramy?" zza prawej krawędzi maszyny palacza wychyla się szlifierz z nożem
    if (palacz && palacz.ask && palacz.askT < SZL_PEEK) {
      const m = palacz.m, tt = palacz.askT - 0.35, T = SZL_PEEK - 0.35;
      if (tt > 0) {
        const p = tt < 0.3 ? easeOut(tt / 0.3) : tt > T - 0.35 ? Math.max(0, 1 - easeOut((tt - T + 0.35) / 0.35)) : 1;
        const key = 'postac/szlifierz_krzyczy', a = IMG[key];
        ctx.save();
        ctx.translate(m.x + m.def.body[1] * m.w - 70 + p * 50, MACH_BASE_Y - 40);
        ctx.rotate((p * 24 + Math.sin(tt * 16) * 2 * p) * Math.PI / 180);
        ctx.scale(-1, 1);                            // patrzy w lewo, na palacza i operatora
        ctx.drawImage(sprite(key, S), -205 * S, -590 * S, a.w * S, a.h * S);
        ctx.restore();
      }
    }
    for (const m of machines) {
      if (m.boss < 0 || m.boss > BOSS_TIME) continue;
      const tt = m.boss;
      const p = tt < 0.25 ? easeOut(tt / 0.25) : tt > BOSS_TIME - 0.3 ? 1 - easeOut((tt - BOSS_TIME + 0.3) / 0.3) : 1;
      const wob = p * Math.sin(tt * 14) * 2.5;          // trzęsie się ze złości
      const right = m.bossSide > 0;
      const key = right ? 'postac/kierownik' : 'postac/kierownik_lewo', a = IMG[key];
      ctx.save();
      // stopy schowane za obudową (trochę wyżej, żeby nie wystawały między nóżkami maszyny)
      if (right) ctx.translate(m.x + m.def.body[1] * m.w - 70 + p * 40, MACH_BASE_Y - 40);
      else ctx.translate(m.x + m.def.body[0] * m.w + 70 - p * 40, MACH_BASE_Y - 40);
      ctx.rotate((right ? 1 : -1) * (p * 28 + wob) * Math.PI / 180);
      ctx.drawImage(sprite(key, S), -(right ? 205 : 235) * S, -590 * S, a.w * S, a.h * S);
      ctx.restore();
    }

    if (duet) drawDuet();

    // wąż wisi na ścianie - rysowany ZA maszynami (zwoje mogą chować się za obudową)
    for (const o of obstacles) if (o.def.wall) drawObstacle(o, t);

    for (const m of machines) {
      if (m.x > W + 20 || m.x + m.w < -20) continue;
      const key = 'maszyny/' + m.def.id + (m.running ? '_pracuje' : '_otwarta');
      const jig = m.running ? Math.sin(t * 70 + m.x) * 1.6 : 0;
      draw(key, m.x + jig, MACH_BASE_Y - m.h, MK);
      drawMachineFx(m, t, m.x + jig, MACH_BASE_Y - m.h);
      if (m.smoking !== undefined && Math.floor(t * 5) % 2 === 0) {
        const cx = m.x + m.w / 2, cy = MACH_BASE_Y - m.h - 26;
        ctx.fillStyle = '#f2c230'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(cx, cy - 46); ctx.lineTo(cx + 44, cy + 30); ctx.lineTo(cx - 44, cy + 30); ctx.closePath(); ctx.fill(); ctx.stroke();
        outlined('!', cx, cy + 6, 46, '#1b1714');
      }
      if (m.missed && !m.free) {
        // czerwony, migający znak "PRZESTÓJ" nad maszyną
        const cx = m.x + m.w / 2, cy = MACH_BASE_Y - m.h * 0.62;
        if (Math.floor(t * 4) % 2 === 0) {
          ctx.fillStyle = 'rgba(225,48,43,0.18)'; ctx.fillRect(m.x, MACH_BASE_Y - m.h, m.w, m.h);
        }
        ctx.fillStyle = '#e1302b'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - 120, cy - 34, 240, 68, 8) : ctx.rect(cx - 120, cy - 34, 240, 68);
        ctx.fill(); ctx.stroke();
        outlined('PRZESTÓJ', cx, cy + 2, 38, '#ffffff');
      }
    }

    for (const r of rsps) if (r.x < W + 40 && r.x + r.w > -40) { if (r.wig) drawWigTable(r, t); else drawRsp(r, t); }
    if (vend && vend.x < W + 40 && vend.x + vend.w > -260) drawVend(vend, t);
    if (buda && buda.x < W + 40 && buda.x + buda.w > -40) {
      draw('maszyny/buda', buda.x, MACH_BASE_Y - buda.h, MK);
      if (buda.check && !buda.done) {              // buda z kontrolą: bez krzesła, nad budą miga napis
        if (!buda.done && Math.floor(t * 3) % 2) outlined('KONTROLA SOCZEWKI', buda.x + buda.w / 2, MACH_BASE_Y - buda.h - 30, 34, '#7fd3ff');
      }
    }
    if (szl && szl.x < W + 60 && szl.x + szl.w > -60) drawSzl(szl, t);
    if (palacz) drawPalacz(palacz, t);
    drawCrossFloor(t);
    // rozlane chłodziwo na podłodze
    for (const pd of puddles) {
      if (pd.x > W + 20 || pd.x + pd.w < -20) continue;
      const cx = pd.x + pd.w / 2, cy = FEET_Y - 2;
      ctx.fillStyle = 'rgba(248,249,250,0.9)'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;   // chłodziwo: białe jak mleko
      ctx.beginPath(); ctx.ellipse(cx, cy, pd.w / 2, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(190,205,215,0.8)';
      ctx.beginPath(); ctx.ellipse(cx - pd.w * 0.18, cy - 6, pd.w * 0.12, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + pd.w * 0.2, cy + 4, pd.w * 0.06, 3, 0, 0, Math.PI * 2); ctx.fill();
      if (!pd.used) outlined('CHŁODZIWO!', cx, cy - 40 + Math.sin(t * 5 + pd.ph) * 4, 26, '#ffffff');
    }
    drawKlimaBack(t);
    // pora dnia: rano ciepło, po południu pomarańczowo, nocą granatowo
    const tint = dayTint();
    if (tint[3] > 0.004) { ctx.fillStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},${tint[3]})`; ctx.fillRect(0, 0, W, H); }
    if (nightA > 0.005) {
      ctx.fillStyle = `rgba(10,14,40,${nightA})`; ctx.fillRect(0, 0, W, H);
      // plama światła z jedynej działającej lampy nad operatorem
      const gr = ctx.createRadialGradient(P.x + 80, FEET_Y - 120, 40, P.x + 80, FEET_Y - 120, 420);
      gr.addColorStop(0, `rgba(255,236,170,${nightA * 0.35})`); gr.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    if (nightHall > 0.01) drawNightHall(t);
    // awaria prądu: ciemno, świecą tylko przeszkody (poświata) i okienka maszyn
    const pdk = powerDark();
    if (pdk > 0.01) {
      ctx.fillStyle = `rgba(4,5,10,${pdk})`; ctx.fillRect(0, 0, W, H);
      for (const m of machines) {
        if (m.x > W || m.x + m.w < 0) continue;
        const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w, top = MACH_BASE_Y - m.h * 0.86, bot = MACH_BASE_Y - m.h * 0.2;
        ctx.strokeStyle = m.running ? `rgba(76,195,90,${pdk})` : `rgba(255,214,64,${pdk * (0.7 + 0.3 * Math.sin(t * 8))})`;
        ctx.lineWidth = 6; ctx.setLineDash([18, 12]); ctx.strokeRect(z0, top, z1 - z0, bot - top); ctx.setLineDash([]);
      }
      if (power && power.t < POWER_TIME && Math.floor(t * 3) % 2 === 0) outlined('AWARIA PRĄDU!', W / 2, 250, 54, '#e1302b');
      // czerwona lampka awaryjna
      ctx.fillStyle = `rgba(255,40,30,${0.5 + 0.5 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.arc(W / 2, 40, 16, 0, Math.PI * 2); ctx.fill();
    }
    for (const o of obstacles) if (!o.def.wall) drawObstacle(o, t);

    // Karczer i materac na podłodze
    for (const sp of specials) {
      if (sp.x > W + 40 || sp.x + sp.w < -40) continue;
      const y = FEET_Y + 6 - sp.h;
      if (!sp.done) {
        const g = glow(sp.key, sp.k || S);
        ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 5);
        ctx.drawImage(g, sp.x - GLOW_PAD, y - GLOW_PAD, g.width / Q * (sp.kx || 1), g.height / Q);
        ctx.globalAlpha = 1;
      }
      { const a = IMG[sp.key], k = sp.k || S; ctx.drawImage(sprite(sp.key, k), sp.x, y, a.w * k * (sp.kx || 1), a.h * k); }
      if (sp.kind === 'myje' && pauseT > 0 && pauseKind === 'myje') {
        // wąż od myjki do pistoletu
        const ox = sp.x + 246 * (sp.k || S), oy = y + 232 * (sp.k || S), hx = P.x + (8 - 205) * S, hy = P.y + (600 - 574) * S - 4;
        ctx.lineCap = 'round';
        for (const [c, lw] of [['#1b1714', 16], ['#2b2b2b', 8]]) {
          ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(ox, oy);
          ctx.bezierCurveTo(ox + 40, oy + 40, hx - 40, hy + 10, hx, hy); ctx.stroke();
        }
      }
    }

    // fanty u góry (do złapania w skoku) - poświata i bujanie
    for (const it of items) {
      const by = Math.sin(t * 4 + it.ph) * 10, g = glow(it.key, ITEM_S);
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 6 + it.ph);
      ctx.drawImage(g, it.x - GLOW_PAD, ITEM_Y + by - GLOW_PAD, g.width / Q, g.height / Q);
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(it.x + it.w / 2, ITEM_Y + by + it.h / 2); ctx.rotate(Math.sin(t * 3 + it.ph) * 0.12);
      ctx.drawImage(sprite(it.key, ITEM_S), -it.w / 2, -it.h / 2, it.w, it.h);
      ctx.restore();
    }

    for (const sw of sandwiches) {
      const by = Math.sin(t * 4 + sw.ph) * 10, g = glow(sw.key || 'ui/kanapka', ITEM_S);
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 6 + sw.ph);
      ctx.drawImage(g, sw.x - GLOW_PAD, sw.y + by - GLOW_PAD, g.width / Q, g.height / Q); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(sw.x + sw.w / 2, sw.y + by + sw.h / 2); ctx.rotate(Math.sin(t * 3 + sw.ph) * 0.15);
      ctx.drawImage(sprite(sw.key || 'ui/kanapka', ITEM_S), -sw.w / 2, -sw.h / 2, sw.w, sw.h); ctx.restore();
    }
    for (const b of bottles) {
      const by = Math.sin(t * 4 + b.ph) * 10, g = glow('ui/woda', ITEM_S);
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 6 + b.ph);
      ctx.drawImage(g, b.x - GLOW_PAD, b.y + by - GLOW_PAD, g.width / Q, g.height / Q); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(b.x + b.w / 2, b.y + by + b.h / 2); ctx.rotate(Math.sin(t * 3 + b.ph) * 0.15);
      ctx.drawImage(sprite('ui/woda', ITEM_S), -b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    if (nvgItem) {
      const b = nvgItem, by = Math.sin(t * 4 + b.ph) * 10, g = glow('ui/nvg', ITEM_S, 'rgba(90, 255, 80, 1)');
      ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 6 + b.ph);
      ctx.drawImage(g, b.x - GLOW_PAD, b.y + by - GLOW_PAD, g.width / Q, g.height / Q); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(b.x + b.w / 2, b.y + by + b.h / 2); ctx.rotate(Math.sin(t * 3 + b.ph) * 0.15);
      ctx.drawImage(sprite('ui/nvg', ITEM_S), -b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    if (nvgFly) {
      const f = nvgFly, a = IMG['ui/nvg'], w = a.w * ITEM_S, h = a.h * ITEM_S;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.drawImage(sprite('ui/nvg', ITEM_S), -w / 2, -h / 2, w, h); ctx.restore();
    }
    for (const d of donuts) {
      ctx.save(); ctx.translate(d.x + d.w / 2, d.y + d.h / 2 + Math.sin(t * 4 + d.ph) * 8); ctx.rotate(Math.sin(d.rot) * 0.3);
      ctx.drawImage(sprite(d.key || TREAT, ITEM_S), -d.w / 2, -d.h / 2, d.w, d.h); ctx.restore();
    }
    if (env) {
      const by = Math.sin(t * 3) * 12, g = glow('ui/koperta', ITEM_S);
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 7);
      ctx.drawImage(g, env.x - GLOW_PAD, env.y + by - GLOW_PAD, g.width / Q, g.height / Q); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(env.x + env.w / 2, env.y + by + env.h / 2); ctx.rotate(Math.sin(t * 2.5) * 0.15);
      ctx.drawImage(sprite('ui/koperta', ITEM_S), -env.w / 2, -env.h / 2, env.w, env.h); ctx.restore();
    }
    // Mietek z drugiej zmiany
    if (mietek) {
      const M = mietek, mk = M.air ? 'postac/kolega_skacze' : 'postac/kolega_' + runKey(M.anim);
      const lf = Math.min(1, (FEET_Y - M.y) / 260);
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(M.x + 20, FEET_Y + 4, 62 * (1 - lf * 0.5), 10 * (1 - lf * 0.5), 0, 0, Math.PI * 2); ctx.fill();
      const mox = M.x - 205 * S, moy = M.y - 574 * S, mj = mietekRig(M, t);
      const mh = mj ? drawRig(mj, mox, moy, S, RIG_KOLEGA) : (draw(mk, mox, moy, S), null);
      if (MIETEK_HAT) { const hd = mh || HEADS[mk.replace('postac/kolega_', '')] || HEADS.stoi;
        ctx.save(); ctx.translate(mox + hd[0] * S, moy + hd[1] * S); ctx.rotate(hd[2] * Math.PI / 180);
        ctx.drawImage(sprite(MIETEK_HAT, S), -130 * S, -190 * S, 260 * S, 260 * S); ctx.restore(); }
      if (M.t < 2.6) {          // wbiega z okrzykiem
        const sx = Math.max(220, Math.min(W - 220, M.x + 10)), sc = 1 + Math.max(0, 0.3 - M.t) * 1.5;
        outlined('MAM POLER W ŻYŁACH!', sx, M.y - 400, 36 * sc, '#ffffff');
        outlined('MIETEK', M.x + 10, M.y - 350, 28, '#7fb3ff');
      }
    }

    if (prez) drawPrez(t);
    if (santa) drawSanta();
    // audytor ISO chodzi krok za operatorem
    if (audit) {
      const el = audit.t, walk = Math.abs(Math.sin(el * 9)) * -6, spot = P.x - 250;
      let ax = spot, flip = false;
      if (el < 1.2) ax = lerpN(-220, spot, el / 1.2);
      else if (el > AUDIT_TIME) { ax = lerpN(spot, -260, (el - AUDIT_TIME) / 1.2); flip = true; }
      drawFigure('postac/audytor', ax, FEET_Y, flip, pauseT > 0 ? 0 : walk, pauseT > 0 ? undefined : el / 0.7);
      if (el > 1.2 && el < AUDIT_TIME && Math.floor(el * 1.5) % 4 === 0) outlined('*notuje*', ax + 40, FEET_Y - 345, 24, '#d8d4cc');
    }

    drawCrossNpcs(t, false);
    const sleeping = state === 'play' && pauseT > 0 && pauseKind === 'spi';
    // cień operatora
    const lift = Math.min(1, (FEET_Y - P.y) / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); if (!sleeping) ctx.ellipse(P.x + 20, FEET_Y + 4, 62 * (1 - lift * 0.5), 10 * (1 - lift * 0.5), 0, 0, Math.PI * 2); ctx.fill();

    if (mirr) drawMirrorObj(t);
    // operator
    let key;
    if (state === 'start' || state === 'menu') key = 'stoi';
    else if (state === 'dying' || state === 'over') key = 'skacze';
    else if (pauseT > 0 && pauseKind === 'final') key = fin && (fin.walk || fin.flee) ? runKey(P.anim) : 'stoi';
    else if (pauseT > 0 && (pauseKind === 'spodnie' || pauseKind === 'foto' || pauseKind === 'medal' || pauseKind === 'fajrant' || pauseKind === 'oplatek' || pauseKind === 'rsp' || pauseKind === 'automat')) key = 'stoi';
    else if (pauseT > 0) key = pauseKind === 'myje' ? 'myje' : pauseKind === 'spi' ? 'spi'
      : (pauseKind === 'kawa' && PAUSE - pauseT > 1.05) ? 'stoi' : pauseKind === 'kawa' ? 'pije' : 'pali';
    else if (P.air) key = P.vy < -JUMP_V * 0.35 ? 'skacze_w' : P.vy > JUMP_V * 0.35 ? 'skacze_o' : 'skacze';   // wybicie, szczyt, opadanie
    else if (P.doze > 0) key = 'stoi';
    else if (state === 'play' && ((holdStop && crossHoldMode()) || bumpT > 0)) key = 'stoi';
    else if (state === 'play' && P.sq > 0.04) key = 'laduje';         // przysiad po lądowaniu
    else key = runKey(P.anim);
    const slipPose = state === 'play' && !P.air && pauseT <= 0 && P.slide <= 0 && P.doze <= 0 && (P.slipA > 0 || P.skid > 60);
    if (slipPose) key = 'skacze';     // poślizg: ręce w górę, przerażona mina
    const sliding = state === 'play' && P.slide > 0 && !P.air && pauseT <= 0;
    if (sliding) key = 'biegnie';
    const pose = key; key = dressed(PK() + key);
    const blink = P.inv > 0 && pauseT <= 0 && Math.floor(P.inv * 12) % 2 === 0;
    if (!blink || state !== 'play') {
      const bobY = 0;      // podskok biodra jest już w klatkach biegu
      // kierownik przechodzi ZA operatorem, żeby klepnąć go po plecach
      if (pauseT > 0 && pauseKind === 'medal') drawBossMedal(t, true);
      let ox, oy;
      if (pose === 'spi') { const sl = sleepPos(); ox = sl.x; oy = sl.y + (RIG_ON && rigOk() ? 0 : Math.sin(t * 3.7) * 2); }
      else { ox = P.x - 205 * S; oy = P.y - 574 * S + bobY; }
      if (slipPose) oy += 74 * S;      // poza skoku postawiona na podłodze
      // przysiad po lądowaniu / rozciągnięcie przy wybiciu (squash & stretch)
      let sqy = 1;
      if (state === 'play' && pauseT <= 0 && pose !== 'spi') {
        if (P.sq > 0 && !P.air) sqy = 1 - 0.06 * (P.sq / 0.16);
        else if (P.air) sqy = 1 + Math.max(0.07 * (P.st / 0.16), Math.min(0.04, Math.abs(P.vy) / JUMP_V * 0.04));
      }
      const squash = Math.abs(sqy - 1) > 0.003;
      if (squash) { ctx.save(); ctx.translate(P.x, P.y); ctx.scale(2 - sqy, sqy); ctx.translate(-P.x, -P.y); }
      const tilt = (slipT > 0 || P.skid > 60) && !P.air && pauseT <= 0 && state === 'play' && !sliding;
      if (tilt) { ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(slipPose ? -0.3 + Math.sin(t * 19) * 0.09 : -0.16 + Math.sin(t * 14) * 0.04); ctx.translate(-P.x, -P.y); }
      if (slipPose) {                  // smugi spod klapek i kropelki potu
        ctx.strokeStyle = 'rgba(27,23,20,0.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const yy = FEET_Y - 6 - i * 9, l = 60 + ((t * 300 + i * 40) % 50); ctx.beginPath(); ctx.moveTo(P.x - 40 - i * 8, yy); ctx.lineTo(P.x - 40 - i * 8 - l, yy); ctx.stroke(); }
        for (let i = 0; i < 2; i++) { const ph = (t * 2.5 + i * 0.5) % 1;
          ctx.fillStyle = '#9fd6f2'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(P.x + 70 + i * 40 + ph * 30, P.y - 330 + ph * 40, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      }
      if (sliding) {        // ślizg: leży na plecach, nogami do przodu
        const k = Math.min(1, (SLIDE_TIME - P.slide) / 0.08, P.slide / 0.08);
        ctx.save(); ctx.translate(P.x + 30, P.y - 30 * k); ctx.rotate(-1.2 * k); ctx.translate(-(P.x + 30), -P.y); oy -= bobY;
      }
      if (state === 'play' && pauseT <= 0 && RUN.includes(pose) && !sliding) drawSpeedLines(ox, oy, t);
      const flee = fin && fin.flee;    // finał: ucieka przed robotami w drugą stronę
      if (flee) { ctx.save(); ctx.translate(P.x, 0); ctx.scale(-1, 1); ctx.translate(-P.x, 0); }
      const rj = rigPose(pose, t, sliding), rp = rj ? 'rig' : pose;     // animacja szkieletowa (albo obrazek pozy specjalnej)
      if (rj) { drawRig(rj, ox, oy, S); R.lastJ = rj; R.lastO = [ox, oy]; } else { draw(key, ox, oy, S); R.lastJ = null; }
      drawBlink(rp, ox, oy, S, t);
      drawHat(rp, ox, oy, S);
      if (nvgT > 0) drawHeadItem('ui/glowa_nvg', rp, ox, oy, S);
      drawChest(rp, ox, oy, S);
      if (hasMedal) drawMedal(MEDAL[rp] || MEDAL.stoi, ox, oy);
      if (flee) ctx.restore();
      if (tilt || sliding) ctx.restore();
      if (squash) ctx.restore();
      if (djT > 0 && P.air && !P.dj && state === 'play') {     // podpowiedź: można skoczyć drugi raz
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 12); outlined('↑↑', P.x + 10, P.y - 300, 34, '#7fd3ff'); ctx.globalAlpha = 1;
      }
      if (pauseT > 0 && pauseKind === 'medal') drawBossMedal(t, false);
      if (pauseT > 0 && pauseKind === 'foto') drawPhotographer(t);
      if (pauseT > 0 && pauseKind === 'oplatek') drawOplatek(t);
      if (pauseT > 0 && pauseKind === 'spodnie') drawChange(t);
      if (pauseT > 0 && pauseKind === 'final') drawFinal(t);
    }

    drawCrossNpcs(t, true);
    drawCrossUi(t);
    // przednie słupki taśmy (bliżej kamery niż operator)
    for (const o of obstacles) if (o.def.tape) drawTapeFront(o);
    if (lens) drawLens(t);
    // woda z Karczera
    ctx.fillStyle = '#bfe3f2'; ctx.strokeStyle = '#3d7fa8'; ctx.lineWidth = 2;
    for (const w of water) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }

    // dym z papierosa
    for (const s of smoke) {
      ctx.globalAlpha = 0.55 * Math.max(0, 1 - s.t / s.life);
      ctx.fillStyle = s.dark ? '#8f8a84' : '#d9d6d0'; ctx.strokeStyle = s.dark ? '#5c5853' : '#8d8983'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // wyrzucony kubek
    for (const f of flying) {
      const a = IMG[f.key];
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.drawImage(sprite(f.key, ITEM_S), -a.w * ITEM_S / 2, -a.h * ITEM_S / 2, a.w * ITEM_S, a.h * ITEM_S);
      ctx.restore();
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      if (p.spark) {                    // iskra: czteroramienna gwiazdka
        const r = p.r * (1 - 0.5 * p.t / p.life), q = r * 0.28, an = p.t * 9;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(an); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(q, -q); ctx.lineTo(r, 0); ctx.lineTo(q, q); ctx.lineTo(0, r); ctx.lineTo(-q, q); ctx.lineTo(-r, 0); ctx.lineTo(-q, -q); ctx.closePath(); ctx.fill();
        ctx.restore(); continue;
      }
      ctx.fillStyle = p.c; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const tx of texts) {
      ctx.globalAlpha = Math.max(0, 1 - tx.t / (tx.lock ? 2.2 : 1.2));
      outlined(tx.str, tx.x, tx.y, 40, tx.color);
    }
    ctx.globalAlpha = 1;
  }

  // soczewka z maszyny: duża, pulsująca poświata, promienie, ślad i napis ŁAP!
  function drawLens(t) {
    const L = lens, a = IMG['ui/soczewka_pelna'], pul = 0.5 + 0.5 * Math.sin(t * 12), R0 = 125 + pul * 40;
    (L.trail || []).forEach((q, i, arr) => {
      ctx.globalAlpha = 0.12 + 0.35 * i / arr.length; ctx.fillStyle = '#bfe8ff';
      ctx.beginPath(); ctx.arc(q[0], q[1], 8 + 14 * i / arr.length, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    const gr = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, R0);
    const G2 = L.gold ? '242,194,48' : '127,211,255';
    gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.4, 'rgba(' + G2 + ',0.8)'); gr.addColorStop(1, 'rgba(' + G2 + ',0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(L.x, L.y, R0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(t * 1.8); ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(0, R0 * 1.35); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    const k = 0.62, g = glow('ui/soczewka_pelna', k, L.gold ? 'rgba(255, 190, 30, 1)' : undefined);
    for (let i = 0; i < 3; i++) ctx.drawImage(g, L.x - a.w * k / 2 - GLOW_PAD, L.y - a.h * k / 2 - GLOW_PAD, g.width / Q, g.height / Q);
    ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.rot);
    ctx.drawImage(L.gold ? goldLens(k) : sprite('ui/soczewka_pelna', k), -a.w * k / 2, -a.h * k / 2, a.w * k, a.h * k); ctx.restore();
    if (Math.floor(t * 6) % 2 === 0) outlined(L.gold ? 'ZŁOTA! ŁAP!' : 'ŁAP!', L.x, L.y - 78, 34, L.gold ? '#f2c230' : '#7fd3ff');
  }
  // wizytacja prezesa: delegacja idzie korytarzem za operatorem
  function drawPrez(t) {
    const el = prez.t, k = S * 0.9, fy = MACH_BASE_Y + 34;
    const enter = Math.min(1, el / 1.6), leave = Math.max(0, (el - PREZ_TIME) / 1.6);
    const base = lerpN(-700, P.x + 140, enter) + leave * 1500;
    const crew = [['postac/audytor', -330], ['postac/kierownik', -170], ['postac/prezes', 0]];
    for (const [key, off] of crew) {
      const a = IMG[key], bob = pauseT > 0 ? 0 : Math.abs(Math.sin(el * 8 + off)) * -5, nm = key.slice(7);
      if (npcData(nm)) drawNpc(nm, base + off, fy, k, false, (el * 8 + off) / (2 * Math.PI), pauseT > 0 || (enter >= 1 && !leave) ? 0 : 1);
      else ctx.drawImage(sprite(key, k), base + off - 205 * k, fy - 590 * k + bob, a.w * k, a.h * k);
    }
    if (el > 2 && el < PREZ_TIME && Math.floor(el / 2.5) % 2 === 1)
      outlined(prez.bad ? '*marszczy brwi*' : '*kiwa głową*', base + 30, fy - 330, 24, prez.bad ? '#ff9a8a' : '#d8d4cc');
  }

  // ------------------------------------------------------------ maszyny żyją (współrzędne z maszyny/generuj.py, w jednostkach SVG)
  // win: komora (x, y, szer., wys.), wheel: tarcza (x, y, r), lens: soczewka pod wrzecionem, lamp: kolumna sygnalizacyjna, scr: ekran
  const MFX = {
    slp120: { win: [270, 230, 220, 180], wheel: [362, 342, 100], lens: [398, 346], lamp: [585, 10], scr: [665, 305, 95, 90] },
    spm140: { win: [160, 185, 340, 240], wheel: [362, 334, 135], lens: [438, 340], lamp: [690, 20], scr: [520, 210, 130, 110] },
    sm80:   { win: [300, 260, 150, 140], wheel: [363, 347, 80],  lens: [387, 350], lamp: [560, 10], scr: [482, 262, 106, 76] },
  };
  const GCODE = ['G00 X0 Z5', 'M03 S2400', 'M08 POLER', 'G01 Z-0.2', 'G02 X12 R30', 'G01 X-12', 'G04 P2.0', 'N120 R42.7', 'G01 Z0.3', 'T03 D03', 'G03 X8 R25', 'M05', 'M30 OK'];
  function lampGlow(x, y, rgb, a, r) {
    r = r || 46;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, 4, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function drawMachineFx(m, t, mx, my) {
    const f = MFX[m.def.id]; if (!f) return;
    ctx.save(); ctx.translate(mx, my); ctx.scale(MK, MK);
    const [lx0, ly0] = f.lamp;
    if (m.running) {
      const mt = m.t || 0;
      // komora: wirująca tarcza za szybą i bryzgi poleru spod wrzeciona
      const [wx, wy, ww, wh] = f.win, [cx, cy, r] = f.wheel, [lx, ly] = f.lens, a0 = mt * 13;
      ctx.save(); ctx.beginPath(); ctx.rect(wx + 10, wy + 10, ww - 20, wh - 20); ctx.clip();
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.32; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, cy, r * (0.5 + i * 0.17), a0 + i * 2.1, a0 + i * 2.1 + 1.0); ctx.stroke(); }
      ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(cx, cy, r * (0.68 + i * 0.2), a0 * 1.1 + i * 3 + 1, a0 * 1.1 + i * 3 + 1.7); ctx.stroke(); }
      ctx.globalAlpha = 0.95; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7fa6c4'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        const ph = (mt * 1.9 + i / 16) % 1, an = -Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.6, v = 150 + (i % 4) * 35;
        const px = lx + Math.cos(an) * v * ph, py = ly - 8 + Math.sin(an) * v * ph + 300 * ph * ph, rr = 6 * (1 - ph) + 1.5;
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      // zielona lampa pulsuje
      lampGlow(lx0, ly0 + 80, '76,195,90', 0.55 + 0.3 * Math.sin(t * 6 + mt), 58);
      // ekran: przewijany kod CNC i pasek postępu
      const [sx, sy, sw, sh] = f.scr, ix = sx + 8, iy = sy + 8, iw = sw - 16, ih = sh - 16, lh = 13;
      ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
      ctx.fillStyle = '#0c1a26'; ctx.fillRect(ix, iy, iw, ih);
      ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      if (m.gs === undefined) m.gs = Math.floor(Math.random() * GCODE.length);
      const sc = mt * 20, n0 = Math.floor(sc / lh), off = sc % lh;
      for (let k = 0; k < Math.ceil(ih / lh) + 1; k++) {
        ctx.fillStyle = k === 1 ? '#f2c230' : '#3dff6a';
        ctx.fillText(GCODE[(n0 + k + m.gs) % GCODE.length], ix + 3, iy + 15 + k * lh - off);
      }
      ctx.fillStyle = '#0c1a26'; ctx.fillRect(ix, iy, iw, 14); ctx.fillRect(ix, iy + ih - 11, iw, 11);
      ctx.fillStyle = '#3dff6a'; ctx.fillText('PRACA', ix + 3, iy + 2);
      if (Math.floor(t * 2) % 2) { ctx.beginPath(); ctx.arc(ix + iw - 7, iy + 7, 3.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#26384a'; ctx.fillRect(ix + 3, iy + ih - 8, iw - 6, 5);
      ctx.fillStyle = '#4cc35a'; ctx.fillRect(ix + 3, iy + ih - 8, (iw - 6) * ((mt * 0.16) % 1), 5);
      ctx.restore();
    } else if (m.missed && !m.free) lampGlow(lx0, ly0 + 16, '225,48,43', Math.floor(t * 4) % 2 ? 0.75 : 0.2, 58);   // czerwona: przestój
    else lampGlow(lx0, ly0 + 48, '242,194,48', 0.35 + 0.35 * Math.sin(t * 7 + m.x * 0.01), 50);          // żółta: czeka na operatora
    ctx.restore();
  }


  // RSP 20: wrzeciona kręcą się po zatrzymaniu, lampki przy stanowiskach, kółko do stuknięcia
  function drawRsp(r, t) {
    const top = MACH_BASE_Y - r.h;
    draw('maszyny/rsp20', r.x, top, MK);
    ctx.save(); ctx.translate(r.x, top); ctx.scale(MK, MK);
    for (let i = 0; i < 3; i++) {
      const x = RSP_SPX[i], on = r.spin[i] >= 0, a = on ? (t - r.spin[i]) : 0;
      // lampka przy stanowisku: zielona = pracuje, żółta miga = tu się zatrzymasz
      const next = !r.done && i === r.stop;
      ctx.fillStyle = on ? '#4cc35a' : next && Math.floor(t * 4) % 2 ? '#f2c230' : '#2b2b2b';
      ctx.fillRect(x - 64, 304, 30, 20);
      if (on) lampGlow(x - 49, 314, '76,195,90', 0.6, 36); else if (next) lampGlow(x - 49, 314, '242,194,48', 0.45, 32);
      if (!on) continue;
      // kolumna wrzeciona: przesuwające się pasy = obroty
      ctx.save(); ctx.beginPath(); ctx.rect(x - 23, 123, 46, 114); ctx.clip();
      ctx.fillStyle = 'rgba(27,23,20,0.28)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x - 23 + ((a * 260 + k * 34) % 102) - 28, 123, 9, 114);
      ctx.restore();
      // poler pod kopułą
      ctx.save(); ctx.beginPath(); ctx.rect(x - 70, 182, 140, 114); ctx.clip();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7fa6c4'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 12; k++) {
        const ph = (a * 2.2 + k / 12) % 1, an = -Math.PI / 2 + (((k * 0.618) % 1) - 0.5) * 2.8, v = 110 + (k % 3) * 25;
        const px = x + Math.cos(an) * v * ph, py = 256 + Math.sin(an) * v * ph + 220 * ph * ph;
        ctx.beginPath(); ctx.arc(px, py, 5 * (1 - ph) + 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    // ekran: postęp całej maszyny
    ctx.fillStyle = '#0c1a26'; ctx.fillRect(812, 32, 156, 100);
    ctx.font = 'bold 18px "Courier New", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#3dff6a';
    ctx.fillText(r.done ? 'PRACA 3/3' : 'WRZECIONO ' + Math.min(3, r.stop + 1), 822, 42);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = r.spin[i] >= 0 ? '#4cc35a' : '#26384a'; ctx.fillRect(822 + i * 48, 100, 40, 20); }
    ctx.restore();
    // czeka na stuknięcia: pulsujące kółko nad następnym wrzecionem i napis nad maszyną
    if (pauseT > 0 && pauseKind === 'rsp' && rspCur === r && r.stop < 3) {
      const cx = r.x + RSP_SPX[r.stop] * MK, cy = top + 236 * MK, pu = 0.5 + 0.5 * Math.sin(t * 12);
      ctx.lineWidth = 7; ctx.strokeStyle = '#1b1714';
      ctx.beginPath(); ctx.arc(cx, cy, 34 + pu * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#4cc35a';
      ctx.beginPath(); ctx.arc(cx, cy, 34 + pu * 8, 0, Math.PI * 2); ctx.stroke();
      outlined('STUKNIJ ' + (3 - r.stop) + '×', r.x + r.w / 2, top - 40, 46, '#4cc35a');
    }
  }
  // ------------------------------------------------------------ święta
  // zima: śnieg za oknami hali (okna w kafelku ściany)
  function drawSnow(t) {
    for (let i = 0; i < 2; i++) {
      const bx = Math.floor(wallX + i * W) - i * 0.5;
      for (const [wx, wy, ww, wh] of WINDOWS) {
        const x0 = bx + wx + 10, y0 = wy + 10, w = ww - 20, h = wh - 20;
        if (x0 > W || x0 + w < 0) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
        ctx.fillStyle = 'rgba(225,235,248,0.28)'; ctx.fillRect(x0, y0, w, h);
        // zaspa na parapecie za szybą
        ctx.fillStyle = '#f7fbff'; ctx.beginPath(); ctx.moveTo(x0, y0 + h);
        for (let k = 0; k <= 6; k++) ctx.lineTo(x0 + k * w / 6, y0 + h - 18 - 8 * Math.sin(k * 1.7 + wx));
        ctx.lineTo(x0 + w, y0 + h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let k = 0; k < 26; k++) {
          const sp = 26 + (k % 5) * 9, fx = x0 + ((k * 61 + wx) % w) + Math.sin(t * 1.3 + k) * 10, fy = y0 + ((t * sp + k * 37) % (h + 10)) - 5;
          ctx.beginPath(); ctx.arc(fx, fy, 2 + (k % 3), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // szczebliny z powrotem na wierzch
        ctx.strokeStyle = '#6d7177'; ctx.lineWidth = 7; ctx.beginPath();
        const pw = w / 4, ph = h / 3;
        for (let c = 1; c < 4; c++) { ctx.moveTo(x0 + c * pw, y0); ctx.lineTo(x0 + c * pw, y0 + h); }
        for (let r = 1; r < 3; r++) { ctx.moveTo(x0, y0 + r * ph); ctx.lineTo(x0 + w, y0 + r * ph); }
        ctx.stroke();
      }
    }
  }
  // choinka na hali (na lamperii, między zegarem a drugim oknem)
  function drawTree(t) {
    for (let i = 0; i < 2; i++) {
      const x = Math.floor(wallX + i * W) - i * 0.5 + 900, base = 742;
      if (x < -200 || x > W + 200) continue;
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
      ctx.fillStyle = '#6b4a33'; ctx.fillRect(x - 14, base - 40, 28, 40); ctx.strokeRect(x - 14, base - 40, 28, 40);
      const tiers = [[base - 30, 120, 110], [base - 110, 96, 100], [base - 185, 72, 90]];
      for (const [y, hw, h] of tiers) {
        ctx.fillStyle = '#2f7a3a'; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + hw, y); ctx.lineTo(x - hw, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // łańcuch i bombki
      ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3;
      for (const [y, hw] of [[base - 60, 90], [base - 140, 66], [base - 215, 40]]) { ctx.beginPath(); ctx.moveTo(x - hw, y); ctx.quadraticCurveTo(x, y + 22, x + hw, y - 8); ctx.stroke(); }
      const balls = [[-70, -45], [50, -50], [-10, -80], [-45, -125], [40, -130], [5, -165], [-20, -210], [25, -235], [80, -40], [-90, -40]];
      balls.forEach(([dx, dy], k) => {
        const on = Math.floor(t * 2.5 + k * 0.7) % 3 !== 0, c = ['#e1302b', '#4aa8ff', '#f2c230', '#e35bd8'][k % 4];
        if (on) lampGlow(x + dx, base + dy, c === '#e1302b' ? '225,48,43' : c === '#4aa8ff' ? '74,168,255' : c === '#f2c230' ? '242,194,48' : '227,91,216', 0.5, 22);
        ctx.fillStyle = c; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x + dx, base + dy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      // gwiazda na czubku
      const sy = base - 300, R = 20 + Math.sin(t * 4) * 2;
      lampGlow(x, sy, '255,220,90', 0.6, 50);
      ctx.fillStyle = '#f2c230'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.45 : R; ctx.lineTo(x + Math.cos(an) * rr, sy + Math.sin(an) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // prezenty pod choinką
      const a = IMG['ui/prezent'];
      if (a) { draw('ui/prezent', x - 120, base - a.h * 0.32, 0.32); draw('ui/prezent', x + 50, base - a.h * 0.26, 0.26); }
    }
  }
  // Wigilia zakładowa: prezes przychodzi z opłatkiem
  function drawOplatek(t) {
    const el = DUR.oplatek - pauseT, enter = easeOut(el / 1.2), leave = Math.max(0, (0.9 - pauseT) / 0.9);
    const x = lerpN(W + 220, P.x + 270, enter) + leave * 1300, walk = (el < 1.2 || leave > 0) ? Math.abs(Math.sin(el * 9)) * -6 : 0;
    drawFigure('postac/prezes', x, FEET_Y, true, walk, walk ? el / 0.7 : undefined);
    const wafer = (cx, cy, w, h, rot) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.fillStyle = '#fbf6e6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = '#d9cfb4'; ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
      ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) * 0.22, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    };
    if (el > 1.0 && el < 2.6) wafer(lerpN(x - 80, (x + P.x) / 2, (el - 1.0) / 1.2), P.y - 190, 76, 50, 0.08);
    if (el >= 2.6 && leave <= 0) { wafer(P.x + 70, P.y - 180, 40, 50, -0.15); wafer(x - 80, P.y - 180, 40, 50, 0.15); }
    if (el > 0.5 && el < 2.8) outlined('WESOŁYCH ŚWIĄT!', Math.min(W - 220, x), FEET_Y - 420, 36, '#f2c230');
    if (el > 2.8 && leave <= 0) outlined(female ? 'NAWZAJEM, PANIE PREZESIE!' : 'WZAJEMNIE, PANIE PREZESIE!', P.x + 60, P.y - 420, 30, '#ffffff');
    if (el > 2.6) for (let k = 0; k < 18; k++) {          // płatki śniegu sypią się z góry
      const fx = (k * 97 + 40) % W + Math.sin(t * 1.5 + k) * 20, fy = ((t * (60 + (k % 4) * 15) + k * 53) % (H + 20)) - 10;
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(fx, fy, 3 + (k % 3), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Sylwester: północ na zegarze zmiany - fajerwerki na całym ekranie
  function drawNewYear(t) {
    const a = Math.min(1, nyT / 0.8, (7 - nyT) / 0.4);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(10,12,40,0.35)'; ctx.fillRect(0, 0, W, 520);
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 7; k++) {
      const ph = (t * 0.7 + k * 0.143) % 1, n = Math.floor(t * 0.7 + k * 0.143);
      const cx = 120 + ((n * 389 + k * 211) % (W - 240)), cy = 110 + ((n * 131 + k * 71) % 300), r = 30 + ph * 150;
      const col = ['#f2c230', '#e1302b', '#4cc35a', '#7fd3ff', '#e35bd8', '#ffffff'][(n + k) % 6];
      ctx.strokeStyle = col; ctx.lineWidth = 5 * (1 - ph) + 1; ctx.globalAlpha = Math.max(0, a * (1 - ph));
      for (let q = 0; q < 16; q++) { const an = q * Math.PI / 8; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r * 0.55, cy + Math.sin(an) * r * 0.55 + ph * 20); ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r + ph * 30); ctx.stroke(); }
    }
    ctx.restore();
    ctx.globalAlpha = Math.max(0, a);
    outlined('SZCZĘŚLIWEGO NOWEGO ROKU ' + (DATE.getFullYear() + 1) + '!', W / 2, 250 + Math.sin(t * 3) * 6, 70, '#f2c230');
    outlined('północ na hali: +20', W / 2, 320, 32, '#ffffff');
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------ ekran tytułowy: ożywiony obrazek
  function drawTitleFx(t) {
    // pomarańczowy kogut na SLP 120
    const bx = 246, by = 158, rot = t * 5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of [0, Math.PI]) {
      const an = rot + s, gr = ctx.createRadialGradient(bx, by, 4, bx, by, 240);
      gr.addColorStop(0, 'rgba(255,170,40,0.55)'); gr.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx, by); ctx.arc(bx, by, 240, an - 0.22, an + 0.22); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    lampGlow(bx, by, '255,170,40', 0.75 + 0.25 * Math.sin(t * 20), 34);
    // ekrany maszyn mrugają
    for (const [x, y, w, h, k] of [[528, 288, 70, 48, 0], [1450, 232, 110, 82, 1]]) {
      const a = 0.12 + 0.1 * Math.sin(t * 3 + k * 2) + (Math.sin(t * 23 + k) > 0.92 ? 0.15 : 0);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,200,255,${a})`; ctx.fillRect(x, y, w, h);
      const sl = y + ((t * 40 + k * 20) % h); ctx.fillStyle = 'rgba(180,230,255,0.25)'; ctx.fillRect(x, sl, w, 4); ctx.restore();
    }
    // błysk przesuwający się po napisie na ścianie
    const ph = (t % 5) / 1.4;
    if (ph < 1) {
      ctx.save(); ctx.beginPath(); ctx.rect(470, 40, 630, 120); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      const gx = 380 + ph * 820, gr = ctx.createLinearGradient(gx - 70, 0, gx + 70, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,250,220,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.transform(1, 0, -0.35, 1, 30, 0); ctx.fillRect(gx - 90, 30, 180, 150); ctx.restore();
    }
    // woda z węża (przy myjce)
    ctx.fillStyle = 'rgba(210,236,250,0.9)'; ctx.strokeStyle = '#3d7fa8'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 14; k++) {
      const p = (t * 1.6 + k / 14) % 1, an = -0.5 + ((k * 0.618) % 1) * 0.6, v = 220 + (k % 3) * 50;
      const x = 1000 + Math.cos(an) * v * p, y = 782 + Math.sin(an) * v * p + 260 * p * p;
      if (y > 792) continue;
      ctx.beginPath(); ctx.arc(x, y, 4 * (1 - p) + 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // pył w powietrzu
    for (let k = 0; k < 28; k++) {
      const x = ((k * 211 + t * (8 + k % 5 * 4)) % W), y = 120 + ((k * 137 + Math.sin(t * 0.6 + k) * 30) % 600);
      ctx.fillStyle = `rgba(255,248,225,${0.18 + 0.15 * Math.sin(t * 2 + k)})`; ctx.beginPath(); ctx.arc(x, y, 2 + (k % 3), 0, Math.PI * 2); ctx.fill();
    }
    // wózek z soczewkami przejeżdża co jakiś czas
    const cyc = t % 13;
    if (cyc < 4.5) {
      const a = IMG['przeszkody/wozek_soczewki'], k = 1.26, x = W + 60 - (cyc / 4.5) * (W + a.w * k + 120), y = 800 - a.h * k + Math.abs(Math.sin(t * 22)) * -4;
      draw('przeszkody/wozek_soczewki', x, y, k);
    }
  }
  // święta: girlanda lampek na ścianie
  // majówka / 11 listopada: girlanda biało-czerwonych chorągiewek
  function drawFlags() {
    const off = ((wallX % 240) + 240) % 240 - 240;
    for (let x0 = off; x0 < W + 240; x0 += 240) {
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, 96); ctx.quadraticCurveTo(x0 + 120, 150, x0 + 240, 96); ctx.stroke();
      for (let i = 1; i < 6; i++) {
        const u = i / 6, x = x0 + 240 * u, y = 96 + 2 * u * (1 - u) * 54;
        ctx.lineWidth = 2;
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 14, y + 12); ctx.lineTo(x - 14, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e1302b'; ctx.beginPath(); ctx.moveTo(x - 14, y + 12); ctx.lineTo(x + 14, y + 12); ctx.lineTo(x + 14, y + 24); ctx.lineTo(x - 14, y + 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }
  // Nowy Rok: fajerwerki za oknami hali
  function drawFireworks(t) {
    for (let i = 0; i < 2; i++) {
      const bx = Math.floor(wallX + i * W) - i * 0.5;
      for (const [wx, wy] of [[110, 120], [1010, 120]]) {
        const x0 = bx + wx + 14, y0 = wy + 14, w = 292, h = 192;
        if (x0 > W || x0 + w < 0) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
        ctx.fillStyle = 'rgba(16,20,52,0.55)'; ctx.fillRect(x0, y0, w, h);
        for (let k = 0; k < 3; k++) {
          const ph = (t * 0.6 + k * 0.37 + wx * 0.001) % 1, n = Math.floor(t * 0.6 + k * 0.37 + wx * 0.001);
          const cx = x0 + 40 + ((n * 97 + k * 61 + wx) % (w - 80)), cy = y0 + 50 + ((n * 53 + k * 29) % 80), r = 15 + ph * 70;
          const col = ['#f2c230', '#e1302b', '#4cc35a', '#7fd3ff', '#e35bd8'][(n + k) % 5];
          ctx.globalAlpha = 1 - ph; ctx.strokeStyle = col; ctx.lineWidth = 4;
          for (let a = 0; a < 12; a++) { const an = a * Math.PI / 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r * 0.5, cy + Math.sin(an) * r * 0.5); ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); ctx.stroke(); }
        }
        ctx.restore();
      }
    }
  }
  // Halloween: pajęczyny pod sufitem, dynie na parapetach, nietoperze
  function drawHalloween(t) {
    const off = ((wallX % 520) + 520) % 520 - 520;
    for (let x0 = off; x0 < W + 520; x0 += 520) {
      // pajęczyna w rogu
      ctx.save(); ctx.translate(x0 + 40, 92); ctx.strokeStyle = 'rgba(240,240,240,0.75)'; ctx.lineWidth = 2;
      for (let a = 0; a <= 4; a++) { const an = a * Math.PI / 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * 110, Math.sin(an) * 110); ctx.stroke(); }
      for (let r = 25; r <= 100; r += 25) { ctx.beginPath(); for (let a = 0; a <= 4; a++) { const an = a * Math.PI / 8, rr = r - (a % 2) * 5; if (a) ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); else ctx.moveTo(rr, 0); } ctx.stroke(); }
      ctx.restore();
      // świecąca dynia
      const px = x0 + 300, py = 640, k = 0.42, a = IMG['ui/dynia'];
      const gr = ctx.createRadialGradient(px + a.w * k / 2, py + a.h * k / 2, 10, px + a.w * k / 2, py + a.h * k / 2, 90);
      gr.addColorStop(0, `rgba(255,190,60,${0.45 + 0.15 * Math.sin(t * 9 + x0)})`); gr.addColorStop(1, 'rgba(255,190,60,0)');
      ctx.fillStyle = gr; ctx.fillRect(px - 60, py - 60, a.w * k + 120, a.h * k + 120);
      draw('ui/dynia', px, py, k);
    }
    // nietoperze
    for (let i = 0; i < 4; i++) {
      const x = ((t * (90 + i * 25) + i * 430) % (W + 200)) - 100, y = 170 + i * 45 + Math.sin(t * 3 + i) * 25, f = Math.sin(t * 18 + i) * 10;
      ctx.fillStyle = '#1b1714'; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - 14, y - 10 - f, x - 30, y - 4 - f); ctx.quadraticCurveTo(x - 20, y + 2, x - 14, y + 6); ctx.lineTo(x, y + 4);
      ctx.lineTo(x + 14, y + 6); ctx.quadraticCurveTo(x + 20, y + 2, x + 30, y - 4 - f); ctx.quadraticCurveTo(x + 14, y - 10 - f, x, y); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y + 2, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // wigilia pracownicza: girlandy, bombki i transparent na ścianie hali (znikają po 100 pkt)
  function drawWigDeco(t) {
    ctx.save(); ctx.globalAlpha = wigA;
    const off = ((wallX % 320) + 320) % 320 - 320;
    for (let x0 = off; x0 < W + 320; x0 += 320) {
      const n = Math.round((x0 - wallX) / 320);
      for (const [c, lw] of [['#1b1714', 16], ['#2f7a3a', 11], ['#e1302b', 3]]) {
        ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, 176); ctx.quadraticCurveTo(x0 + 160, 250, x0 + 320, 176); ctx.stroke();
      }
      const bx = x0 + 160, by = 214 + 4 * Math.sin(t * 1.6 + n), col = ['#e1302b', '#f2c230', '#4aa8ff'][((n % 3) + 3) % 3];
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, 212); ctx.lineTo(bx, by + 20); ctx.stroke();
      ctx.fillStyle = col; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(bx, by + 38, 18, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(bx - 6, by + 31, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9a227'; ctx.fillRect(bx - 6, by + 16, 12, 6);
      if (((n % 4) + 4) % 4 === 1) {    // transparent
        const tx = x0 + 160, ty = 300;
        ctx.fillStyle = '#b8202a'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(tx - 190, ty - 34); ctx.lineTo(tx + 190, ty - 34); ctx.lineTo(tx + 172, ty); ctx.lineTo(tx + 190, ty + 34); ctx.lineTo(tx - 190, ty + 34); ctx.lineTo(tx - 172, ty); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.font = 'bold 28px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe9a8';
        ctx.fillText('WIGILIA PRACOWNICZA', tx, ty + 2);
      }
    }
    ctx.restore();
  }
  // stół wigilijny zamiast RSP: obrus, kieliszki, zakąski; kolejne stuknięcia opróżniają stół
  function drawWigTable(r, t) {
    const x = r.x, y = MACH_BASE_Y - WT_H;
    ctx.save(); ctx.strokeStyle = '#1b1714'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = '#6b4226'; ctx.lineWidth = 5;
    for (const lx of [24, WT_W - 44]) { ctx.fillRect(x + lx, y + 40, 20, WT_H - 40); ctx.strokeRect(x + lx, y + 40, 20, WT_H - 40); }
    ctx.fillStyle = '#fbfaf6'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + WT_W, y); ctx.lineTo(x + WT_W + 10, y + 70); ctx.lineTo(x - 10, y + 70); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8202a'; ctx.fillRect(x + WT_W * 0.36, y + 3, WT_W * 0.28, 64);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(27,23,20,0.25)'; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + i * WT_W / 6, y + 6); ctx.lineTo(x + i * WT_W / 6 + 3, y + 68); ctx.stroke(); }
    ctx.strokeStyle = '#1b1714';
    // butelka
    const bx = x + WT_W * 0.82;
    ctx.fillStyle = 'rgba(220,238,250,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx - 16, y + 4); ctx.lineTo(bx - 16, y - 62); ctx.quadraticCurveTo(bx - 16, y - 80, bx - 6, y - 86); ctx.lineTo(bx - 6, y - 112); ctx.lineTo(bx + 6, y - 112); ctx.lineTo(bx + 6, y - 86); ctx.quadraticCurveTo(bx + 16, y - 80, bx + 16, y - 62); ctx.lineTo(bx + 16, y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e1302b'; ctx.fillRect(bx - 6, y - 120, 12, 10); ctx.strokeRect(bx - 6, y - 120, 12, 10);
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(bx - 14, y - 50, 28, 26); ctx.strokeRect(bx - 14, y - 50, 28, 26);
    // talerze z zakąskami
    const plate = (px, fill) => { ctx.fillStyle = '#ffffff'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(px, y + 8, 46, 12, 0, 0, 7); ctx.fill(); ctx.stroke(); fill(px); };
    plate(x + WT_W * 0.58, px => { ctx.fillStyle = '#a7b6c2'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(px - 18 + i * 18, y + 2, 14, 6, 0.2, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillStyle = '#f2f0e8'; ctx.beginPath(); ctx.arc(px + 4, y - 4, 5, 0, 7); ctx.fill(); });
    plate(x + WT_W * WT_SPOT[1], px => { ctx.fillStyle = '#4f8a2e'; const n = r.stop >= 2 ? 2 : 3; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.ellipse(px - 16 + i * 16, y + 1, 12, 6, -0.4, 0, 7); ctx.fill(); ctx.stroke(); } });
    // kieliszki: pełne / puste
    for (let i = 0; i < 2; i++) {
      const gx = x + WT_W * WT_SPOT[i ? 2 : 0], full = r.stop < (i ? 3 : 1);
      ctx.save(); ctx.translate(gx, y + 6);
      if (full) { ctx.fillStyle = 'rgba(214,236,250,0.95)'; ctx.beginPath(); ctx.moveTo(-11, -38); ctx.lineTo(11, -38); ctx.lineTo(5, -14); ctx.lineTo(-5, -14); ctx.closePath(); ctx.fill(); }
      if (rspCur === r && r.stop === (i ? 3 : 1) && (clock - r.tapT) * WIG_SPD < 1.0) { ctx.restore(); continue; }   // w ręce operatora
      ctx.lineWidth = 3.5; ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.moveTo(-13, -46); ctx.lineTo(13, -46); ctx.lineTo(6, -12); ctx.lineTo(-6, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 4); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 5, 10, 3.5, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
    // świeczka
    const cx = x + WT_W * 0.95;
    ctx.fillStyle = '#f7f3e6'; ctx.lineWidth = 3; ctx.fillRect(cx - 6, y - 38, 12, 40); ctx.strokeRect(cx - 6, y - 38, 12, 40);
    const fl = 1 + 0.15 * Math.sin(t * 17);
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.ellipse(cx, y - 48, 5 * fl, 10 * fl, 0, 0, 7); ctx.fill();
    lampGlow(cx, y - 48, '242,194,48', 0.35, 30);
    ctx.restore();
    if (pauseT > 0 && pauseKind === 'rsp' && rspCur === r && r.stop < 4) {
      const cxx = x + WT_SPOT[r.stop] * WT_W, cy = y - 40, pu = 0.5 + 0.5 * Math.sin(t * 12);
      ctx.lineWidth = 7; ctx.strokeStyle = '#1b1714'; ctx.beginPath(); ctx.arc(cxx, cy, 34 + pu * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = '#f2c230'; ctx.beginPath(); ctx.arc(cxx, cy, 34 + pu * 8, 0, Math.PI * 2); ctx.stroke();
      outlined('STUKNIJ ' + (4 - r.stop) + '×', x + WT_W / 2, y - 250, 46, '#f2c230');
    }
  }
  function drawXmasLights(t) {
    const off = ((wallX * 1) % 240 + 240) % 240 - 240, cols = ['#e1302b', '#f2c230', '#4cc35a', '#4aa8ff'];
    for (let x0 = off; x0 < W + 240; x0 += 240) {
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, 96); ctx.quadraticCurveTo(x0 + 120, 150, x0 + 240, 96); ctx.stroke();
      for (let i = 1; i < 6; i++) {
        const u = i / 6, x = x0 + 240 * u, y = 96 + 2 * u * (1 - u) * 54, n = Math.round((x0 - wallX) / 240) * 6 + i;
        const on = Math.floor(t * 3 + n * 0.5) % 3 !== 0, c = cols[((n % 4) + 4) % 4];
        if (on) { ctx.fillStyle = c + '55'; ctx.beginPath(); ctx.arc(x, y + 12, 18, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = on ? c : '#5a5550'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(x, y + 12, 7, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
  }
  // nadgodziny nocą: ciemna hala, jarzeniówki (niektóre mrugają)
  function drawNightHall(t) {
    const a = nightHall;
    ctx.fillStyle = `rgba(6,10,30,${0.5 * a})`; ctx.fillRect(0, 0, W, H);
    const off = ((wallX % 400) + 400) % 400 - 400;
    for (let x = off + 200; x < W + 200; x += 400) {
      const n = Math.round((x - wallX) / 400), bad = ((n * 7919) % 3 + 3) % 3 === 0;
      const on = !bad || (Math.sin(t * 17 + n * 3.1) + Math.sin(t * 5.3 + n)) > -0.3;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (on) {
        const gr = ctx.createLinearGradient(0, 90, 0, FEET_Y + 40);
        gr.addColorStop(0, `rgba(210,230,255,${0.30 * a})`); gr.addColorStop(1, 'rgba(210,230,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - 70, 92); ctx.lineTo(x + 70, 92); ctx.lineTo(x + 300, FEET_Y + 40); ctx.lineTo(x - 300, FEET_Y + 40); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#3a3d44'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
      ctx.fillRect(x - 80, 70, 160, 18); ctx.strokeRect(x - 80, 70, 160, 18);
      ctx.fillStyle = on ? '#f4fbff' : '#6d737c'; ctx.fillRect(x - 70, 86, 140, 8);
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 60, 70); ctx.lineTo(x - 60, 0); ctx.moveTo(x + 60, 70); ctx.lineTo(x + 60, 0); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // chmura pyłu polerskiego: zasłania górną połowę ekranu
  function drawDust() {
    const d = dust, a = Math.min(1, d.t / 0.25, (DUST_TIME - d.t) / 0.8) * 0.93;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#ebe7df'; ctx.fillRect(0, 0, W, 360);
    for (let i = 0; i < 16; i++) {
      const x = ((i * 137 - d.t * 90) % (W + 200) + W + 200) % (W + 200) - 100, y = 360 + Math.sin(i * 2.3) * 40, r = 70 + (i * 53) % 60;
      ctx.fillStyle = i % 3 ? '#e4dfd5' : '#f4f1ea'; ctx.beginPath(); ctx.arc(x, y + Math.sin(d.t * 2 + i) * 8, r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const x = ((i * 211 + d.t * 50) % W), y = 80 + (i * 97) % 240;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 60 + (i * 31) % 50, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // naklejka gangu na piersi (punkt medalu, trochę wyżej)
  function lockerToasts(nb) {
    for (const [, list, , sub] of LOCKER) list.forEach(h => { if (!h[3](bestEver) && h[3](nb)) { toasts.push({ title: 'SZAFKA', str: h[1], sub: sub + ' w szafce (menu)', t: 0 }); setTimeout(sfx.ach, 200); } });
  }
  function grantFlag(f) {
    if (bestEver[f]) return;
    const nb = { ...bestEver, [f]: true }; lockerToasts(nb); bestEver = nb; LS.set('najlepsze', bestEver);
  }
  function drawChest(pose, ox, oy, k) {
    const st = wearing(3); if (!st) return;
    const m = MEDAL[pose] || MEDAL.stoi;
    drawSticker(STICKERS[st][0], ox + m[4] * k, oy + (m[5] - 12) * k, 24 * k);
  }
  // nakrycie głowy z szafki (na obrazku postaci w ox,oy, skala k)
  const hatOk = i => HATS[i] && HATS[i][3](bestEver);
  function drawHeadItem(key, pose, ox, oy, k) {
    const hd = HEADS[pose] || HEADS.stoi;
    ctx.save(); ctx.translate(ox + hd[0] * k, oy + hd[1] * k); ctx.rotate(hd[2] * Math.PI / 180);
    ctx.drawImage(sprite(key, k), -130 * k, -190 * k, 260 * k, 260 * k); ctx.restore();
  }
  // widok noktowizora: zielony obraz, szum, linie, maska lornetki
  let nvgMask = null, nvgNoise = null;
  function nvgA() { return nvgT > 0 && (state === 'play' || state === 'dying') ? Math.min(1, (NVG_TIME - nvgT) / 0.25, nvgT / 0.3) : 0; }
  function drawNVG(t, hud) {
    const a = nvgA(); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'color'; ctx.fillStyle = '#3cff50'; ctx.fillRect(0, 0, W, H);
    if (hud) { ctx.restore(); return; }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#8fe88a'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(20,${70 + 20 * Math.sin(t * 31)},20,0.45)`; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    if (!nvgNoise) {
      nvgNoise = document.createElement('canvas'); nvgNoise.width = nvgNoise.height = 200;
      const c = nvgNoise.getContext('2d'), im = c.createImageData(200, 200);
      for (let i = 0; i < im.data.length; i += 4) { const v = Math.random(); im.data[i] = 180 * v; im.data[i + 1] = 255 * v; im.data[i + 2] = 160 * v; im.data[i + 3] = v > 0.55 ? 90 * v : 0; }
      c.putImageData(im, 0, 0);
      nvgMask = document.createElement('canvas'); nvgMask.width = 800; nvgMask.height = 450;
      const m = nvgMask.getContext('2d'); m.fillStyle = '#000'; m.fillRect(0, 0, 800, 450); m.globalCompositeOperation = 'destination-out';
      for (const cx of [270, 530]) {
        const g = m.createRadialGradient(cx, 225, 150, cx, 225, 262); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.8, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = g; m.beginPath(); m.arc(cx, 225, 262, 0, Math.PI * 2); m.fill();
      }
    }
    const ox = -Math.random() * 400, oy = -Math.random() * 400;
    for (let x = ox; x < W; x += 400) for (let y = oy; y < H; y += 400) ctx.drawImage(nvgNoise, x, y, 400, 400);
    ctx.fillStyle = 'rgba(0,40,0,0.22)'; for (let y = (t * 60) % 6; y < H; y += 6) ctx.fillRect(0, y, W, 2);
    const by = ((t * 260) % (H + 200)) - 100; ctx.fillStyle = 'rgba(180,255,170,0.07)'; ctx.fillRect(0, by, W, 60);
    ctx.drawImage(nvgMask, 0, 0, W, H);
    ctx.font = 'bold 26px "Courier New", monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = '#b8ff9e';
    ctx.fillText('NVG  GEN III   ' + Math.ceil(nvgT) + ' s', W / 2, H - 60);
    if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(W / 2 - 170, H - 60, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(184,255,158,0.5)'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(W / 2 - 40, H / 2); ctx.lineTo(W / 2 - 12, H / 2); ctx.moveTo(W / 2 + 12, H / 2); ctx.lineTo(W / 2 + 40, H / 2);
    ctx.moveTo(W / 2, H / 2 - 40); ctx.lineTo(W / 2, H / 2 - 12); ctx.moveTo(W / 2, H / 2 + 12); ctx.lineTo(W / 2, H / 2 + 40); ctx.stroke();
    ctx.restore();
  }
  // ------------------------------------------------------------ animacja szkieletowa operatora (etap 2)
  // Ręce i nogi rysuje gra w każdej klatce; głowa, tułów, dłonie i klapki to gotowe części doczepione do stawów.
  // Pozy i trajektoria stopy pochodzą z postac/generuj.py (te same, z których powstają obrazki postaci).
  const RIG = window.RIG_DANE || null;
  const RIG_ON = !/[?&]rig=0/.test(location.search);
  const R = { kind: '', from: null, shown: null, b: 1, last: 0, hr: null, hv: 0, mood: 'bored' };
  const rTf = (hip, rot, p) => { const a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [hip[0] + p[0] * c - p[1] * s, hip[1] + p[0] * s + p[1] * c]; };
  const rLerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const rAng = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  function rCatmull(keys, p) {
    const n = keys.length; p = ((p % 1) + 1) % 1;
    for (let i = 0; i < n; i++) {
      const t0 = keys[i][0], t1 = keys[(i + 1) % n][0] + (i === n - 1 ? 1 : 0);
      if ((t0 <= p && p < t1) || (i === n - 1 && (p >= t0 || p < keys[0][0]))) {
        const pp = p >= t0 ? p : p + 1, u = (pp - t0) / (t1 - t0);
        const K = j => keys[(((i + j) % n) + n) % n][1], A = K(-1), B = K(0), C = K(1), D = K(2);
        return B.map((_, q) => 0.5 * (2 * B[q] + (-A[q] + C[q]) * u + (2 * A[q] - 5 * B[q] + 4 * C[q] - D[q]) * u * u + (-A[q] + 3 * B[q] - 3 * C[q] + D[q]) * u * u * u));
      }
    }
    return keys[0][1];
  }
  function rIk(hip, ankle, l1, l2) {
    const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1];
    const d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5)), base = Math.atan2(dy, dx);
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const k1 = [hip[0] + l1 * Math.cos(base + a), hip[1] + l1 * Math.sin(base + a)], k2 = [hip[0] + l1 * Math.cos(base - a), hip[1] + l1 * Math.sin(base - a)];
    const knee = k1[0] > k2[0] ? k1 : k2, g = rAng(knee, ankle);
    return [knee, [knee[0] + l2 * Math.cos(g), knee[1] + l2 * Math.sin(g)]];
  }
  function rIkDown(a, b, l1, l2) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5)), base = Math.atan2(dy, dx);
    const q = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const e1 = [a[0] + l1 * Math.cos(base + q), a[1] + l1 * Math.sin(base + q)], e2 = [a[0] + l1 * Math.cos(base - q), a[1] + l1 * Math.sin(base - q)];
    const el = e1[1] > e2[1] ? e1 : e2, g = rAng(el, b);
    return [el, [el[0] + l2 * Math.cos(g), el[1] + l2 * Math.sin(g)]];
  }
  const rRot = (p, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
  const rAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  // dłoń w punkcie hand (układ obrazka): łokieć z dwóch kości, zgięty w dół
  function rArmTo(J, i, hand, l1, l2) {
    const A = J.arms[i], sh = rTf(J.hip, J.rot, A.sh), [el, hd] = rIkDown(sh, hand, l1, l2);
    A.el = [el[0] - sh[0], el[1] - sh[1]]; A.hd = [hd[0] - sh[0], hd[1] - sh[1]];
  }
  function rHead(J) {
    const nk = rTf(J.hip, J.rot, [12, -146]), ha = J.hr * Math.PI / 180;
    return [nk[0] + 62 * Math.sin(ha), nk[1] - 62 * Math.cos(ha)];
  }
  const rMouth = J => rAdd(rHead(J), rRot([40, 48], J.hr));
  const rClone = J => JSON.parse(JSON.stringify(J));
  // pozy specjalne: el = ile sekund trwa przerwa
  function rigSpecial(kind, el, t) {
    const P_ = RIG.poses;
    if (kind === 'pali') {             // podnosi papierosa, zaciąga się, opuszcza rękę, wydech, drugi machek
      const J = rClone(P_.treat);
      const up = rigEase(clamp01(el / 0.25)), down = rigEase(clamp01((el - 0.85) / 0.3)), up2 = rigEase(clamp01((el - 1.5) / 0.3));
      const a = el < 1.5 ? up * (1 - down) : up2, exh = el > 0.9 && el < 1.5 ? Math.sin(clamp01((el - 0.9) / 0.6) * Math.PI) : 0;
      J.hr = 6 + 3 * a - 8 * exh;
      J.mood = a > 0.55 || exh > 0.2 ? 'bliss' : 'chill';
      const sf = rTf(J.hip, J.rot, J.arms[1].sh), m = rMouth(J);
      const hand = rLerp2([sf[0] + 40, sf[1] + 96], [m[0] + 34, m[1] + 22], a);
      rArmTo(J, 1, hand, 80, 66);
      const ang = -12 - 32 * (1 - a);
      J.prop = { name: 'papieros', p: rAdd(hand, rRot([-34, -22], -32 * (1 - a))), ang };
      J.jig = 0.03 * a * (el < 0.85 ? 1 : 0) - 0.02 * exh;          // wdech: brzuch do przodu
      return J;
    }
    if (kind === 'pije') {             // kubek do ust, odchyla głowę, pije, zamach za siebie
      const J = rClone(P_.treat);
      const up = rigEase(clamp01(el / 0.22)), drink = rigEase(clamp01((el - 0.22) / 0.6)), thr = rigEase(clamp01((el - 0.9) / 0.15));
      J.hr = 6 - 20 * drink * (1 - thr);
      J.mood = up > 0.6 && thr < 0.5 ? 'bliss' : 'chill';
      const sf = rTf(J.hip, J.rot, J.arms[1].sh), m = rMouth(J);
      const hand = rLerp2(rLerp2([sf[0] + 40, sf[1] + 96], [m[0] + 30, m[1] + 28], up), [sf[0] - 40, sf[1] - 86], thr);
      rArmTo(J, 1, hand, 80, 66);
      const tilt = -34 * drink - 70 * thr;
      J.prop = { name: wig ? 'wig_barszcz' : 'kubek_pije', p: rAdd(hand, rRot([-24, -26], tilt)), ang: -28 + tilt };
      return J;
    }
    if (kind === 'myje') {             // lanca oburącz: kołysze strumieniem, odrzut trzęsie całym operatorem
      const J = rClone(P_.wash), lean = rigEase(clamp01(el / 0.3));
      const jx = Math.sin(t * 57) * 1.3, jy = Math.cos(t * 49) * 1.1, sway = Math.sin(el * 2.3) * 6;
      J.rot += -2.5 * lean + jx * 0.3; J.hr += Math.sin(t * 43) * 1;
      const ang = -14 + sway * lean, grip = [262 - 5 * lean + jx, 318 + jy + sway * 0.7 * lean];
      rArmTo(J, 0, rAdd(grip, rRot(rRot([30, -8], 14), ang)), 81, 95);
      rArmTo(J, 1, rAdd(grip, rRot(rRot([4, 4], 14), ang)), 75, 45);
      J.prop = { name: 'lanca', p: grip, ang };
      return J;
    }
    if (kind === 'spi') {              // drzemka: oddech brzuchem, ręka na brzuchu, czasem drgnie stopa
      const J = rClone(P_.sleep), br = Math.sin(t * 1.85);
      J.jig = 0.035 * br; J.hr = 2 * Math.sin(t * 1.85 - 0.8);
      J.arms[1].hd[0] += 4 * br; J.arms[1].el[0] += 2 * br;
      J.legs[1].fr = 10 * Math.pow(Math.max(0, Math.sin(t * 0.9)), 12);
      J.sleep = true;
      return J;
    }
    return null;
  }
  // przy wigilijnym stole: shot, zagryzka, drugi shot, chrząknięcie (czas od ostatniego stuknięcia)
  function rigWig() {
    const r = rspCur, J = rClone(RIG.poses.treat), sf = rTf(J.hip, J.rot, J.arms[1].sh), rest = [sf[0] + 40, sf[1] + 96];
    const k = r.stop, e = r.tapT >= 0 ? (clock - r.tapT) * WIG_SPD : 9;     // animacje przyspieszone
    J.mood = 'chill'; J.hr = 6;
    const m = rMouth(J);
    if (k === 1 || k === 3) {          // kieliszek do ust, głowa do tyłu, wzdrygnięcie
      const up = rigEase(clamp01(e / 0.16)), back = rigEase(clamp01((e - 0.16) / 0.18)), down = rigEase(clamp01((e - 0.7) / 0.3));
      const sh = e > 0.62 && e < 1.25 ? Math.sin(e * 40) * 5 * (1.25 - e) : 0;
      J.hr = 6 - 30 * back * (1 - down) + sh;
      J.mood = back > 0.5 && down < 0.3 ? 'bliss' : e > 0.62 && e < 1.3 ? 'scared' : 'chill';
      const hand = rLerp2(rest, [m[0] + 26, m[1] + 20], up * (1 - down));
      rArmTo(J, 1, hand, 80, 66);
      J.prop = { name: 'wig_kieliszek', p: hand, ang: -8 - 85 * back * (1 - down), empty: back > 0.6 };
    } else if (k === 2) {              // ogórek do ust, chrupie
      const up = rigEase(clamp01(e / 0.18)), down = rigEase(clamp01((e - 0.75) / 0.3));
      const hand = rLerp2(rest, [m[0] + 20, m[1] + 14], up * (1 - down));
      rArmTo(J, 1, hand, 80, 66);
      J.hr = 6 + (e > 0.3 && e < 1.3 ? 3 * Math.sin(e * 22) : 0); J.mood = e > 0.3 ? 'bliss' : 'chill';
      if (down < 0.9) J.prop = { name: 'wig_ogorek', p: hand, ang: -20, bite: e > 0.32 };
    } else if (k >= 4) {               // pięść przy ustach: ehem, ehem
      const up = rigEase(clamp01(e / 0.18)), down = rigEase(clamp01((e - 0.95) / 0.3)), c = e > 0.15 && e < 0.8 ? Math.sin(e * 26) : 0;
      rArmTo(J, 1, rLerp2(rest, [m[0] + 16, m[1] + 32], up * (1 - down)), 80, 66);
      J.jig = 0.04 * c; J.hr = 12 + 5 * c; J.mood = e < 0.9 ? 'angry' : 'chill';
    }
    return J;
  }
  function wigProp(pr) {
    ctx.save(); ctx.translate(pr.p[0], pr.p[1]); ctx.rotate(pr.ang * Math.PI / 180);
    ctx.strokeStyle = '#1b1714'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (pr.name !== 'wig_barszcz') ctx.scale(1.7, 1.7);             // kieliszek i ogórek: większe, żeby było je widać w dłoni
    if (pr.name === 'wig_kieliszek') {
      if (!pr.empty) { ctx.fillStyle = 'rgba(214,236,250,0.95)'; ctx.beginPath(); ctx.moveTo(-11, -38); ctx.lineTo(11, -38); ctx.lineTo(5, -14); ctx.lineTo(-5, -14); ctx.closePath(); ctx.fill(); }
      ctx.lineWidth = 3.5; ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.moveTo(-13, -46); ctx.lineTo(13, -46); ctx.lineTo(6, -12); ctx.lineTo(-6, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 8, 10, 3.5, 0, 0, 7); ctx.stroke();
    } else if (pr.name === 'wig_ogorek') {
      ctx.fillStyle = '#4f8a2e'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(8, -16, pr.bite ? 14 : 22, 9, -0.3, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8eab0'; for (const [x, y] of [[0, -14], [10, -20], [16, -12]]) { ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
    } else if (pr.name === 'wig_barszcz') {
      ctx.lineWidth = 5; ctx.strokeStyle = '#1b1714';
      ctx.beginPath(); ctx.arc(52, 0, 14, -1.4, 1.4); ctx.stroke();
      ctx.fillStyle = '#fbfaf6'; ctx.beginPath(); ctx.moveTo(-8, -34); ctx.lineTo(50, -34); ctx.lineTo(46, 32); ctx.lineTo(-4, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8262b'; ctx.fillRect(-6, -6, 54, 9);
      ctx.fillStyle = '#9e1630'; ctx.beginPath(); ctx.ellipse(21, -34, 29, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  function rigSwing(fw) {
    const r = RIG.run, tu = (8 + 66 * fw) * Math.PI / 180, tf = tu + (80 + 18 * fw) * Math.PI / 180;
    const el = [r.upper * Math.sin(tu), r.upper * Math.cos(tu)];
    return [el, [el[0] + r.fore * Math.sin(tf), el[1] + r.fore * Math.cos(tf)]];
  }
  // bieg w dowolnej fazie (0..1) - to samo co J_run w generuj.py
  function rigRun(ph) {
    const r = RIG.run, bob = Math.cos(4 * Math.PI * (ph - 0.25));
    const hip = [196, 392 + 5 * bob], rot = 15 + 2.2 * bob, fw = Math.cos(2 * Math.PI * (ph - 0.9));
    const legs = [[[-14, 18], ph], [[20, 16], ph + 0.5]].map(([loc, p]) => {
      const hj = rTf(hip, rot, loc), [x, y, fr] = rCatmull(r.foot, p), [kn, an] = rIk(hj, [hj[0] + x, y], r.thigh, r.shin);
      return { hj: loc, kn, an, fr };
    });
    const [eb, hb] = rigSwing(fw), [ef, hf] = rigSwing(-fw);
    return { hip, rot, hr: 13 - 3 * bob, mood: 'angry', legs,
      arms: [{ sh: [-14, -114], el: eb, hd: hb, kind: 'fist' }, { sh: [30, -110], el: ef, hd: hf, kind: 'fist' }] };
  }
  // płynne przejście między dwiema pozami (liczby liniowo, mina i rodzaj dłoni przeskakują w połowie)
  function rigLerp(a, b, u) {
    if (typeof a !== typeof b || a === null || b === null || typeof a === 'boolean') return u < 0.5 ? a : b;
    if (typeof a === 'number') return a + (b - a) * u;
    if (typeof a === 'string') return u < 0.5 ? a : b;
    if (Array.isArray(a)) return a.map((v, i) => rigLerp(v, b[i], u));
    const o = {}; for (const k in a) o[k] = rigLerp(a[k], b[k], u); return o;
  }
  const rigEase = u => u * u * (3 - 2 * u);
  let rigReady = null;
  function rigOk() {
    if (rigReady === null && RIG && Object.keys(RIG.parts).every(n => IMG['postac/rig_' + n])
      && ['angry', 'scared', 'bored', 'chill', 'bliss'].every(m => IMG['postac/k_rig_glowa_' + m])) rigReady = true;
    return !!rigReady;
  }
  // poza docelowa dla klucza obrazka, który wybrała gra (null = poza specjalna, rysowana obrazkiem)
  function rigPose(pose, t, sliding) {
    if (!RIG_ON || !rigOk()) return null;
    let kind, J;
    const ph = sliding ? 0 : ((P.anim * 3) % 1 + 1) % 1;
    if (pose === 'stoi' && state === 'play' && pauseT > 0 && pauseKind === 'rsp' && rspCur && rspCur.wig && RIG.poses.treat) {
      kind = 'wig'; J = rigWig();
    } else if (pose === 'stoi') {
      kind = 'stand'; J = rigLerp(RIG.poses.stand, RIG.poses.stand, 0);
      const br = Math.sin(t * 1.9);                       // spokojny oddech
      J.rot += 0.8 * br; J.hr += 1.4 * Math.sin(t * 1.9 - 0.7);
      for (const A of J.arms) { A.hd[0] += 1.6 * Math.sin(t * 1.9 - 0.4); A.el[0] += 0.8 * br; }
    } else if (RUN.includes(pose) || pose === 'laduje') {
      kind = 'run'; J = rigRun(ph);
      if (state === 'play' && !P.air && P.sq > 0) J = rigLerp(J, RIG.poses.land, rigEase(Math.min(1, P.sq / 0.13)));
    } else if (pose === 'skacze' || pose === 'skacze_w' || pose === 'skacze_o') {
      if (state === 'play' && P.air) {
        kind = 'air'; const u = Math.max(-1, Math.min(1, P.vy / JUMP_V));
        J = u < 0 ? rigLerp(RIG.poses.apex, RIG.poses.up, rigEase(Math.min(1, -u * 1.4))) : rigLerp(RIG.poses.apex, RIG.poses.down, rigEase(Math.min(1, u * 1.3)));
      } else { kind = 'apex'; J = rigLerp(RIG.poses.apex, RIG.poses.apex, 0); }
    } else if ((pose === 'pali' || pose === 'pije' || pose === 'myje' || pose === 'spi') && RIG.poses.treat) {
      kind = pose; J = rigSpecial(pose, DUR[pauseKind] - pauseT, t);
      if (!J) return null;
    } else return null;
    const air = state === 'play' && P.air;
    return rigAnim(R, kind, J, t, ph, air, P.vy, state === 'play' && !air ? P.sq : 0);
  }
  const newRigState = () => ({ kind: '', from: null, shown: null, b: 1, last: 0, hr: null, hv: 0, mood: 'bored' });
  // przejście 0,1 s między rodzajami ruchu, głowa na sprężynie, falujący brzuch
  function rigAnim(st, kind, J, t, ph, air, vy, sq) {
    const now = performance.now() / 1000, dt = Math.min(0.05, Math.max(0, now - (st.last || now))); st.last = now;
    if (kind !== st.kind) {
      if (st.kind === 'air' && kind === 'run') st.hv += 70;          // przy lądowaniu głowa kiwa się do przodu
      st.from = st.shown; st.b = st.from && kind !== 'spi' && st.kind !== 'spi' ? 0 : 1; st.kind = kind;   // leżenie bez przenikania
    }
    st.b = Math.min(1, st.b + dt / 0.1);
    if (st.from && st.b < 1) J = rigLerp(st.from, J, rigEase(st.b));
    st.shown = J;
    // głowa na sprężynie: lekko spóźnia się za ciałem i dobija
    const target = J.hr + (air ? Math.max(-6, Math.min(6, vy * 0.004)) : 0);
    if (st.hr === null) st.hr = target;
    st.hv += (260 * (target - st.hr) - 15 * st.hv) * dt; st.hr += st.hv * dt;
    const out = Object.assign({}, J, { hr: st.hr });
    out.jig = J.jig !== undefined ? J.jig : kind === 'run' ? 0.018 * Math.sin(4 * Math.PI * ph + 1.2) + 0.035 * (sq || 0) / 0.16
      : kind === 'stand' ? 0.008 * Math.sin(t * 1.9) : 0;
    st.mood = J.mood;
    return out;
  }
  // kolega z drugiej zmiany (Mietek): bieg, skok, przysiad po lądowaniu - te same ruchy, inny strój
  const RIG_KOLEGA = { heads: 'postac/kolega_rig_', shirt: '#5b8fd6', pants: '#3a5f9e' };
  const kolegaOk = () => rigOk() && !!IMG['postac/kolega_rig_tors'] && ['angry', 'scared', 'bored'].every(m => IMG['postac/kolega_rig_glowa_' + m]);
  function mietekRig(M, t) {
    if (!RIG_ON || !kolegaOk()) return null;
    M.rs = M.rs || newRigState();
    const ph = ((M.anim * 3) % 1 + 1) % 1;
    let kind, J;
    if (M.air) {
      kind = 'air'; const u = Math.max(-1, Math.min(1, M.vy / JUMP_V));
      J = u < 0 ? rigLerp(RIG.poses.apex, RIG.poses.up, rigEase(Math.min(1, -u * 1.4))) : rigLerp(RIG.poses.apex, RIG.poses.down, rigEase(Math.min(1, u * 1.3)));
    } else {
      kind = 'run'; J = rigRun(ph);
      if (M.sq > 0) J = rigLerp(J, RIG.poses.land, rigEase(Math.min(1, M.sq / 0.13)));
    }
    return rigAnim(M.rs, kind, J, t, ph, M.air, M.vy, M.air ? 0 : M.sq);
  }
  // chód ze skrzynką soczewek (przechodzi przez halę): długi podpór, niskie kroki, taca kołysze się z tułowiem
  function rigWalk(ph) {
    const J = rClone(RIG.poses.carry), bob = Math.cos(4 * Math.PI * (ph - 0.3));
    J.hip[1] += 3 * bob; J.rot += 0.8 * bob; J.hr += 1.5 * Math.sin(4 * Math.PI * ph);
    J.legs = [[J.legs[0].hj, ph], [J.legs[1].hj, ph + 0.5]].map(([loc, p]) => {
      const hj = rTf(J.hip, J.rot, loc), [x, y, fr] = rCatmull(RIG.walk, p), [kn, an] = rIk(hj, [hj[0] + x, y], 72, 68);
      return { hj: loc, kn, an, fr };
    });
    J.prop = { name: 'skrzynka', p: rTf(J.hip, J.rot, J.crate), ang: J.rot };
    J.jig = 0.012 * bob;
    return J;
  }
  // kończyna ze zwężaniem, obrysem, cieniem i blaskiem - jak limb() w generuj.py
  function rCaps(pts, ws, fill) {
    // każdy kształt wypełniany osobno: zachodzące na siebie kawałki nie wycinają sobie dziur
    ctx.fillStyle = fill;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], g = rAng(a, b), nx = -Math.sin(g), ny = Math.cos(g), wa = ws[i] / 2, wb = ws[i + 1] / 2;
      ctx.beginPath(); ctx.moveTo(a[0] + nx * wa, a[1] + ny * wa); ctx.lineTo(b[0] + nx * wb, b[1] + ny * wb);
      ctx.lineTo(b[0] - nx * wb, b[1] - ny * wb); ctx.lineTo(a[0] - nx * wa, a[1] - ny * wa); ctx.closePath(); ctx.fill();
    }
    pts.forEach((p, i) => { ctx.beginPath(); ctx.arc(p[0], p[1], ws[i] / 2, 0, Math.PI * 2); ctx.fill(); });
  }
  function rSide(pts, ws, sign) {
    return pts.map((p, i) => {
      let nx = 0, ny = 0, c = 0;
      if (i > 0) { const g = rAng(pts[i - 1], p); nx -= Math.sin(g); ny += Math.cos(g); c++; }
      if (i < pts.length - 1) { const g = rAng(p, pts[i + 1]); nx -= Math.sin(g); ny += Math.cos(g); c++; }
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (nx * -0.45 + ny < 0) { nx = -nx; ny = -ny; }   // cień po stronie lewo-dół (lampy z prawej-góry)
      return [p[0] + sign * nx * ws[i] * 0.27, p[1] + sign * ny * ws[i] * 0.27];
    });
  }
  function rLimb(pts, color, ws) {
    rCaps(pts, ws.map(w => w + 12), '#1b1714'); rCaps(pts, ws, color);
    const m = Math.min(...ws); if (m < 12) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [sign, st, lw] of [[1, 'rgba(0,0,0,0.13)', 0.38], [-1, 'rgba(255,255,255,0.32)', 0.12]]) {
      const q = rSide(pts, ws, sign); ctx.strokeStyle = st; ctx.lineWidth = m * lw;
      ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.stroke();
    }
  }
  function rPart(name, x, y, deg, k, pre, plain) {
    const P_ = RIG.parts[name], key0 = (pre || 'postac/rig_') + name, key = plain ? key0 : dressed(key0);
    ctx.save(); ctx.translate(x, y); if (deg) ctx.rotate(deg * Math.PI / 180);
    ctx.drawImage(sprite(key, k * 1.3), -P_[0], -P_[1], P_[2], P_[3]); ctx.restore();
  }
  // okulary ochronne (układ głowy: oczy ok. (16,-18) i (44,-16))
  function rGear(hc, hr) {
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(hr * Math.PI / 180);
    ctx.strokeStyle = '#1b1714'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-60, -26); ctx.lineTo(-4, -22); ctx.stroke();           // gumka gogli
    ctx.strokeStyle = '#2e8b3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-60, -26); ctx.lineTo(-4, -22); ctx.stroke();
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4.5; ctx.fillStyle = 'rgba(190,232,255,0.55)';
    ctx.beginPath(); ctx.moveTo(-6, -36); ctx.lineTo(64, -36); ctx.quadraticCurveTo(70, -18, 62, -2); ctx.lineTo(34, -4); ctx.quadraticCurveTo(30, -12, 26, -4); ctx.lineTo(-2, -4); ctx.quadraticCurveTo(-10, -20, -6, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, -30); ctx.lineTo(16, -30); ctx.moveTo(40, -30); ctx.lineTo(50, -30); ctx.stroke();
    ctx.restore();
  }
  function drawRig(J, ox, oy, k, C) {
    const hot = !C && klima && klima.kind === 'goraco' && klimaK > 0.4, skin = hot ? '#f59d84' : '#f0b98f';
    const ov = C ? 0 : outfit;          // kariera: 1 okulary ochronne, 2 rękawice, 3 fartuch, 4 marynarka, 5 spodnie od garnituru
    const sh = C ? 0 : shirtNow(), shirt = C ? C.shirt : sh ? SHIRTS[sh][0] : '#f7f6f0', pants = C ? C.pants : ov >= 5 ? '#26324a' : '#eceef2', hip = J.hip, rot = J.rot;
    const plain = !!C, part = (n, x, y, d, pre) => rPart(n, x, y, d, k, pre, plain);
    const front = pr => pr && (pr.name === 'lanca' || pr.name === 'skrzynka');      // rekwizyt pod przednią ręką
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
    if (J.sleep) { ctx.translate(626, 158); ctx.rotate(-Math.PI / 2); ctx.translate(-205, -574); }   // jak spi.svg
    const pr = J.prop;
    if (pr && pr.name === 'lanca') {      // wąż myjki za operatorem
      const g = rAdd(pr.p, rRot([-6, 30], pr.ang + 14));
      ctx.lineCap = 'round';
      for (const [c, lw] of [['#1b1714', 16], ['#2b2b2b', 8]]) {
        ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(g[0], g[1]);
        ctx.bezierCurveTo(230, 420, 120, 470, 120, 540); ctx.bezierCurveTo(120, 610, 60, 600, 8, 600); ctx.stroke();
      }
    }
    const arm = A => {
      const s = rTf(hip, rot, A.sh), el = [s[0] + A.el[0], s[1] + A.el[1]], hd = [s[0] + A.hd[0], s[1] + A.hd[1]];
      rLimb([s, el, hd], skin, [23, 20, 15]);
      const g = rAng(el, hd); ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const u of [0.35, 0.55, 0.75]) { const p = rLerp2(el, hd, u); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 4 * Math.cos(g + Math.PI / 2), p[1] + 4 * Math.sin(g + Math.PI / 2)); ctx.stroke(); }
      if (sh) rLimb([s, el, rLerp2(el, hd, 0.8)], shirt, [31, 28, 24]);      // długi rękaw bluzy
      rLimb([s, rLerp2(s, el, 0.55)], shirt, [32, 32]);                       // rękaw koszulki
      if (ov === 3) rLimb([s, el, rLerp2(el, hd, 0.78)], '#fbfbf8', [34, 31, 28]);          // rękaw fartucha
      if (ov >= 4) { rLimb([s, el, rLerp2(el, hd, 0.76)], '#26324a', [35, 32, 28]);         // rękaw marynarki + mankiet koszuli
        rLimb([rLerp2(el, hd, 0.76), rLerp2(el, hd, 0.84)], '#fbfbf8', [24, 24]); }
      const glove = ov >= 2 && ov <= 3 && RIG.parts['rek_' + A.kind];
      part((glove ? 'rek_' : 'dlon_') + A.kind, hd[0], hd[1], g * 180 / Math.PI);
    };
    const leg = L => {
      const hj = rTf(hip, rot, L.hj);
      rLimb([hj, L.kn, L.an], pants, [42, 35, 30]);
      const a = rAng(hj, L.kn) + Math.PI / 2, cx = L.kn[0] - 9 * Math.cos(a), cy = L.kn[1] - 9 * Math.sin(a);
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 4, cy + 4, cx + 9, cy + 2); ctx.stroke();   // zagniecenie na kolanie
      part('klapek', L.an[0], L.an[1], L.fr);
    };
    arm(J.arms[0]); leg(J.legs[0]);
    const j = J.jig || 0;
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(rot * Math.PI / 180);
    if (j) { ctx.translate(40, -50); ctx.scale(1 + j, 1 - j * 0.6); ctx.translate(-40, 50); }      // brzuch faluje
    part('tors', 0, 0, 0, C ? C.heads : undefined); ctx.restore();
    leg(J.legs[1]);
    if (ov >= 3 && RIG.parts.fartuch) part(ov === 3 ? 'fartuch' : 'marynarka', hip[0], hip[1], rot);
    part('szyja', hip[0], hip[1], rot);
    const nk = rTf(hip, rot, [12, -146]), ha = J.hr * Math.PI / 180, hc = [nk[0] + 62 * Math.sin(ha), nk[1] - 62 * Math.cos(ha)];
    part('glowa_' + J.mood, hc[0], hc[1], J.hr, C ? C.heads : female ? 'postac/k_rig_' : 'postac/rig_');
    if (ov >= 1 && ov <= 3) rGear(hc, J.hr);
    if (front(pr)) part(pr.name, pr.p[0], pr.p[1], pr.ang);
    else if (pr && pr.name.startsWith('wig_')) wigProp(pr);
    arm(J.arms[1]);
    if (pr && !front(pr) && !pr.name.startsWith('wig_')) part(pr.name, pr.p[0], pr.p[1], pr.ang);
    ctx.restore();
    if (C) return [hc[0], hc[1], J.hr];          // inne postacie: tylko głowa (czapka świąteczna)
    // punkty w świecie: usta (dym, kubek), żar papierosa, dysza lancy
    const mp = J.sleep ? (p => [52 + p[1], 363 - p[0]]) : (p => p), W_ = p => { const q = mp(p); return { x: ox + q[0] * k, y: oy + q[1] * k }; };
    R.mouthW = W_(rAdd(hc, rRot([40, 48], J.hr)));
    R.tipW = pr && pr.name === 'papieros' ? W_(rAdd(pr.p, rRot([48, 0], pr.ang))) : null;
    R.nozW = pr && pr.name === 'lanca' ? W_(rAdd(pr.p, rRot([138, -9], pr.ang))) : null;
    R.at = performance.now();
    if (J.sleep) {
      const h = mp(hc);
      HEADS.rig = [h[0], h[1], J.hr - 90];
      MEDAL.rig = [].concat(...RIG.medal.map(q => mp(rTf(hip, rot, q))));
      return;
    }
    // punkty zaczepienia dla czapek, medalu i naklejki (jak w tabelach HEADS / MEDAL)
    HEADS.rig = [hc[0], hc[1], J.hr];
    MEDAL.rig = [].concat(...RIG.medal.map(q => rTf(hip, rot, q)));
  }

  // kreski prędkości za biegnącym operatorem (dawniej wklejone w obrazek) - im szybciej, tym wyraźniejsze
  const SPEED_LINES = [[40, 250, 110], [20, 300, 120], [50, 360, 90], [10, 420, 110], [60, 470, 70]];
  function drawSpeedLines(ox, oy, t) {
    const k = Math.max(0.55, Math.min(1, (speed - 420) / 520));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 4 * S;
    SPEED_LINES.forEach(([x, y, l], i) => {
      const ph = (t * (2.2 + k * 2.5) + i * 0.37) % 1;
      ctx.strokeStyle = `rgba(27,23,20,${(0.75 * k * (1 - ph)).toFixed(3)})`;
      const x0 = ox + (x + 30 - ph * 70) * S, len = l * (0.6 + 0.5 * k) * S;
      ctx.beginPath(); ctx.moveTo(x0, oy + y * S); ctx.lineTo(x0 + len, oy + y * S); ctx.stroke();
    });
    ctx.restore();
  }
  // mruganie: powieki rysowane na obrazku postaci (co kilka sekund, na 0,12 s)
  let blinkAt = 2.5, blinkHold = 0;
  const BLINK_EYES = [[16, -18, 13, 14], [44, -16, 11, 13]];
  function drawBlink(pose, ox, oy, k, t) {
    if (t > blinkAt + 0.12) { blinkAt = t + rnd(2.2, 5.5); if (Math.random() < 0.2) blinkHold = t + 0.32; }
    const shut = (t >= blinkAt && t < blinkAt + 0.12) || (t >= blinkHold - 0.12 && t < blinkHold);
    const mood = pose === 'rig' ? R.mood : pose === 'stoi' ? 'bored' : 'angry';
    if (!shut || mood === 'scared' || mood === 'bliss' || !(pose === 'rig' || pose === 'stoi' || pose === 'laduje' || RUN.includes(pose))) return;
    const hd = HEADS[pose]; if (!hd) return;
    const hot = klima && klima.kind === 'goraco' && klimaK > 0.4;
    ctx.save(); ctx.translate(ox + hd[0] * k, oy + hd[1] * k); ctx.rotate(hd[2] * Math.PI / 180); ctx.scale(k, k);
    ctx.fillStyle = hot ? '#f59d84' : '#f0b98f';
    for (const [x, y, rx, ry] of BLINK_EYES) { ctx.beginPath(); ctx.ellipse(x, y, rx + 2, ry + 2, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (const [x, y, rx] of BLINK_EYES) { ctx.beginPath(); ctx.moveTo(x - rx, y + 1); ctx.quadraticCurveTo(x, y + 8, x + rx, y + 1); ctx.stroke(); }
    if (mood === 'angry') {     // brwi wracają na wierzch (zła mina w biegu)
      ctx.strokeStyle = female ? '#b8902e' : '#3e3127'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(30, -22); ctx.moveTo(34, -22); ctx.lineTo(60, -36); ctx.stroke();
    }
    ctx.restore();
  }
  function drawHat(pose, ox, oy, k, idx) {
    const i = idx === undefined ? hat : idx;
    if (!i || !hatOk(i)) return;
    const hd = HEADS[pose] || HEADS.stoi, key = HATS[i][0];
    ctx.save(); ctx.translate(ox + hd[0] * k, oy + hd[1] * k); ctx.rotate(hd[2] * Math.PI / 180);
    ctx.drawImage(sprite(key, k), -130 * k, -190 * k, 260 * k, 260 * k); ctx.restore();
  }
  // fajrant: podsumowanie zmiany
  function drawFajrant() {
    const el = DUR.fajrant - pauseT, a = Math.min(1, el / 0.3, pauseT / 0.3);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(27,23,20,0.82)'; ctx.fillRect(300, 120, 1000, 470);
    ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 6; ctx.strokeRect(300, 120, 1000, 470);
    const on = Math.floor(el * 4) % 2 === 0;
    outlined('FAJRANT!', W / 2, 190, 90, on ? '#f2c230' : '#ffffff');
    outlined('KONIEC ZMIANY ' + SHIFT_GEN[(shiftNo - 1) % 3], W / 2, 262, 38, '#ffffff');
    const st = shiftStart || { started: 0, missed: 0, score: 0 };
    const rows = [['Włączone maszyny', started - st.started], ['Ominięte maszyny', (G.missed || 0) - st.missed], ['Punkty na zmianie', score - st.score],
      ['Śniadanie', fajrantAte ? 'ZJEDZONE' : 'NIE - GŁODNY!']];
    ctx.font = 'bold 30px Arial, sans-serif'; ctx.textBaseline = 'middle';
    rows.forEach(([l, v], i) => { ctx.textAlign = 'left'; ctx.fillStyle = '#d8d4cc'; ctx.fillText(l, 420, 318 + i * 46);
      ctx.textAlign = 'right'; ctx.fillStyle = i === 3 && !fajrantAte ? '#ff8a1e' : '#3dff6a'; ctx.fillText(String(v), 1180, 318 + i * 46); });
    outlined('Teraz: ' + (shiftNo >= 3 ? 'NADGODZINY NOCĄ' : 'ZMIANA ' + SHIFT_NAMES[shiftNo % 3]) + '  —  tempo +5%', W / 2, 548, 34, '#4cc35a');
    ctx.restore();
  }
  // zegar na ścianie naprawdę chodzi (sekundnik tyka co sekundę)
  function drawClock(x, y) {
    if (x < -60 || x > W + 60) return;
    const mins = clockMin, ha = (mins / 720) * Math.PI * 2, ma = (mins / 60) * Math.PI * 2;
    const sa = Math.floor(clock) / 60 * Math.PI * 2;
    ctx.lineCap = 'round'; ctx.strokeStyle = '#1b1714';
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ha) * 22, y - Math.cos(ha) * 22); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ma) * 33, y - Math.cos(ma) * 33); ctx.stroke();
    ctx.strokeStyle = '#e1302b'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x - Math.sin(sa) * 8, y + Math.cos(sa) * 8); ctx.lineTo(x + Math.sin(sa) * 36, y - Math.cos(sa) * 36); ctx.stroke();
    ctx.fillStyle = '#1b1714'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  }
  const hhmm = () => { const m = Math.floor(clockMin) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const shiftName = () => { if (shiftNo >= 3) return 'NADGODZINY NOCĄ'; const h = (clockMin / 60) % 24; return h >= 6 && h < 14 ? 'ZMIANA RANNA' : h >= 14 && h < 22 ? 'ZMIANA POPOŁUDNIOWA' : 'ZMIANA NOCNA'; };
  // kolor światła w hali o danej godzinie: [godzina, r, g, b, krycie]
  const TINT = [[6, 255, 196, 120, 0.12], [10, 255, 230, 200, 0], [15, 255, 230, 200, 0], [18, 255, 140, 60, 0.13],
    [20, 70, 60, 140, 0.16], [23, 20, 26, 70, 0.26], [29, 20, 26, 70, 0.26], [30, 255, 196, 120, 0.12]];
  function dayTint() {
    if (state !== 'play' && state !== 'dying' && state !== 'over') return [0, 0, 0, 0];
    let h = (clockMin / 60) % 24; if (h < 6) h += 24;
    for (let i = 0; i + 1 < TINT.length; i++) {
      const a = TINT[i], b = TINT[i + 1];
      if (h >= a[0] && h <= b[0]) { const k = (h - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map(j => j < 4 ? Math.round(lerpN(a[j], b[j], k)) : lerpN(a[j], b[j], k)); }
    }
    return [0, 0, 0, 0];
  }
  // tablica "PRACOWNIK MIESIĄCA" na ścianie
  function drawBoard(x, rot) {
    ctx.save(); ctx.translate(x + 150, 40); ctx.rotate(rot * Math.PI / 180);
    ctx.fillStyle = '#b8864f'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.rect(-150, 0, 300, 210); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9b27c'; ctx.fillRect(-138, 12, 276, 186);
    ctx.fillStyle = '#e1302b'; ctx.fillRect(-138, 12, 276, 40);
    ctx.font = 'bold 22px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText('PRACOWNIK MIESIĄCA', 0, 33);
    ctx.font = 'bold 21px "Courier New", monospace'; ctx.fillStyle = '#1b1714';
    shownBoard().slice(0, 4).forEach((e, i) => { ctx.textAlign = 'left'; ctx.fillText((i + 1) + '. ' + String(e.n).slice(0, 11), -126, 76 + i * 34);
      ctx.textAlign = 'right'; ctx.fillText(String(e.s), 126, 76 + i * 34); });
    ctx.fillStyle = '#c43b30'; ctx.beginPath(); ctx.arc(0, 6, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Grażyna (zza prawej krawędzi maszyny a) i kierownik (zza lewej krawędzi b) kłócą się nad głową operatora
  function drawDuet() {
    const tt = duet.t, T = BOSS_TIME + 0.4;
    const p = tt < 0.3 ? easeOut(tt / 0.3) : tt > T - 0.3 ? 1 - easeOut((tt - T + 0.3) / 0.3) : 1;
    const a = duet.a, b = duet.b, wob = Math.sin(tt * 14) * 2.5 * p;
    let im = IMG['postac/grazyna'];
    ctx.save(); ctx.translate(a.x + a.def.body[1] * a.w - 70 + p * 40, MACH_BASE_Y - 40); ctx.rotate((p * 24 + wob) * Math.PI / 180);
    ctx.drawImage(sprite('postac/grazyna', S), -205 * S, -590 * S, im.w * S, im.h * S); ctx.restore();
    im = IMG['postac/kierownik_lewo'];
    ctx.save(); ctx.translate(b.x + b.def.body[0] * b.w + 70 - p * 40, MACH_BASE_Y - 40); ctx.rotate(-(p * 28 - wob) * Math.PI / 180);
    ctx.drawImage(sprite('postac/kierownik_lewo', S), -235 * S, -590 * S, im.w * S, im.h * S); ctx.restore();
  }

  // przyciski na ekranach menu i końca zmiany
  // menu: lewa kolumna (postać, start), prawa: NA HALI, tablica TOP 10 i kafle (pomoc / osiągnięcia / szafka)
  const MENU_TILES = [{ id: 'help', x: 770, y: 632, w: 250, h: 218 }, { id: 'ach', x: 1045, y: 632, w: 250, h: 218 }, { id: 'szafka', x: 1320, y: 632, w: 250, h: 218 }];
  const MCLOSE = { id: 'mclose', x: 620, y: 800, w: 360, h: 74 };
  // wsparcie autora (buycoffee.to): mały przycisk w menu i na ekranie końca zmiany, nigdy w trakcie biegu
  const KAWA_URL = 'https://buycoffee.to/menel-records';
  const KAWA_MENU = { id: 'kawa', x: 408, y: 796, w: 312, h: 56 }, KAWA_OVER = { id: 'kawa', x: 50, y: 657, w: 1500, h: 66 };
  function openKawa() {
    const a = document.createElement('a'); a.href = KAWA_URL; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function drawKawa(b, t, sub) {
    const d = b.h + 18, cx = b.x + d / 2 - (b.w > 700 ? 0 : 6), cy = b.y + b.h / 2;
    card(b.x + 18, b.y, b.w - 18, b.h, b.h / 2, 'rgba(40,30,22,0.88)', 'rgba(24,18,14,0.88)', '#f2c230', 3);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 0.9) * 0.05);                       // logo lekko się kołysze
    ctx.fillStyle = '#1b1714'; ctx.beginPath(); ctx.arc(0, 0, d / 2 + 3, 0, 7); ctx.fill();
    img2('wsparcie/menel_logo', 0, 0, d); ctx.restore();
    const tx = b.x + d + 8, cw = b.h * 0.86;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    if (b.w > 700) {                   // szeroki pasek (koniec zmiany): napis w jednej linii, na środku
      ctx.font = 'bold 32px Arial, sans-serif'; const w1 = ctx.measureText('POSTAW KAWĘ').width;
      ctx.font = '22px Arial, sans-serif'; const w2 = ctx.measureText(sub).width, x0 = b.x + b.w / 2 - (w1 + 28 + w2) / 2;
      ctx.font = 'bold 32px Arial, sans-serif'; ctx.fillStyle = '#f2c230'; ctx.fillText('POSTAW KAWĘ', x0, cy + 1);
      ctx.font = '22px Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(sub, x0 + w1 + 28, cy + 2);
      ctx.font = '17px Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.textAlign = 'right';
      ctx.fillText('buycoffee.to/menel-records', b.x + b.w - cw - 34, cy + 2);
      img2('wsparcie/kawa_wsparcie', b.x + b.w - cw / 2 - 16, cy - 1 + Math.sin(t * 2) * 1.5, cw);
      ctx.textAlign = 'center'; return;
    }
    ctx.font = 'bold 23px Arial, sans-serif'; ctx.fillStyle = '#f2c230'; ctx.fillText('POSTAW KAWĘ', tx, cy - 9);
    ctx.font = '15px Arial, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(sub, tx, cy + 13);
    img2('wsparcie/kawa_wsparcie', b.x + b.w - cw / 2 - 12, cy - 1 + Math.sin(t * 2) * 1.5, cw);
    ctx.textAlign = 'center';
  }
  const locCell = (i, n) => ({ id: 'loc' + i, x: 560 + (i % 4) * 250, y: 238 + Math.floor(i / 4) * 262, w: 234, h: 244 });
  let menuPage = null, menuPageT = 0, menuT0 = 0, menuLast = -9, boardT0 = 0;
  function buttons() {
    if (state === 'menu' && menuPage === 'loc') return [
      ...LOCKER[lockTab][1].map((h, i, l) => locCell(i, l.length)),
      ...LOCKER.map((l, i) => ({ id: 'tab' + i, x: 560 + i * 200, y: 150, w: 188, h: 58 })), MCLOSE];
    if (state === 'menu' && menuPage === 'ach') return [MCLOSE];
    if (state === 'menu') return [
      { id: 'm', x: 60, y: 160, w: 320, h: 330 }, { id: 'k', x: 400, y: 160, w: 320, h: 330 },
      { id: 'normal', x: 60, y: 515, w: 660, h: 96 }, { id: 'daily', x: 60, y: 630, w: 660, h: 150 },
      ...MENU_TILES, { id: 'imie', x: 60, y: 800, w: 330, h: 46 }, KAWA_MENU,
      ...(NET.ok ? BOARD_TABS.map((t, i) => ({ id: 'bt' + i, x: 790 + i * 192, y: 252, w: 184, h: 36 })) : [])];
    if (state === 'over') return [
      { id: 'again', x: 50, y: 730, w: 500, h: 120 }, { id: 'share', x: 580, y: 730, w: 470, h: 120 }, { id: 'menu', x: 1080, y: 730, w: 470, h: 120 }, KAWA_OVER];
    return [];
  }
  const hitBtn = (gx, gy) => buttons().find(b => gx > b.x && gx < b.x + b.w && gy > b.y && gy < b.y + b.h);
  function pressBtn(id) {
    audio();
    if (id === 'm' || id === 'k') { female = id === 'k'; LS.set('postac', id); sfx.jump(); liveTrack(); }
    else if (id.startsWith('loc')) {
      const i = +id.slice(3);
      if (wearOk(lockTab, i)) { wear[lockTab] = i; if (lockTab === 0) hat = i; LS.set(LOCKER[lockTab][2], i); sfx.jump(); if (lockTab === 2) cupKey('ui/kawa'); } else sfx.miss();
    }
    else if (id.startsWith('tab')) { lockTab = +id.slice(3); menuPageT = 0.25; sfx.jump(); }
    else if (id === 'ach' || id === 'szafka') { menuPage = id === 'ach' ? 'ach' : 'loc'; menuPageT = 0; hideName(); sfx.jump(); }
    else if (id === 'mclose') { menuPage = null; sfx.jump(); }
    else if (id.startsWith('bt')) { NET.tab = BOARD_TABS[+id.slice(2)][0]; boardT0 = clock; sfx.jump(); netRefresh(false); }
    else if (id === 'help') openHelp();
    else if ((id === 'normal' || id === 'daily') && !LS.get('imie', '')) showName();
    else if (id === 'normal') startGame(false);
    else if (id === 'daily') startGame(true);
    else if (id === 'imie') showName();
    else if (id === 'kawa') { sfx.coin(); openKawa(); }
    else if (id === 'again') { if (overT > 0.6) startGame(daily); }
    else if (id === 'share') share();
    else if (id === 'menu') { hideName(); hideShare(); state = 'menu'; menuPage = null; reset(); }
  }
  function btn(b, label, fill, sub, size) {
    ctx.fillStyle = fill; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b.x, b.y, b.w, b.h, 14) : ctx.rect(b.x, b.y, b.w, b.h); ctx.fill(); ctx.stroke();
    outlined(label, b.x + b.w / 2, b.y + (sub ? 44 : b.h / 2 + 2), size || 40, '#ffffff');
    if (sub) { ctx.font = 'bold 25px Arial, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      sub.forEach((l, i) => ctx.fillText(l, b.x + b.w / 2, b.y + 92 + i * 34)); }
  }
  // ------------------------------------------------------------ ekran pomocy (skrócona instrukcja)
  const PAUSE_HELP = { x: 620, y: 640, w: 360, h: 80 };
  // pomoc: plansza z animowanymi kaflami kategorii; kafel otwiera opis (strony, jeśli się nie mieści)
  const HELP = [
    { name: 'STEROWANIE', sub: 'skok, ślizg, klawisze', col: ['#3a78d0', '#1d4a8c'], anim: 'ster', items: [
      ['Skok:', 'stuknij w ekran, spacja albo strzałka w górę. Po kawie możesz skoczyć drugi raz w powietrzu.'],
      ['Ślizg:', 'przesuń palcem w dół, strzałka w dół albo S - pod wiszącymi przeszkodami.'],
      ['Przytrzymanie:', 'palec (albo spacja) wciśnięty = operator stoi. Przydaje się przy przejściach przez halę.'],
      ['Stukanie:', 'przy automacie z kawą i maszynie RSP stukasz w ekran.'],
      ['Klawisze:', 'P pauza • M muzyka • L lektor • F pełny ekran • H pomoc.']] },
    { name: 'ZASADY', sub: 'maszyny, soczewki, seria', col: ['#3c9a4b', '#1f5e2a'], anim: 'zasady', items: [
      ['Włączanie maszyn:', 'skocz przy otwartej maszynie - każda włączona to +1.'],
      ['Ominięta maszyna:', '−1, a zza maszyny wyskakuje wściekły kierownik.'],
      ['Soczewki = życia:', 'masz 3. Każde uderzenie w przeszkodę zabiera jedną.'],
      ['Przeszkody:', 'te na podłodze przeskakuj, wiszące (od 10 maszyn) mijaj ślizgiem.'],
      ['Wózek i wariat z BHP:', 'wózek przeskocz; niską taśmę przeskocz, pod wysoką się prześlizgnij.'],
      ['Seria:', '10 maszyn bez ominięcia = ×2, 25 = ×3 i muzyka gangu.'],
      ['Fajrant (co 50 maszyn):', 'podsumowanie i wybór 1 z 3 kart premii. Potem tempo +5%.']] },
    { name: 'FANTY', sub: 'łap je w skoku', col: ['#c27a1e', '#7a4a10'], anim: 'fanty', items: [
      ['Fajki (od 20 maszyn):', '2 s palenia, potem 5 s wolniej. Przyłapie cię Grażyna = −5 i pytanie BHP (dobra odpowiedź +5).'],
      ['Kawa (od 30 maszyn):', '+6% tempa (najwyżej 5 pod rząd) i 8 s podwójnego skoku.'],
      ['Soczewka z maszyny:', '+2, złota +20. Jeśli spadnie - stłucze się.'],
      ['Koperta z premią:', '+10.'],
      ['Gogle noktowizyjne:', '8 s zielonego widoku bez przeszkód - tylko włączasz maszyny.'],
      ['Kanapki (śniadanie):', '+1 każda. Kto do fajrantu nic nie zje, słabiej skacze.'],
      ['Pączki (czwartek):', '+1 każdy, po 3 ciężej się biega. Przeszkody wtedy znikają.'],
      ['Karczer (co 20–30 maszyn):', 'myjesz maszynę, potem chwilę biegniesz wolniej.'],
      ['Materac (co 50 maszyn):', 'drzemka = +1 soczewka (najwyżej 3).']] },
    { name: 'STANOWISKA', sub: 'RSP, automat, kontrola', col: ['#7a5bc0', '#4a3480'], anim: 'rsp', items: [
      ['RSP 20 (co 10–16 maszyn):', 'operator staje sam. Stuknij 3× w ekran (każde wrzeciono +1), 3 szybkie w 1 s = +2.'],
      ['Pad polerski:', 'zużyty wymieniasz od razu po dobiegnięciu. 9–10 pkt = 4 uruchomienia, 6–8 = 3, 4–5 = 2, mniej = 1.'],
      ['Automat z kawą (od 30):', 'staje sam. 5 stuknięć = kawa (+1). W ciągu 1,2 s nalewania dostukaj do 14 = 3 kawy (+3). Za wolno - zjada monetę.'],
      ['Kontrola soczewki:', 'co 3.–4. budę siadasz do lampy. W 12 s wskaż rysy i plamy: wada +2, pomyłka −1, przeoczona −3.'],
      ['Buda z krzesłem:', 'gdy nie ma kontroli - po prostu przeskocz krzesło.']] },
    { name: 'LUDZIE NA HALI', sub: 'kto ci przeszkadza', col: ['#c04a2a', '#7a2a14'], anim: 'ludzie', items: [
      ['Grażyna z BHP:', 'zagląda znienacka - nie daj się złapać z fajką.'],
      ['Kierownik:', 'wychyla się zza każdej ominiętej maszyny.'],
      ['Przejście przez halę (od 12):', 'sprzątaczka, wycieczka albo kolega ze skrzynką. PRZYTRZYMAJ palec - stoisz. Puść, gdy przejdą: +2. Wpadniesz: −1 soczewka (wycieczka −5).'],
      ['Mietek z drugiej zmiany:', 'raz pomoże włączyć maszynę, raz ją podbierze.'],
      ['Audyt ISO (10 s):', 'maszyny liczą się ×2, ominięta −3. Bez wpadki +5.'],
      ['Prezes (od 70 maszyn):', '16 s wizytacji: pomyłki kosztują podwójnie, bez pomyłek +10.']] },
    { name: 'AWARIE', sub: 'kałuża, prąd, dym', col: ['#5b6470', '#323840'], anim: 'awarie', items: [
      ['Kałuża chłodziwa:', '4 s poślizgu - biegniesz szybciej.'],
      ['Awaria prądu:', 'kilka sekund ciemności - widać tylko przeszkody i okna maszyn.'],
      ['Dymiąca maszyna:', 'włącz ją = +2. Ominiesz - chmura pyłu zasłoni pół ekranu.'],
      ['Pilne zlecenie:', '8 maszyn w 20 s. Uda się +10, nie uda −3.']] },
    { name: 'KARTY PREMII', sub: '1 z 3 na fajrancie', col: ['#2a8f8a', '#15524f'], anim: 'karty', items: CARDS.map(c => [c.ic + ' ' + c.name + ':', c.txt + (c.once ? ' (raz na grę)' : '')]) },
    { name: 'KLIMATYZACJA', sub: 'mróz i upał', col: ['#2f8fc8', '#c2541e'], anim: 'klima', items: [
      ['Kiedy:', 'co 25–35 maszyn klimatyzacja wariuje na 10 s.'],
      ['Mróz −5°C:', 'granatowe bluzy, szron na maszynach, po skoku ślizgasz się po lodzie, z sufitu wiszą sople (ślizg). Każda maszyna +1.'],
      ['Upał +45°C:', 'wszystko wolniej, a podłoga się topi i klei.'],
      ['Drzemka w upale:', 'operator zasypia przy maszynie - stuknij, żeby go obudzić.'],
      ['Zimna woda:', 'w upale łap butelkę: +1 i 5 s chłodku.'],
      ['Bez uderzenia:', 'przetrwaj mróz albo upał bez uderzenia - w szafce czeka nowa bluza.']] },
    { name: 'KALENDARZ', sub: 'zima, święta, okazje', col: ['#b8323a', '#6e1a20'], anim: 'kalendarz', items: [
      ['Grudzień:', 'śnieg za oknami, od 18.12 choinka. 6.12 Mikołaj: prezenty +3, rózgi wolniej, grzeczni dostają czapkę.'],
      ['Wigilia zakładowa (22–24.12):', 'prezes z opłatkiem: +10.'],
      ['Sylwester:', 'dociągnij do północy na zegarze zmiany (113 maszyn) - fajerwerki i +20.'],
      ['Tłusty czwartek / Wielkanoc:', 'przez całą grę lecą pączki / pisanki.'],
      ['1 kwietnia:', 'przeszkody jadą w drugą stronę.'],
      ['Październik:', 'Halloween: dynie, nietoperze, pająk z BHP i cukierki.'],
      ['Okazje:', 'walentynki, Dzień Kobiet, majówka, wakacje, wrzesień (grzyby), 11 listopada (rogale), andrzejki (wosk +10).']] },
    { name: 'KARIERA', sub: 'tablica, szafka, wyzwania', col: ['#d6a21e', '#8a6410'], anim: 'kariera', items: [
      ['Stanowiska:', 'Praktykant → Operator (25) → Starszy Operator (75) → Brygadzista (150) → Mistrz Polerki (300) → Kierownik Zmiany (500).'],
      ['Legenda Zakładu:', 'tylko jedna osoba - ta na 1. miejscu tablicy miesięcznej. Spadniesz z 1. miejsca, tracisz tytuł.'],
      ['Wyzwanie dnia:', 'ta sama trasa i cel dla wszystkich danego dnia.'],
      ['Pracownik Miesiąca:', 'wspólna tablica TOP 10: miesiąc, tydzień, rekordy, wyzwanie. Korona = Pracownik Tygodnia.'],
      ['Na hali:', 'widać, kto gra teraz. Gdy ktoś wejdzie albo wskoczy na 1. miejsce - wszyscy dostają komunikat.'],
      ['Osiągnięcia i szafka:', '12 osiągnięć i rzeczy do szafki za wyniki.'],
      ['Zdjęcie i medal:', 'ZASŁUŻONY po 50 maszynach, medal po 100.'],
      ['Pochwal się:', 'obrazek z wynikiem i protokołem powypadkowym dla znajomych.']] },
  ];
  let helpOpen = false, helpCat = -1, helpPage = 0, helpT = 0, helpLast = -9;
  const HELP_TILES = HELP.map((c, i) => ({ x: 50 + (i % 5) * 304, y: 128 + Math.floor(i / 5) * 322, w: 288, h: 306 }));
  const HELP_TXT = { x: 520, y: 150, w: 1020, bottom: 770 };
  const helpBtns = () => helpCat < 0 ? [{ id: 'hclose', x: 620, y: 800, w: 360, h: 74 }]
    : [{ id: 'hprev', x: 50, y: 800, w: 330, h: 74 }, { id: 'hclose', x: 620, y: 800, w: 360, h: 74 }, { id: 'hnext', x: 1220, y: 800, w: 330, h: 74 }];
  function openHelp() { helpOpen = true; helpCat = -1; helpPage = 0; helpT = 0; sfx.jump(); }
  // podział punktów kategorii na strony (liczone tym samym zawijaniem co przy rysowaniu)
  function helpPages(ci) {
    const pages = [[]]; let y = HELP_TXT.y;
    for (const it of HELP[ci].items) {
      const y2 = helpItem(it[0], it[1], HELP_TXT.x, y, HELP_TXT.w, true);
      if (y2 - 30 > HELP_TXT.bottom && pages[pages.length - 1].length) { pages.push([]); y = HELP_TXT.y; }
      pages[pages.length - 1].push(it); y = helpItem(it[0], it[1], HELP_TXT.x, y, HELP_TXT.w, true);
    }
    return pages;
  }
  function helpOpenCat(i) { helpCat = i; helpPage = 0; helpT = 0; sfx.jump(); }
  function helpGo(d) {
    if (helpCat < 0) return;
    const n = helpPages(helpCat).length;
    if (helpPage + d >= 0 && helpPage + d < n) { helpPage += d; helpT = 0.2; sfx.jump(); return; }
    const c = helpCat + d;                      // za ostatnią stroną: następna / poprzednia kategoria
    if (c < 0 || c >= HELP.length) { helpCat = -1; helpT = 0; sfx.jump(); return; }
    helpCat = c; helpPage = d < 0 ? helpPages(c).length - 1 : 0; helpT = 0; sfx.jump();
  }
  function helpBack() { if (helpCat >= 0) { helpCat = -1; helpT = 0; sfx.jump(); } else helpOpen = false; }
  function helpPress(gx, gy) {
    const b = helpBtns().find(b => gx > b.x && gx < b.x + b.w && gy > b.y && gy < b.y + b.h);
    if (b && b.id === 'hclose') { helpOpen = false; return; }
    if (helpCat < 0) { const i = HELP_TILES.findIndex(b => gx > b.x && gx < b.x + b.w && gy > b.y && gy < b.y + b.h); if (i >= 0) helpOpenCat(i); return; }
    if (b && b.id === 'hprev') { if (helpPage > 0) helpGo(-1); else helpBack(); }
    else if (b && b.id === 'hnext') helpGo(1);
  }
  // punkt: pogrubiony początek na żółto, reszta na biało, zawijanie po słowach (dry = tylko policz wysokość)
  function helpItem(lead, rest, x, y, maxW, dry) {
    const words = [...(lead ? lead.split(' ').map(w => [w, true]) : []), ...rest.split(' ').map(w => [w, false])];
    let cx = x, cy = y;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    if (lead && !dry) { ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(x - 18, y, 6, 0, Math.PI * 2); ctx.fill(); }
    for (const [w, b] of words) {
      ctx.font = (b ? 'bold ' : '') + '28px Arial, sans-serif';
      const ww = ctx.measureText(w + ' ').width;
      if (cx + ww > x + maxW && cx > x) { cx = x; cy += 36; }
      if (!dry) { ctx.fillStyle = b ? '#f2c230' : '#ffffff'; ctx.fillText(w, cx, cy); }
      cx += ww;
    }
    return cy + 50;
  }

  // animacje kafli: środek (cx, cy), skala s (1 = kafel, ok. 1.7 = duży podgląd)
  function helpAnim(kind, cx, cy, s, t) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const fig = (key, x, y, k, flip) => { const a = IMG[key]; ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(sprite(key, k * s), -205 * k, -590 * k, a.w * k, a.h * k); ctx.restore(); };
    const img = (key, x, y, box, rot) => { const a = IMG[key], k = box / Math.max(a.w, a.h); ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(sprite(key, k * s), -a.w * k / 2, -a.h * k / 2, a.w * k, a.h * k); ctx.restore(); };
    const floor = (y, w) => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-w / 2, y, w, 4); };
    if (kind === 'ster') {                       // operator skacze, obok palec stuka w ekran
      const ph = (t * 0.8) % 1, air = ph < 0.55, h = air ? Math.sin(ph / 0.55 * Math.PI) * 58 : 0;
      floor(70, 220);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(-30, 72, 34 - h * 0.25, 6, 0, 0, Math.PI * 2); ctx.fill();
      fig(air ? 'postac/skacze' : 'postac/' + runKey(t * 0.84), -30, 70 - h, 0.24);
      const tp = (t * 0.8 + 0.45) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${1 - tp})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(78, -30, 10 + tp * 34, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f0b98f'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(70, -30 + (tp < 0.15 ? 4 : -6), 16, 52, 8) : ctx.rect(70, -26, 16, 52); ctx.fill(); ctx.stroke();
    } else if (kind === 'zasady') {              // maszyna, operator włącza, +1 i 3 soczewki
      floor(78, 230);
      const m = 'maszyny/sm80_pracuje', a = IMG[m], k = 0.2;
      ctx.drawImage(sprite(m, k * s), -100, 78 - a.h * k, a.w * k, a.h * k);
      const ph = (t * 0.7) % 1, h = ph < 0.5 ? Math.sin(ph / 0.5 * Math.PI) * 40 : 0;
      fig(ph < 0.5 ? 'postac/skacze' : 'postac/stoi', 80, 78 - h, 0.2, true);
      if (ph > 0.25 && ph < 0.95) { const q = (ph - 0.25) / 0.7; ctx.save(); ctx.globalAlpha *= 1 - q; outlined('+1', 0, -60 - q * 40, 34, '#4cc35a'); ctx.restore(); }
      for (let i = 0; i < 3; i++) img('ui/soczewka_pelna', -70 + i * 44, -88, 34 + Math.sin(t * 4 + i) * 3);
    } else if (kind === 'fanty') {               // karuzela fantów
      const K = ['ui/paczka_papierosow', 'ui/kawa', 'ui/paczek', 'ui/koperta', 'ui/soczewka_pelna', 'ui/nvg', 'ui/kanapka', 'ui/materac'];
      const list = K.map((k, i) => { const a = t * 0.9 + i / K.length * Math.PI * 2; return [k, Math.cos(a) * 95, Math.sin(a) * 26, Math.sin(a)]; }).sort((p, q) => p[3] - q[3]);
      for (const [k, x, y, z] of list) { ctx.save(); ctx.globalAlpha *= 0.55 + 0.45 * (z + 1) / 2; img(k, x, y - 4 + Math.sin(t * 3 + x) * 4, 46 + z * 16); ctx.restore(); }
    } else if (kind === 'rsp') {                 // RSP i stuknięcia nad wrzecionami
      const m = 'maszyny/rsp20', a = IMG[m], k = 0.24;
      floor(80, 260);
      ctx.drawImage(sprite(m, k * s), -a.w * k / 2, 80 - a.h * k, a.w * k, a.h * k);
      const n = Math.floor(t * 2.2) % 4;
      for (let i = 0; i < 3; i++) {
        const x = -62 + i * 62, y = -24, on = i < n;
        ctx.fillStyle = on ? '#4cc35a' : 'rgba(255,255,255,0.25)'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (i === n - 1) { const q = (t * 2.2) % 1; ctx.strokeStyle = `rgba(255,255,255,${1 - q})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 14 + q * 26, 0, Math.PI * 2); ctx.stroke(); }
      }
    } else if (kind === 'ludzie') {              // Grażyna wychyla się zza maszyny
      floor(80, 240);
      const p = (Math.sin(t * 1.6) + 1) / 2, ga = IMG['postac/grazyna'], kg = 0.24;
      ctx.save(); ctx.translate(20 - p * 30, 80); ctx.rotate(-p * 0.45); ctx.scale(-1, 1); ctx.drawImage(sprite('postac/grazyna', kg * s), -205 * kg, -590 * kg, ga.w * kg, ga.h * kg); ctx.restore();
      const m = 'maszyny/slp120_otwarta', a = IMG[m], k = 0.2;
      ctx.drawImage(sprite(m, k * s), -20, 80 - a.h * k, a.w * k, a.h * k);
      if (p > 0.7) { ctx.save(); ctx.globalAlpha *= (p - 0.7) / 0.3; outlined('!', -80, -70, 44, '#e1302b'); ctx.restore(); }
    } else if (kind === 'awarie') {              // dymiąca maszyna, mrugające światło, kałuża
      floor(80, 240);
      const m = 'maszyny/spm140_otwarta', a = IMG[m], k = 0.2;
      ctx.drawImage(sprite(m, k * s), -a.w * k / 2, 80 - a.h * k, a.w * k, a.h * k);
      ctx.fillStyle = 'rgba(80,160,220,0.55)'; ctx.beginPath(); ctx.ellipse(-70, 84, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 5; i++) { const q = (t * 0.5 + i / 5) % 1; ctx.fillStyle = `rgba(120,120,120,${0.6 * (1 - q)})`; ctx.beginPath(); ctx.arc(20 + Math.sin(q * 6 + i) * 10, -60 - q * 50, 8 + q * 18, 0, Math.PI * 2); ctx.fill(); }
      if (Math.sin(t * 7) + Math.sin(t * 2.3) > 1.3) { ctx.fillStyle = 'rgba(5,6,10,0.7)'; ctx.fillRect(-140, -110, 280, 200); }
    } else if (kind === 'karty') {               // wachlarz trzech kart
      const fan = 0.22 + Math.sin(t * 1.5) * 0.08;
      [-1, 1, 0].forEach(i => {
        const c = CARDS[(i + 1 + Math.floor(t / 3)) % CARDS.length];
        ctx.save(); ctx.translate(i * 52, 60 - (i === 0 ? 14 + Math.sin(t * 3) * 6 : 0)); ctx.rotate(i * fan);
        ctx.fillStyle = i === 0 ? '#f2c230' : '#f7f2e4'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-44, -130, 88, 124, 10) : ctx.rect(-44, -130, 88, 124); ctx.fill(); ctx.stroke();
        ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1b1714'; ctx.fillText(c.ic, 0, -76);
        ctx.fillStyle = 'rgba(27,23,20,0.4)'; ctx.fillRect(-28, -40, 56, 5); ctx.fillRect(-22, -30, 44, 5);
        ctx.restore();
      });
    } else if (kind === 'klima') {               // pilot, na zmianę śnieg i fale upału
      const cold = Math.floor(t / 2.5) % 2 === 0;
      if (cold) for (let i = 0; i < 14; i++) { const q = (t * 0.4 + i * 0.137) % 1; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(-120 + (i * 37) % 240 + Math.sin(t + i) * 8, -100 + q * 190, 3 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(255,170,60,0.8)'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); for (let y = 80; y > -100; y -= 6) ctx.lineTo(-90 + i * 60 + Math.sin(y * 0.08 + t * 6) * 8, y); ctx.stroke(); } }
      img('ui/pilot', -30, 0, 110, Math.sin(t * 2) * 0.15);
      outlined(cold ? '−5°C' : '+45°C', 70, -10, 34, cold ? '#9fdcff' : '#ffb25a');
    } else if (kind === 'kalendarz') {           // kartka z kalendarza i okazje dookoła
      const K = ['ui/prezent', 'ui/dynia', 'ui/paczek', 'ui/jajko', 'ui/serce', 'ui/tulipan'];
      K.forEach((k, i) => { const a = t * 0.8 + i / K.length * Math.PI * 2; img(k, Math.cos(a) * 105, Math.sin(a) * 62, 38); });
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-46, -50, 92, 100, 8) : ctx.rect(-46, -50, 92, 100); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d6312b'; ctx.fillRect(-44, -48, 88, 26);
      const days = [6, 24, 31, 1, 14, 11], d = days[Math.floor(t / 1.4) % days.length], fl = (t / 1.4) % 1;
      ctx.save(); ctx.translate(0, 14); ctx.scale(1, fl < 0.12 ? fl / 0.12 : 1); outlined(String(d), 0, 0, 44, '#1b1714'); ctx.restore();
    } else if (kind === 'kariera') {             // podium, korona, obracający się medal
      ctx.fillStyle = '#9aa0a6'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3;
      [[-70, 40, '#cfd6de', '2'], [0, 20, '#f2c94c', '1'], [70, 54, '#d08a4e', '3']].forEach(([x, y, c, n]) => { ctx.fillStyle = c; ctx.fillRect(x - 32, y, 64, 80 - y); ctx.strokeRect(x - 32, y, 64, 80 - y); outlined(n, x, y + 22, 24, '#ffffff'); });
      img('ui/glowa_korona', 0, -40 + Math.sin(t * 3) * 6, 70);
      const sq = Math.abs(Math.cos(t * 1.6)); ctx.save(); ctx.translate(-70, -8); ctx.scale(0.3 + 0.7 * sq, 1); medalDisc(0, 0, 20); ctx.restore();
      for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - q; outlined('★', 70 + Math.sin(i * 2) * 20, 30 - q * 80, 22, '#f2c230'); ctx.restore(); }
    }
    ctx.restore();
  }

  function drawHelp(t) {
    const dt = Math.min(0.1, Math.max(0, t - helpLast)); helpLast = t; helpT += dt;
    ctx.fillStyle = '#14110f'; ctx.fillRect(0, 0, W, H);
    const B = helpBtns();
    if (helpCat < 0) {
      outlined('POMOC', W / 2, 56, 52, '#f2c230');
      txt('wybierz temat', W / 2, 100, 'bold 22px Arial, sans-serif', '#c9c4ba', 'center');
      HELP.forEach((c, i) => {
        const b = HELP_TILES[i], p = easeOut(clamp01((helpT - i * 0.05) / 0.35)); if (p <= 0) return;
        const fl = Math.sin(t * 1.5 + i * 0.9) * 3;
        ctx.save(); ctx.globalAlpha = p; ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + fl); ctx.scale(0.85 + 0.15 * p, 0.85 + 0.15 * p); ctx.translate(-b.x - b.w / 2, -b.y - b.h / 2);
        card(b.x, b.y, b.w, b.h, 22, c.col[0], c.col[1], 'rgba(255,255,255,0.35)', 3);
        shine(b.x, b.y, b.w, b.h, 22, t / 6 + i * 0.1);
        ctx.save(); rrect(b.x + 3, b.y + 3, b.w - 6, 206, 20); ctx.clip();
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(b.x, b.y, b.w, 210);
        helpAnim(c.anim, b.x + b.w / 2, b.y + 108, 0.92, t + i * 0.37);
        ctx.restore();
        outlined(c.name, b.x + b.w / 2, b.y + 238, c.name.length > 12 ? 25 : 29, '#ffffff');
        txt(c.sub, b.x + b.w / 2, b.y + 276, 'bold 19px Arial, sans-serif', 'rgba(255,255,255,0.88)', 'center', b.w - 16);
        ctx.restore();
      });
      btn(B[0], 'ZAMKNIJ', '#c04a2a');
      return;
    }
    const c = HELP[helpCat], pages = helpPages(helpCat), pg = pages[Math.min(helpPage, pages.length - 1)], a = easeOut(clamp01(helpT / 0.3));
    // lewy panel: duża animacja i tytuł kategorii
    card(50, 40, 420, 730, 24, c.col[0], c.col[1], 'rgba(255,255,255,0.35)', 3);
    ctx.save(); rrect(53, 43, 414, 400, 21); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(50, 40, 420, 404);
    helpAnim(c.anim, 260, 250, 1.6, t); ctx.restore();
    const words = c.name.split(' ');
    words.forEach((w, i) => outlined(w, 260, 500 + i * 52 - (words.length - 1) * 26, 44, '#ffffff'));
    txt(c.sub, 260, 600, 'bold 24px Arial, sans-serif', 'rgba(255,255,255,0.9)', 'center', 380);
    txt('temat ' + (helpCat + 1) + ' z ' + HELP.length + (pages.length > 1 ? '  •  strona ' + (helpPage + 1) + '/' + pages.length : ''), 260, 735, 'bold 19px Arial, sans-serif', 'rgba(255,255,255,0.75)', 'center');
    // prawa strona: punkty, wjeżdżają po kolei
    let y = HELP_TXT.y;
    pg.forEach((it, i) => {
      const p = easeOut(clamp01((helpT - 0.05 - i * 0.05) / 0.3));
      ctx.save(); ctx.globalAlpha = p * a; ctx.translate((1 - p) * 40, 0);
      y = helpItem(it[0], it[1], HELP_TXT.x, y, HELP_TXT.w);
      ctx.restore();
    });
    const last = helpCat === HELP.length - 1 && helpPage >= pages.length - 1;
    btn(B[0], helpPage > 0 ? '◀ WSTECZ' : '◀ TEMATY', '#5b6470', null, 34);
    btn(B[1], 'ZAMKNIJ', '#c04a2a');
    btn(B[2], helpPage < pages.length - 1 ? 'DALEJ ▶' : last ? 'TEMATY ▶' : 'NASTĘPNY ▶', '#4cc35a', null, 34);
  }

  // ------------------------------------------------------------ menu: kafle, tablica TOP 10, NA HALI
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  // półprzezroczysta karta z cieniem i delikatnym gradientem
  function card(x, y, w, h, r, top, bot, edge, lw) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; rrect(x, y, w, h, r); ctx.fill();
    ctx.restore();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = lw || 3; rrect(x, y, w, h, r); ctx.stroke(); }
  }
  // błysk przesuwający się po karcie co kilka sekund
  function shine(x, y, w, h, r, ph) {
    const p = ph % 1; if (p > 0.35) return;
    const sx = x - w * 0.5 + (p / 0.35) * w * 2;
    ctx.save(); rrect(x, y, w, h, r); ctx.clip();
    const g = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.translate(sx, y + h / 2); ctx.rotate(0.35); ctx.fillRect(-60, -h, 120, h * 2);
    ctx.restore();
  }
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  function txt(str, x, y, font, col, align, maxW) {
    ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    maxW ? ctx.fillText(str, x, y, maxW) : ctx.fillText(str, x, y);
  }

  // ---- NA HALI: duża liczba + ludziki, które wbiegają, gdy ktoś wejdzie
  let liveFig = [], liveShown = 0, livePop = -9;
  function livePeople() {
    const me = { key: LIVE.key, n: String(LS.get('imie', '') || 'TY').toUpperCase(), k: female, me: true };
    if (!LIVE.ok) return [me];
    return [me, ...[...LIVE.who.entries()].filter(([k]) => k !== LIVE.key).map(([k, n]) => ({ key: k, n: n || '???', k: LIVE.fem.get(k) === 1 }))];
  }
  function drawLive(t, dt) {
    const x = 770, y = 22, w = 800, h = 150, on = LIVE.ok, n = on ? liveCount() : 1;
    card(x, y, w, h, 22, 'rgba(20,52,74,0.92)', 'rgba(14,30,44,0.94)', '#7fd3ff', 3);
    shine(x, y, w, h, 22, t / 6 + 0.5);
    if (n !== liveShown) { if (n > liveShown && liveShown > 0) livePop = t; liveShown = n; }
    // lewa część: liczba
    const pp = clamp01((t - livePop) / 0.6), pop = 1 + (pp < 1 ? Math.sin(pp * Math.PI) * 0.35 : 0);
    txt('NA HALI', x + 120, y + 30, '900 24px "Arial Black", Arial, sans-serif', '#7fd3ff', 'center');
    ctx.save(); ctx.translate(x + 120, y + 84); ctx.scale(pop, pop);
    outlined(String(n), 0, 0, 74, '#ffffff'); ctx.restore();
    if (pp < 1) { ctx.strokeStyle = `rgba(127,211,255,${1 - pp})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + 120, y + 84, 40 + pp * 70, 0, Math.PI * 2); ctx.stroke(); outlined('+1', x + 190, y + 60 - pp * 30, 30, '#4cc35a'); }
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.fillStyle = on ? `rgba(76,195,90,${0.45 + pulse * 0.55})` : '#8a8f94';
    ctx.beginPath(); ctx.arc(x + 62, y + 130, 8 + (on ? pulse * 2 : 0), 0, Math.PI * 2); ctx.fill();
    txt(on ? (n > 1 ? 'GRA TERAZ' : 'TYLKO TY') : 'OFFLINE', x + 78, y + 131, 'bold 19px Arial, sans-serif', on ? '#bfffd0' : '#9aa0a6');
    ctx.strokeStyle = 'rgba(127,211,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 240, y + 18); ctx.lineTo(x + 240, y + h - 18); ctx.stroke();
    // prawa część: ludziki (wbiegają z prawej, wychodzą w prawo)
    const ppl = livePeople(), MAXF = 7, slots = ppl.slice(0, MAXF), sx0 = x + 290, step = 72, floorY = y + 124;
    for (const f of liveFig) f.gone = !slots.some(p => p.key === f.key);
    slots.forEach((p, i) => {
      let f = liveFig.find(f => f.key === p.key);
      if (!f) { f = { key: p.key, x: x + w + 40, t: 0 }; liveFig.push(f); }
      Object.assign(f, { n: p.n, k: p.k, me: p.me, tx: sx0 + i * step, gone: false });
    });
    for (const f of liveFig) {
      if (f.gone) f.tx = x + w + 60;
      const d = f.tx - f.x; f.walk = Math.abs(d) > 2; f.x += Math.sign(d) * Math.min(Math.abs(d), 320 * dt); f.t += dt;
    }
    liveFig = liveFig.filter(f => !(f.gone && f.x >= x + w + 50));
    ctx.save(); rrect(x + 244, y + 4, w - 250, h - 8, 18); ctx.clip();
    for (const f of liveFig) {
      const pre = f.k ? 'postac/k_' : 'postac/', k = 0.165;
      const key = f.walk ? pre + runKey(f.t) : pre + 'stoi';
      const a = IMG[key], bob = f.walk ? 0 : Math.abs(Math.sin(t * 2.2 + f.x * 0.05)) * -3;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(f.x, floorY, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(f.x, floorY + bob); if (f.walk && f.tx < f.x) ctx.scale(-1, 1);
      ctx.drawImage(sprite(f.me ? dressed(key) : key, k), -205 * k, -590 * k, a.w * k, a.h * k); ctx.restore();
      if (f.me && !f.walk) { ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(f.x - 8, floorY - 112); ctx.lineTo(f.x + 8, floorY - 112); ctx.lineTo(f.x, floorY - 102); ctx.fill(); }
      txt(f.me ? 'TY' : String(f.n).slice(0, 8), f.x, floorY + 14, 'bold 13px Arial, sans-serif', f.me ? '#f2c230' : '#ffffff', 'center', step - 6);
    }
    ctx.restore();
    if (ppl.length > MAXF) outlined('+' + (ppl.length - MAXF), x + w - 34, y + 76, 30, '#7fd3ff');
    if (!on) txt('brak połączenia z halą', x + 560, y + 70, 'bold 18px Arial, sans-serif', '#9aa0a6', 'center');
  }

  // ---- tablica PRACOWNIK MIESIĄCA: 10 miejsc, wiersze wjeżdżają po kolei
  const PODIUM = ['#f2c94c', '#cfd6de', '#d08a4e'];
  function drawBoardTop10(t, B) {
    const x = 770, y = 188, w = 800, h = 428, online = NET.ok, rows = online ? NET.rows[NET.tab] : board;
    card(x, y, w, h, 22, 'rgba(36,32,28,0.93)', 'rgba(22,19,17,0.95)', '#f2c230', 3);
    outlined('PRACOWNIK MIESIĄCA', x + w / 2, y + 36, 36, '#f2c230');
    if (online) B.filter(b => b.id.startsWith('bt')).forEach(b => {
      const on = BOARD_TABS[+b.id.slice(2)][0] === NET.tab;
      ctx.fillStyle = on ? '#2a64b8' : 'rgba(255,255,255,0.08)'; rrect(b.x, b.y, b.w, b.h, 18); ctx.fill();
      txt(BOARD_TABS[+b.id.slice(2)][1], b.x + b.w / 2, b.y + b.h / 2 + 1, 'bold 17px Arial, sans-serif', on ? '#ffffff' : '#9aa0a6', 'center');
    });
    else txt('tablica na tym urządzeniu', x + w / 2, y + 82, 'bold 18px Arial, sans-serif', '#9aa0a6', 'center');
    const me = String(LS.get('imie', '') || '').toUpperCase();
    if (!rows.length) { txt(online && NET.tab === 'dzien' ? 'Dziś nikt jeszcze nie grał wyzwania.' : online && NET.tab === 'tydz' ? 'W tym tygodniu jeszcze nikt nie grał.' : 'Tablica pusta. Zapisz się pierwszy!', x + w / 2, y + 200, 'bold 24px Arial, sans-serif', '#9aa0a6', 'center'); return; }
    rows.slice(0, 10).forEach((e, i) => {
      const ry = y + 128 + i * 30, p = easeOut(clamp01((t - boardT0 - i * 0.06) / 0.4));
      if (p <= 0) return;
      ctx.save(); ctx.globalAlpha = p; ctx.translate((1 - p) * 80, 0);
      const mine = me && String(e.n).toUpperCase() === me;
      if (mine) { ctx.fillStyle = 'rgba(42,100,184,0.45)'; rrect(x + 16, ry - 14, w - 32, 28, 8); ctx.fill(); }
      else if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; rrect(x + 16, ry - 14, w - 32, 28, 8); ctx.fill(); }
      if (i < 3) {
        ctx.fillStyle = PODIUM[i]; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 42, ry, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (i === 0) { const gl = 0.5 + 0.5 * Math.sin(t * 4); ctx.fillStyle = `rgba(255,255,255,${0.4 + gl * 0.5})`; ctx.beginPath(); ctx.arc(x + 38, ry - 4, 3.5, 0, Math.PI * 2); ctx.fill(); }
        txt(String(i + 1), x + 42, ry + 1, 'bold 15px Arial, sans-serif', '#1b1714', 'center');
      } else txt(String(i + 1), x + 42, ry + 1, 'bold 18px Arial, sans-serif', '#9aa0a6', 'center');
      const nm = String(e.n).slice(0, 14);
      ctx.font = 'bold 23px "Courier New", monospace'; const nw = ctx.measureText(nm).width;
      txt(nm, x + 70, ry + 1, 'bold 23px "Courier New", monospace', i === 0 ? '#f2c230' : mine ? '#bfe3ff' : '#ffffff');
      if (online && (e.n === NET.crown || (NET.tab === 'tydz' && i === 0))) drawCrown(x + 92 + nw, ry - 2, e.n === NET.crown);
      { const rr = rowRank(e); txt(rr, x + 420, ry + 2, 'bold 16px Arial, sans-serif', rr === LEGEND ? '#f2c230' : '#9aa0a6'); }
      txt(String(e.s), x + w - 34, ry + 1, 'bold 24px "Courier New", monospace', '#3dff6a', 'right');
      ctx.restore();
    });
  }

  // ---- kafle: POMOC, OSIĄGNIĘCIA, SZAFKA
  function drawTiles(t) {
    const got = ACH.filter(a => achieved[a[0]]).length;
    let own = 0, all = 0; LOCKER.forEach(([, list]) => { all += list.length; own += list.filter(h => h[3](bestEver)).length; });
    const T = [
      ['POMOC', 'jak grać', '#2a64b8', '#173d78'],
      ['OSIĄGNIĘCIA', got + ' / ' + ACH.length, '#3c9a4b', '#1f5e2a'],
      ['SZAFKA', own + ' / ' + all + ' rzeczy', '#c27a1e', '#7a4a10']];
    MENU_TILES.forEach((b, i) => {
      const [name, sub, c0, c1] = T[i], fl = Math.sin(t * 1.6 + i * 1.3) * 4, by = b.y + fl;
      card(b.x, by, b.w, b.h, 24, c0, c1, 'rgba(255,255,255,0.35)', 3);
      shine(b.x, by, b.w, b.h, 24, t / 5 + i * 0.27);
      const cx = b.x + b.w / 2, cy = by + 82;
      if (i === 0) {                       // znak zapytania w kółku, kołysze się
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 2.4) * 0.12);
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        outlined('?', 0, 4, 66, '#2a64b8'); ctx.restore();
      } else if (i === 1) {                // medal z obracającym się błyskiem + pasek postępu
        const sq = Math.abs(Math.cos(t * 1.4));
        ctx.save(); ctx.translate(cx, cy - 6); ctx.scale(0.35 + 0.65 * sq, 1);
        ctx.fillStyle = '#d6312b'; ctx.beginPath(); ctx.moveTo(-26, -64); ctx.lineTo(-6, -30); ctx.lineTo(6, -30); ctx.lineTo(26, -64); ctx.closePath(); ctx.fill();
        medalDisc(0, 4, 40); ctx.restore();
        const pw = b.w - 70, px = b.x + 35, py = by + 128;
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(px, py, pw, 12, 6); ctx.fill();
        ctx.fillStyle = '#f2c230'; rrect(px, py, Math.max(12, pw * got / ACH.length), 12, 6); ctx.fill();
      } else {                             // szafka z uchylonymi drzwiczkami, w środku czapka
        const op = 0.5 + 0.5 * Math.sin(t * 1.8);
        ctx.fillStyle = '#8d97a2'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; rrect(cx - 40, cy - 58, 80, 116, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3a3f46'; ctx.fillRect(cx - 32, cy - 50, 64, 100);
        if (hat) { const hk = HATS[hat][0], a = IMG[hk]; ctx.drawImage(sprite(hk, 0.5), 0, 0, a.w * 0.5 * Q, 100 * Q, cx - 30, cy - 44, 60, 60 * 100 / (a.w * 0.5)); }
        else { ctx.fillStyle = '#f7f6f0'; ctx.fillRect(cx - 20, cy - 30, 40, 50); }
        const dw = 64 * (1 - op * 0.7);
        ctx.fillStyle = '#a7b1bb'; ctx.beginPath(); ctx.moveTo(cx - 36, cy - 54); ctx.lineTo(cx - 36 + dw, cy - 54 - op * 8); ctx.lineTo(cx - 36 + dw, cy + 54 + op * 8); ctx.lineTo(cx - 36, cy + 54); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx - 30, cy - 40 + k * 8); ctx.lineTo(cx - 36 + dw - 6, cy - 40 + k * 8 - op * 3); ctx.stroke(); }
      }
      outlined(name, cx, by + 166, 30, '#ffffff', 'center');
      txt(sub, cx, by + 198, 'bold 20px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
    });
  }

  // ---- plansze otwierane z kafli
  function pageFrame(title, sub) {
    const a = easeOut(clamp01(menuPageT / 0.25));
    ctx.fillStyle = `rgba(20,17,15,${0.975 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    outlined(title, W / 2, 70 - (1 - a) * 30, 50, '#f2c230');
    if (sub) txt(sub, W / 2, 112, 'bold 22px Arial, sans-serif', '#c9c4ba', 'center');
    return a;
  }
  function drawAchPage(t) {
    const got = ACH.filter(a => achieved[a[0]]).length;
    pageFrame('OSIĄGNIĘCIA ' + got + ' / ' + ACH.length, 'złote soczewki: ' + LS.get('zlote', 0));
    const pw = 600, px = W / 2 - pw / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(px, 134, pw, 16, 8); ctx.fill();
    ctx.fillStyle = '#4cc35a'; rrect(px, 134, Math.max(16, pw * got / ACH.length * easeOut(clamp01(menuPageT / 0.8))), 16, 8); ctx.fill();
    ACH.forEach(([id, name, desc], i) => {
      const c = i % 4, r = Math.floor(i / 4), bx = 70 + c * 370, by = 180 + r * 200, on = !!achieved[id];
      const p = easeOut(clamp01((menuPageT - 0.1 - i * 0.04) / 0.35));
      if (p <= 0) return;
      ctx.save(); ctx.globalAlpha *= p; ctx.translate(bx + 175, by + 90); ctx.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p); ctx.translate(-bx - 175, -by - 90);
      card(bx, by, 350, 180, 20, on ? 'rgba(242,194,48,0.32)' : 'rgba(255,255,255,0.07)', on ? 'rgba(150,110,20,0.32)' : 'rgba(255,255,255,0.03)', on ? '#f2c230' : '#5b6470', 3);
      if (on) shine(bx, by, 350, 180, 20, t / 4 + i * 0.13);
      const sq = on ? 0.55 + 0.45 * Math.abs(Math.cos(t * 1.2 + i)) : 1;
      ctx.save(); ctx.translate(bx + 56, by + 64); ctx.scale(sq, 1); medalDisc(0, 0, 30); ctx.restore();
      if (!on) { ctx.fillStyle = 'rgba(30,30,30,0.78)'; ctx.beginPath(); ctx.arc(bx + 56, by + 64, 33, 0, Math.PI * 2); ctx.fill(); outlined('🔒', bx + 56, by + 66, 24, '#ffffff'); }
      txt(name, bx + 102, by + 52, 'bold 24px Arial, sans-serif', on ? '#f2c230' : '#a0a5aa', 'left', 236);
      ctx.font = '19px Arial, sans-serif';
      wrap(desc, 236).slice(0, 3).forEach((l, k) => txt(l, bx + 102, by + 88 + k * 24, '19px Arial, sans-serif', on ? '#ffffff' : '#8a8f94'));
      txt(on ? '✔ ZDOBYTE' : 'jeszcze nie', bx + 175, by + 158, 'bold 16px Arial, sans-serif', on ? '#4cc35a' : '#6d7177', 'center');
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    btn(MCLOSE, 'ZAMKNIJ', '#c04a2a');
  }
  function drawLockItem(tab, i, b) {
    const list = LOCKER[tab][1], it = list[i], ok = wearOk(tab, i);
    ctx.globalAlpha *= ok ? 1 : 0.35;
    if (tab === 0) {
      if (i > 0) ctx.drawImage(sprite(it[0], 0.5), 0, 0, IMG[it[0]].w * 0.5 * Q, 100 * Q, b.x + 2, b.y + 4, b.w - 4, 100 * (b.w - 4) / 130);
      else outlined('—', b.x + b.w / 2, b.y + 44, 34, '#9aa0a6');
    } else if (tab === 1) drawSlipIcon(b.x + b.w / 2, b.y + 44, it[0] === '#fefefe' ? '#ffffff' : it[0]);
    else if (tab === 2) { const key = cupKey('ui/kawa', i), a = IMG[key], k = 0.44; ctx.drawImage(sprite(key, k), b.x + b.w / 2 - a.w * k / 2, b.y + 4, a.w * k, a.h * k); }
    else if (tab === 4) drawShirtIcon(b.x + b.w / 2, b.y + 44, it[0] || '#f7f6f0', !!it[0]);
    else if (i > 0) drawSticker(it[0], b.x + b.w / 2, b.y + 42, it[0] === 'pasek' ? 30 : 32);
    else outlined('—', b.x + b.w / 2, b.y + 44, 34, '#9aa0a6');
  }
  function drawLocPage(t, B) {
    let own = 0, all = 0; LOCKER.forEach(([, list]) => { all += list.length; own += list.filter(h => h[3](bestEver)).length; });
    pageFrame('SZAFKA', 'masz ' + own + ' z ' + all + ' rzeczy • stuknij, żeby założyć');
    // podgląd postaci
    card(70, 150, 440, 620, 24, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)', '#6d7177', 3);
    const key = female ? 'postac/k_stoi' : 'postac/stoi', k = 0.92, bob = Math.abs(Math.sin(t * 2.2)) * -8;
    const px = 290 - 205 * k, py = 740 - 574 * k + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(290, 742, 110, 14, 0, 0, Math.PI * 2); ctx.fill();
    draw(dressed(key), px, py, k); drawHat('stoi', px, py, k); drawChest('stoi', px, py, k);
    B.filter(b => b.id.startsWith('tab')).forEach(b => {
      const i = +b.id.slice(3), on = i === lockTab, list = LOCKER[i][1], owned = list.filter(h => h[3](bestEver)).length;
      ctx.fillStyle = on ? '#f2c230' : 'rgba(255,255,255,0.08)'; ctx.strokeStyle = on ? '#1b1714' : '#6d7177'; ctx.lineWidth = 3;
      rrect(b.x, b.y, b.w, b.h, 29); ctx.fill(); ctx.stroke();
      txt(LOCKER[i][0] + ' ' + owned + '/' + list.length, b.x + b.w / 2, b.y + b.h / 2 + 1, 'bold 19px Arial, sans-serif', on ? '#1b1714' : '#ffffff', 'center', b.w - 10);
    });
    B.filter(b => b.id.startsWith('loc')).forEach(b => {
      const i = +b.id.slice(3), it = LOCKER[lockTab][1][i], ok = wearOk(lockTab, i), sel = (lockTab === 0 ? hat : wear[lockTab]) === i;
      const p = easeOut(clamp01((menuPageT - 0.08 - i * 0.05) / 0.3)); if (p <= 0) return;
      ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 30);
      card(b.x, b.y, b.w, b.h, 20, sel ? 'rgba(242,194,48,0.35)' : 'rgba(255,255,255,0.08)', sel ? 'rgba(160,120,20,0.3)' : 'rgba(255,255,255,0.03)', sel ? '#f2c230' : '#6d7177', sel ? 5 : 3);
      if (sel) shine(b.x, b.y, b.w, b.h, 20, t / 3);
      const s = 1.55, wob = sel ? Math.sin(t * 3) * 0.06 : 0;
      ctx.save(); ctx.translate(b.x + b.w / 2, b.y + 98); ctx.rotate(wob); ctx.scale(s, s); drawLockItem(lockTab, i, { x: -60, y: -56, w: 120, h: 112 }); ctx.restore();
      txt(ok ? it[1] : it[2], b.x + b.w / 2, b.y + b.h - 26, 'bold 17px Arial, sans-serif', ok ? '#ffffff' : '#9aa0a6', 'center', b.w - 14);
      if (!ok) outlined('🔒', b.x + b.w - 26, b.y + 26, 24, '#ffffff');
      if (sel) outlined('✔', b.x + 26, b.y + 28, 26, '#4cc35a');
      ctx.restore();
    });
    btn(MCLOSE, 'ZAMKNIJ', '#c04a2a');
  }

  function drawMenu(t) {
    const dt = Math.min(0.1, Math.max(0, t - menuLast));
    if (t - menuLast > 0.5) { menuT0 = t; boardT0 = t; }
    menuLast = t;
    const B = buttons();
    if (menuPage) {
      menuPageT += dt;
      ctx.save(); if (menuPage === 'ach') drawAchPage(t); else drawLocPage(t, B); ctx.restore();
      drawVersion(); return;
    }
    const tm = t - menuT0, ent = i => easeOut(clamp01((tm - i * 0.07) / 0.45));
    panel(0, H, 0.55);
    // lewa kolumna
    ctx.save(); ctx.globalAlpha = ent(0);
    outlined('KTO DZIŚ PRACUJE?', 390, 122, 46, '#f2c230');
    ctx.restore();
    for (const b of B.slice(0, 2)) {
      const sel = (b.id === 'k') === female, e = ent(b.id === 'k' ? 2 : 1);
      ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 40);
      card(b.x, b.y, b.w, b.h, 22, sel ? 'rgba(242,194,48,0.38)' : 'rgba(255,255,255,0.10)', sel ? 'rgba(120,90,20,0.45)' : 'rgba(255,255,255,0.03)', sel ? '#f2c230' : '#6d7177', sel ? 6 : 3);
      if (sel) shine(b.x, b.y, b.w, b.h, 22, t / 4);
      const key = b.id === 'k' ? 'postac/k_stoi' : 'postac/stoi', k = 0.5;
      const px = b.x + b.w / 2 - 205 * k, py = b.y + 272 - 574 * k + (sel ? Math.abs(Math.sin(t * 4)) * -6 : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + 274, 60, 9, 0, 0, Math.PI * 2); ctx.fill();
      draw(dressed(key), px, py, k); drawHat('stoi', px, py, k); drawChest('stoi', px, py, k);
      outlined(b.id === 'k' ? 'OPERATORKA' : 'OPERATOR', b.x + b.w / 2, b.y + b.h - 30, 32, sel ? '#f2c230' : '#ffffff');
      ctx.restore();
    }
    { const b = B[2], e = ent(3), pul = 1 + Math.sin(t * 3) * 0.015;
      ctx.save(); ctx.globalAlpha = e; ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (1 - e) * 40); ctx.scale(pul, pul); ctx.translate(-b.x - b.w / 2, -b.y - b.h / 2);
      card(b.x, b.y, b.w, b.h, 22, '#5fd06d', '#2f8f3d', '#1b1714', 5); shine(b.x, b.y, b.w, b.h, 22, t / 3.5);
      outlined('▶  ZWYKŁA ZMIANA', b.x + b.w / 2, b.y + b.h / 2 + 2, 40, '#ffffff'); ctx.restore(); }
    { const b = B[3], e = ent(4), g = GOALS[((dayNo() % GOALS.length) + GOALS.length) % GOALS.length], done = LS.get('wyzwanie', '') === today();
      ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 40);
      card(b.x, b.y, b.w, b.h, 22, '#3a78d0', '#1d4a8c', '#1b1714', 5); shine(b.x, b.y, b.w, b.h, 22, t / 4.5 + 0.4);
      outlined('★ WYZWANIE DNIA', b.x + b.w / 2, b.y + 40, 36, '#ffffff');
      txt('Ta sama trasa dla wszystkich (' + today() + ')', b.x + b.w / 2, b.y + 86, 'bold 23px Arial, sans-serif', '#dbe8ff', 'center', b.w - 30);
      txt('Cel: ' + g.txt + (done ? '  ✔' : ''), b.x + b.w / 2, b.y + 120, 'bold 23px Arial, sans-serif', done ? '#bfffd0' : '#ffffff', 'center', b.w - 30);
      ctx.restore(); }
    netRefresh(false);
    if (!LS.get('imie', '') && !nameOpen && !helpOpen) showName();
    { const nb = B.find(b => b.id === 'imie'), nm = LS.get('imie', '');
      ctx.save(); ctx.globalAlpha = ent(5);
      card(nb.x, nb.y, nb.w, nb.h, 23, 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0.06)', '#6d7177', 3);
      outlined(nm ? '✎ ' + nm : '✎ PODAJ IMIĘ', nb.x + nb.w / 2, nb.y + nb.h / 2 + 1, 22, nm ? '#ffffff' : '#f2c230');
      ctx.restore(); }
    ctx.save(); ctx.globalAlpha = ent(6); drawKawa(KAWA_MENU, t, 'wesprzyj autora gry'); ctx.restore();
    // prawa kolumna
    ctx.save(); ctx.globalAlpha = ent(1); drawLive(t, dt); ctx.restore();
    ctx.save(); ctx.globalAlpha = ent(2); drawBoardTop10(t, B); ctx.restore();
    ctx.save(); ctx.globalAlpha = ent(4); drawTiles(t); ctx.restore();
    ctx.textAlign = 'center';
    drawVersion();
  }
  // głośnik radiowęzła (tuba)
  function horn(x, y, k, off) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = '#d8d4cc'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -9); ctx.lineTo(-6, -9); ctx.lineTo(16, -22); ctx.lineTo(16, 22); ctx.lineTo(-6, 9); ctx.lineTo(-18, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (off) { ctx.strokeStyle = '#e1302b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-22, -24); ctx.lineTo(24, 24); ctx.stroke(); }
    else { ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const r of [9, 17]) { ctx.beginPath(); ctx.arc(18, 0, r, -0.8, 0.8); ctx.stroke(); } }
    ctx.restore();
  }
  // podział tekstu na linie o zadanej szerokości
  function wrap(str, maxW) {
    const out = []; let line = '';
    for (const w of str.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  function drawNews(dt) {
    if (!news || (state !== 'play' && state !== 'dying')) { if (state !== 'play' && state !== 'dying') news = null; return; }
    news.t += dt;
    const n = news, a = Math.max(0, Math.min(1, n.t / 0.25, (n.dur - n.t) / 0.35));
    if (n.t > n.dur) { news = null; return; }
    ctx.save(); ctx.globalAlpha = a;
    if (n.big) {
      // duży, migający baner w górnej połowie ekranu, z obrazkiem po obu stronach
      const pop = 1 + Math.max(0, 0.35 - n.t) * 1.2, on = Math.floor(n.t * 6) % 2 === 0;
      ctx.fillStyle = 'rgba(27,23,20,0.62)'; ctx.fillRect(0, 165, W, 150);
      ctx.fillStyle = on ? '#e1302b' : '#f2c230'; ctx.fillRect(0, 165, W, 8); ctx.fillRect(0, 307, W, 8);
      outlined(n.str, W / 2, 242, 78 * pop, on ? '#ffd84d' : '#ffffff');
      const ia = IMG[n.icon], k = 110 / Math.max(ia.w, ia.h), bob = Math.sin(n.t * 9) * 8;
      ctx.font = `900 ${78 * pop}px "Arial Black", Impact, Arial, sans-serif`;
      const half = ctx.measureText(n.str).width / 2;
      for (const sx of [-1, 1]) draw(n.icon, W / 2 + sx * (half + 90) - ia.w * k / 2, 242 - ia.h * k / 2 + bob * sx, k);
    } else {
      // dymek z tuby radiowęzła, nieruchomy, u góry na środku
      ctx.font = 'bold 34px Arial, sans-serif';
      const lines = wrap(n.str, 760), bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 70, bh = 62 + lines.length * 42;
      const bx = W / 2 - bw / 2 + 40, by = 100;
      horn(bx - 50, by + bh / 2, 1.5 + Math.sin(n.t * 20) * 0.05);
      ctx.fillStyle = '#fffbea'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 18) : ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e1302b'; ctx.font = '900 20px Arial, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('RADIOWĘZEŁ:', bx + 30, by + 24);
      ctx.fillStyle = '#1b1714'; ctx.font = 'bold 34px Arial, sans-serif'; ctx.textAlign = 'center';
      lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + 62 + i * 42));
    }
    ctx.restore();
  }
  function drawToasts(dt) {
    const tt = toasts[0]; if (!tt) return;
    tt.t += dt;
    if (tt.legend) {                                 // komunikat o Legendzie Zakładu: złota, większa plansza z koroną
      const D = 4.5, p = tt.t < 0.35 ? easeOut(tt.t / 0.35) : 1, y = 175 - (1 - p) * 120, bt = performance.now() / 1000;
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (D - tt.t) / 0.4));
      const g = ctx.createLinearGradient(0, y - 75, 0, y + 75); g.addColorStop(0, '#f6d14a'); g.addColorStop(1, '#b07d10');
      ctx.fillStyle = g; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - 420, y - 75, 840, 150, 22) : ctx.rect(W / 2 - 420, y - 75, 840, 150); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 8; i++) { const q = (bt * 0.6 + i / 8) % 1, a = i * 0.785; ctx.save(); ctx.globalAlpha *= 1 - q; outlined('★', W / 2 - 330 + Math.cos(a) * (20 + q * 50), y + Math.sin(a) * (14 + q * 40), 16 + q * 10, '#fff8d0'); ctx.restore(); }
      const ca = IMG['ui/glowa_korona']; if (ca) { const k = 96 / Math.max(ca.w, ca.h), bob = Math.sin(bt * 4) * 5; ctx.drawImage(sprite('ui/glowa_korona', k), W / 2 - 330 - ca.w * k / 2, y - ca.h * k / 2 + bob, ca.w * k, ca.h * k); }
      outlined(tt.title, W / 2 + 60, y - 42, 30, '#ffffff');
      outlined(tt.str, W / 2 + 60, y + 4, 40, '#ffffff');
      ctx.font = 'bold 22px Arial, sans-serif'; ctx.fillStyle = '#3a2806'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tt.sub, W / 2 + 60, y + 48, 700);
      ctx.restore();
      if (tt.t > D) toasts.shift();
      return;
    }
    const y = 150 + (tt.t < 0.3 ? -80 * (1 - easeOut(tt.t / 0.3)) : 0);
    ctx.globalAlpha = Math.min(1, (3.2 - tt.t) / 0.3);
    ctx.fillStyle = 'rgba(27,23,20,0.9)'; ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(W / 2 - 330, y - 50, 660, 100, 14) : ctx.rect(W / 2 - 330, y - 50, 660, 100); ctx.fill(); ctx.stroke();
    medalDisc(W / 2 - 280, y, 28);
    outlined(tt.title + ': ' + tt.str, W / 2 + 30, y - 16, 32, '#f2c230');
    ctx.font = '24px Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(tt.sub, W / 2 + 30, y + 24);
    ctx.globalAlpha = 1;
    if (tt.t > 3.2) toasts.shift();
  }
  const PAU = { x: 752, y: 22, w: 64, h: 60 };
  function drawPauseBtn() {
    ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#1b1714';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(PAU.x, PAU.y, PAU.w, PAU.h, 10) : ctx.rect(PAU.x, PAU.y, PAU.w, PAU.h); ctx.fill();
    ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff'; ctx.fillRect(PAU.x + 20, PAU.y + 15, 9, 30); ctx.fillRect(PAU.x + 36, PAU.y + 15, 9, 30);
    ctx.restore();
  }
  const LEK = { x: 828, y: 22, w: 64, h: 60 };
  function drawLekBtn() {
    ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#1b1714';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(LEK.x, LEK.y, LEK.w, LEK.h, 10) : ctx.rect(LEK.x, LEK.y, LEK.w, LEK.h); ctx.fill();
    ctx.globalAlpha = 0.95; horn(LEK.x + 28, LEK.y + 30, 0.95, !lektor || !musicOn); ctx.restore();
  }
  function drawPaused(t) {
    ctx.fillStyle = 'rgba(27,23,20,0.7)'; ctx.fillRect(0, 0, W, H);
    outlined('PAUZA', W / 2, 360, 140, '#f2c230');
    outlined(female ? 'Operatorka poszła na przerwę regulaminową' : 'Operator poszedł na przerwę regulaminową', W / 2, 470, 36, '#ffffff');
    if (Math.floor(t * 2) % 2 === 0) outlined('DOTKNIJ, ABY WRÓCIĆ DO ROBOTY', W / 2, 560, 44, '#4cc35a');
    btn({ ...PAUSE_HELP }, '? POMOC', '#2a64b8');
  }

  function drawHUD() {
    for (let i = 0; i < LIVES; i++) {
      draw(i < lives ? 'ui/soczewka_pelna' : 'ui/soczewka_stluczona', 24 + i * 74, 18, 0.72);
      // pół soczewki (z drzemki) w pierwszym pustym miejscu
      if (i === lives && halfLens) {
        ctx.save(); ctx.beginPath(); ctx.rect(24 + i * 74, 0, 96 * 0.72 / 2, 100); ctx.clip();
        draw('ui/soczewka_pelna', 24 + i * 74, 18, 0.72); ctx.restore();
      }
    }
    const cx = W - 24 - 280, cy = 14;
    draw('ui/licznik_maszyn', cx, cy, 1);
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    const dc = counterFlash > 0 && Math.floor(counterFlash * 10) % 2 === 0 ? '#ff3b30' : '#3dff6a';  // miga na czerwono po karze
    ctx.fillStyle = dc; ctx.shadowColor = dc; ctx.shadowBlur = 8;
    ctx.fillText(String(shown()).padStart(3, '0'), cx + 246, cy + 77);
    ctx.shadowBlur = 0;
    drawSpeaker(SPK.x, SPK.y);
    if (state === 'menu') return;
    if (state === 'play') { drawPauseBtn(); drawLekBtn(); }
    // godzina i zmiana (pod soczewkami)
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 30px "Courier New", monospace'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 5;
    ctx.strokeText(hhmm(), 26, 122); ctx.fillText(hhmm(), 26, 122);
    outlined(shiftName(), 140, 122, 20, '#d8d4cc', 'left');
    if (liveCount() >= 2) outlined('👷 NA HALI: ' + liveCount(), 26, daily ? 200 : 162, 20, '#7fd3ff', 'left');
    if (daily) outlined('CEL DNIA: ' + (goalDone ? 'ZALICZONY ✔' : goalFailed ? 'PRZEPADŁ' : goal.prog()), 26, 162, 22,
      goalDone ? '#4cc35a' : goalFailed ? '#9aa0a6' : '#7fd3ff', 'left');
    // seria i mnożnik (pod licznikiem)
    let ry = 128;
    if (streak >= 3) {
      outlined('SERIA ' + streak + (mult > 1 ? '  ×' + mult : ''), W - 28, ry, mult > 1 ? 34 : 26, mult > 2 ? '#ff8a1e' : mult > 1 ? '#f2c230' : '#ffffff', 'right');
      ry += 40;
    }
    if (djT > 0) { outlined('PODWÓJNY SKOK ' + Math.ceil(djT) + ' s', W - 28, ry, 24, '#7fd3ff', 'right'); ry += 34; }
    if (fatT > 0) { outlined((pierogi ? 'PO PIEROGACH' : TREAT_TXT[2]) + ' ' + Math.ceil(fatT) + ' s', W - 28, ry, 24, '#ff9ec7', 'right'); ry += 34; }
    if (slipT > 0) { outlined('ŚLIZG ' + Math.ceil(slipT) + ' s', W - 28, ry, 24, '#5ad1c4', 'right'); ry += 34; }
    if (klima && klima.t < KLIMA_TIME) {
      const c = klima.kind === 'zimno', temp = Math.round(21 + ((c ? -5 : 45) - 21) * klimaK);
      outlined((c ? '❄ MRÓZ ' : '🔥 UPAŁ ') + (temp > 0 ? '+' : '') + temp + '°C  ' + Math.ceil(KLIMA_TIME - klima.t) + ' s' + (c ? '  (ślisko, +1 za maszynę)' : '  (wolniej, nie zasypiaj!)'),
        W - 28, ry, 26, c ? '#7fd3ff' : '#ff8a1e', 'right'); ry += 36;
    }
    if (CAL.nowyrok && passed < 15 && state === 'play') { outlined('KAC PO SYLWESTRZE - WOLNIEJ (' + passed + '/15)', W - 28, ry, 22, '#9ad17f', 'right'); ry += 32; }
    if (CAL.andrzejki && state === 'play') { outlined('WRÓŻBA Z WOSKU: ' + Math.min(started, wrozba) + '/' + wrozba + (wrozbaDone ? ' ✔' : ''), W - 28, ry, 22, '#f6e7a6', 'right'); ry += 32; }
    if (coolT > 0) { outlined('ZIMNA WODA ' + Math.ceil(coolT) + ' s', W - 28, ry, 24, '#7fd3ff', 'right'); ry += 34; }
    if (state === 'play' && score > 0 && !MIR && !mirr) { const nr = nextRival(); if (nr && nr.s - score <= 20) { outlined('DO ' + nr.n + ' BRAKUJE ' + (nr.s - score + 1), W - 28, ry, 24, '#f6e7a6', 'right'); ry += 34; } }
    if (audit && audit.t < AUDIT_TIME) { outlined('AUDYT ISO ' + Math.ceil(AUDIT_TIME - audit.t) + ' s  (×2 / −3)', W - 28, ry, 26, '#7fd3ff', 'right'); ry += 36; }
    if (rush && !rush.done) { outlined('PILNE ZLECENIE ' + rush.n + '/' + RUSH_N + '  ' + Math.ceil(RUSH_TIME - rush.t) + ' s', W - 28, ry, 28, Math.floor(rush.t * 3) % 2 ? '#ff8a1e' : '#f2c230', 'right'); ry += 38; }
    if (prez && prez.t < PREZ_TIME) { outlined('WIZYTACJA PREZESA ' + Math.ceil(PREZ_TIME - prez.t) + ' s  (pomyłki ×2)', W - 28, ry, 24, '#ff9a8a', 'right'); ry += 34; }
    if (hungry) { outlined('GŁODNY - SŁABSZY SKOK', W - 28, ry, 24, '#f2c230', 'right'); ry += 34; }
    if (shiftMul > 1) { outlined('TEMPO +' + Math.round((shiftMul - 1) * 100) + '%', W - 28, ry, 20, '#d8d4cc', 'right'); ry += 30; }
    if (CAL.sylwester && !nyDone && state === 'play') outlined('🎆 DO PÓŁNOCY: ' + Math.max(1, Math.ceil((1440 - 360) * SHIFT_LEN / 480 - passed)) + ' MASZYN', W - 28, ry, 22, '#e35bd8', 'right');
    if (state === 'play' && padSeen && !pad) drawPadWear();
    { const owned = CARDS.filter(c => ups[c.id] > 0);          // zebrane karty premii (lewy dół)
      if (owned.length && state === 'play') {
        ctx.font = '30px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        let x = 26;
        for (const c of owned) {
          ctx.fillStyle = 'rgba(27,23,20,0.55)'; ctx.beginPath(); ctx.arc(x + 20, H - 40, 26, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillText(c.ic, x + 3, H - 38);
          if (!c.once && ups[c.id] > 1) outlined('×' + ups[c.id], x + 40, H - 22, 18, '#f2c230');
          ctx.font = '30px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'left';
          x += 62;
        }
      } }
  }

  // przycisk muzyki (obok soczewek)
  const SPK = { x: 262, y: 22, w: 68, h: 60 };
  function drawSpeaker(x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(27,23,20,0.55)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, SPK.w, SPK.h, 10) : ctx.rect(0, 0, SPK.w, SPK.h); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(12, 22); ctx.lineTo(22, 22); ctx.lineTo(34, 12); ctx.lineTo(34, 48); ctx.lineTo(22, 38); ctx.lineTo(12, 38); ctx.closePath(); ctx.fill();
    if (musicOn) { ctx.beginPath(); ctx.arc(36, 30, 10, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(36, 30, 19, -0.8, 0.8); ctx.stroke(); }
    else { ctx.strokeStyle = '#e1302b'; ctx.beginPath(); ctx.moveTo(42, 20); ctx.lineTo(58, 40); ctx.moveTo(58, 20); ctx.lineTo(42, 40); ctx.stroke(); }
    ctx.restore();
  }

  function drawSpeakerIcon(x, y, on) {
    ctx.save(); ctx.translate(x, y - 8);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(4, 22); ctx.lineTo(14, 22); ctx.lineTo(26, 12); ctx.lineTo(26, 48); ctx.lineTo(14, 38); ctx.lineTo(4, 38); ctx.closePath(); ctx.fill();
    if (on) { ctx.beginPath(); ctx.arc(28, 30, 10, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(28, 30, 19, -0.8, 0.8); ctx.stroke(); }
    else { ctx.strokeStyle = '#e1302b'; ctx.beginPath(); ctx.moveTo(34, 20); ctx.lineTo(50, 40); ctx.moveTo(50, 20); ctx.lineTo(34, 40); ctx.stroke(); }
    ctx.restore();
  }
  function panel(y0, h, a) {
    ctx.fillStyle = `rgba(27,23,20,${a || 0.72})`;
    ctx.fillRect(0, y0, W, h);
  }

  // ikonka wpasowana w kwadrat (do ekranu startowego)
  function icon(key, cx, cy, box) {
    const a = IMG[key], k = box / Math.max(a.w, a.h);
    draw(key, cx - a.w * k / 2, cy - a.h * k / 2, k);
  }
  const INFO = [
    [['ui/paczka_papierosow'], 'Od 20 maszyn: łap w skoku FAJKI', '2 s dymka, potem 5 s wolniej (−15%)'],
    [['ui/kawa'], 'Od 30 maszyn: łap w skoku KAWĘ', 'każda +6% tempa, najwyżej 5 pod rząd'],
    [['ui/karczer'], 'Co 20–30 maszyn: KARCZER', 'nie skaczesz, myjesz do 3 s, potem 5 s wolniej (−15%)'],
    [['ui/materac'], 'Co 50 maszyn: NOCNA ZMIANA', '5 s drzemki = +1 soczewka (najwyżej 3)'],
    [['przeszkody/suwnica'], 'Od 10 maszyn: WISZĄCE PRZESZKODY', 'ślizg pod spodem: przesuń w dół / strzałka w dół'],
    [['postac/grazyna'], 'GRAŻYNA z BHP zagląda znienacka', 'przyłapie na fajce = −5 i szkolenie BHP'],
    [['tlo/zasluzony'], '50 maszyn: zdjęcie ZASŁUŻONY', '100 maszyn: medal od kierownika'],
    [['ui/paczek', 'ui/koperta'], 'SERIA bez ominięcia: ×2 (10), ×3 (25)', 'po kawie 8 s podwójny skok • P pauza • M muzyka • L lektor'],
  ];
  function drawVersion() {
    ctx.font = 'bold 18px Arial, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText('wersja ' + VERSION, W - 16, H - 10);
    ctx.fillStyle = '#e8e4da'; ctx.fillText('wersja ' + VERSION, W - 16, H - 10);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  }
  // zapowiedź aktualizacji: tylko na stronie GitHub (link „Automaty Gang” dostaje nowości wcześniej)
  const ZAP = { t: Date.parse('2027-01-01T00:00:00+01:00'), txt: 'NOWA WERSJA ' + VERSION + ' JUŻ DOSTĘPNA!', sub: 'Wigilia pracownicza do 19.12: stół z zakąskami, pierogi, śledzik • nowy finał przy 1333 pkt',
    sub2: 'Nowy finał przy 1333 pkt • kariera od okularów do garnituru • postaw kawę autorowi' };     // po wigilii (od 19.12 7:00)
  const zapOn = () => (location.hostname.endsWith('github.io') || /[?&]zapowiedz=1/.test(location.search)) && Date.now() < ZAP.t;
  function drawZap(t, y) {
    const w = 1180, x = (W - w) / 2, h = 96, p = 1 + Math.sin(t * 4) * 0.015;
    ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.scale(p, p); ctx.translate(-W / 2, -(y + h / 2));
    ctx.fillStyle = 'rgba(27,23,20,0.88)'; ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 16) : ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
    // żółto-czarne paski po bokach jak taśma ostrzegawcza
    for (const sx of [x + 8, x + w - 48]) {
      ctx.save(); ctx.beginPath(); ctx.rect(sx, y + 8, 40, h - 16); ctx.clip();
      for (let k = -4; k < 10; k++) { ctx.fillStyle = k % 2 ? '#1b1714' : '#f2c230'; ctx.beginPath(); ctx.moveTo(sx + k * 16, y); ctx.lineTo(sx + k * 16 + 16, y); ctx.lineTo(sx + k * 16 - 24, y + h); ctx.lineTo(sx + k * 16 - 40, y + h); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    outlined('🆕 ' + ZAP.txt, W / 2, y + 34, 36, Math.floor(t * 2) % 2 ? '#f2c230' : '#ffffff');
    outlined(Date.now() < WIG_END ? ZAP.sub : ZAP.sub2, W / 2, y + 74, 22, '#d8d4cc');
    ctx.restore();
  }
  // pierwsza plansza: zdjęcie z hali, u góry migający napis (biel i ciepła żółć jak napis i pasy maszyn na zdjęciu)
  function drawSplash(t) {
    if (IMG['tlo/start_zdjecie']) draw('tlo/start_zdjecie', 0, 0, 1); else { ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, W, H); }
    const gr = ctx.createLinearGradient(0, 0, 0, 150);
    gr.addColorStop(0, 'rgba(18,22,24,0.78)'); gr.addColorStop(1, 'rgba(18,22,24,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 150);
    const on = Math.floor(t * 1.6) % 2 === 0;
    ctx.save(); ctx.globalAlpha = on ? 1 : 0.35;
    outlined('KLIKNIJ, ABY PRZEJŚĆ DALEJ', W / 2, 62, 50, on ? '#f6f4ef' : '#f2c230');
    ctx.restore();
  }
  // iPhone nie ma pełnego ekranu dla stron: instrukcja "Do ekranu początkowego"
  const isIOS = /iPhone|iPod/.test(navigator.userAgent) || (/iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const isIPhone = /iPhone|iPod/.test(navigator.userAgent), iosApp = !!navigator.standalone;
  const onPages = /github\.io$/.test(location.hostname);
  let iosHelp = false;
  function drawIosHelp() {
    if (!iosHelp) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10,12,14,0.88)'; ctx.fillRect(0, 0, W, H);
    const x = 230, y = 70, w = W - 460, h = 760;
    ctx.fillStyle = '#26221e'; ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 24) : ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
    outlined('PEŁNY EKRAN NA IPHONIE', W / 2, y + 66, 52, '#f2c230');
    outlined('Safari na iPhonie nie pozwala stronom włączyć pełnego ekranu.', W / 2, y + 126, 28, '#d8d4cc');
    outlined('Da się za to dodać grę do ekranu początkowego - wtedy działa jak aplikacja:', W / 2, y + 166, 28, '#d8d4cc');
    const steps = [
      onPages ? 'Otwórz grę w Safari (ten adres: automatygang.github.io).' : 'Otwórz w Safari adres: automatygang.github.io',
      'Stuknij „Udostępnij” - kwadrat ze strzałką w górę (na dole ekranu).',
      'Przewiń w dół i wybierz „Do ekranu początkowego”, potem „Dodaj”.',
      'Uruchom grę z nowej ikony na ekranie głównym - bez pasków Safari.',
      'Obróć telefon poziomo i graj.',
    ];
    steps.forEach((s, i) => {
      const yy = y + 250 + i * 82;
      ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(x + 90, yy, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b1714'; ctx.font = '900 34px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x + 90, yy + 2);
      outlined(s, x + 140, yy, 32, '#ffffff', 'left');
    });
    if (Math.floor(clock * 2) % 2) outlined('dotknij, żeby zamknąć', W / 2, y + h - 44, 28, '#9aa0a6');
    ctx.restore();
  }
  const TSND = { x: 1316, y: 22, w: 260, h: 60 };
  let titleSnd = false;
  function drawTitle(t) {
    draw('tlo/ekran_tytulowy', 0, 0, 1);
    drawTitleFx(t);
    const p = 1 + Math.sin(t * 5) * 0.06;
    // od razu można włączyć dźwięk i pełny ekran: pulsujące żółte ramki wokół przycisków
    { const a = 0.45 + 0.45 * Math.sin(t * 5);
      ctx.save(); ctx.strokeStyle = 'rgba(242,194,48,' + a + ')'; ctx.lineWidth = 5;
      const fr = fsRect();
      for (const r of (fsEl() || iosApp || isIPhone ? [] : [fr])) {
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(r.x - 7, r.y - 7, r.w + 14, r.h + 14, 16) : ctx.rect(r.x - 7, r.y - 7, r.w + 14, r.h + 14); ctx.stroke();
      }
      ctx.restore(); }
    if (zapOn()) drawZap(t, 680);
    ctx.fillStyle = 'rgba(27,23,20,0.55)'; ctx.fillRect(0, 790, W, 110);
    outlined('KLIKNIJ TUTAJ', W / 2, 845, 64 * p, '#f2c230');
    drawVersion();
  }
  function drawStart(t) {
    panel(30, 840, 0.86);
    outlined('AUTOMATY GANG', W / 2, 105, 96, '#f2c230');
    outlined('szlifierz-polerownik szkła optycznego', W / 2, 172, 32, '#ffffff');
    ctx.font = 'bold 27px Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Dotknij ekranu (albo spacja) = skok. Skacz przy otwartych maszynach, żeby je uruchomić.', W / 2, 230);
    ctx.fillText('Przeskakuj przeszkody (masz 3 soczewki). Ominięta maszyna = minus punkt.', W / 2, 266);
    ctx.fillStyle = '#7fd3ff'; ctx.fillText('Przesuń palcem w dół (albo strzałka w dół) = ślizg pod wiszącymi przeszkodami.', W / 2, 302);
    outlined('CO CIĘ CZEKA NA ZMIANIE:', W / 2, 352, 34, '#4cc35a');
    INFO.forEach(([keys, title, sub], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = col ? 840 : 90, y = 412 + row * 92;
      if (keys.length === 1) icon(keys[0], x + 50, y, 84);
      else if (keys.length === 2) { icon(keys[0], x + 30, y - 6, 80); icon(keys[1], x + 74, y + 18, 50); }
      else drawSpeaker(x + 16, y - 30);
      ctx.textAlign = 'left';
      ctx.font = 'bold 28px Arial, sans-serif'; ctx.fillStyle = '#f2c230'; ctx.fillText(title, x + 115, y - (sub ? 16 : 0));
      if (sub) { ctx.font = '24px Arial, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText(sub, x + 115, y + 18); }
    });
    ctx.textAlign = 'center';
    if (Math.floor(t * 2) % 2 === 0) outlined('DOTKNIJ, ABY WYBRAĆ POSTAĆ I TRYB', W / 2, 790, 44, '#4cc35a');
    if (best > 0) outlined('REKORD: ' + best, W / 2, 842, 30, '#ffffff');
    if (innerHeight > innerWidth) outlined('Obróć telefon poziomo', W / 2, 60, 40, '#e1302b');
  }

  let typedN = 0;
  // koniec zmiany: tytuł, protokół na kartce, karta wyniku (liczy w górę), kafle stanowiska / rekordu / tablicy, duże przyciski
  function drawOver(t) {
    const T = overT, ent = (d, len) => easeOut(clamp01((T - d) / (len || 0.45)));
    ctx.fillStyle = 'rgba(14,12,10,0.78)'; ctx.fillRect(0, 0, W, H);
    // tytuł wpada z góry i chwilę się trzęsie
    { const p = ent(0, 0.35), sh = T < 0.7 && T > 0.35 ? Math.sin(T * 60) * (0.7 - T) * 14 : 0;
      ctx.save(); ctx.globalAlpha = p; ctx.translate(W / 2 + sh, 72 - (1 - p) * 120); ctx.scale(1 + (1 - p) * 0.6, 1 + (1 - p) * 0.6);
      outlined(fired ? (female ? 'ZWOLNIONA!' : 'ZWOLNIONY!') : 'KONIEC ZMIANY!', 0, 0, 80, '#e1302b'); ctx.restore(); }
    // lewa karta: protokół powypadkowy (wjeżdża z lewej, pisany na maszynie)
    { const p = ent(0.15);
      ctx.save(); ctx.globalAlpha = p; ctx.translate(-(1 - p) * 300, 0);
      card(50, 140, 740, 510, 24, 'rgba(58,64,72,0.92)', 'rgba(32,36,42,0.94)', 'rgba(255,255,255,0.25)', 3);
      txt('📋  PROTOKÓŁ ZMIANY', 80, 172, 'bold 22px Arial, sans-serif', '#c9c4ba');
      ctx.translate(80, 200); ctx.rotate(-0.01);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
      ctx.fillStyle = '#f4efe1'; ctx.fillRect(0, 0, 680, 420); ctx.restore();
      ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, 680, 420);
      ctx.strokeStyle = 'rgba(80,120,200,0.25)'; ctx.lineWidth = 1.5;
      for (let ly = 76; ly < 410; ly += 32) { ctx.beginPath(); ctx.moveTo(14, ly); ctx.lineTo(666, ly); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(200,60,60,0.35)'; ctx.beginPath(); ctx.moveTo(44, 50); ctx.lineTo(44, 410); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1b1714';
      ctx.font = 'bold 23px "Courier New", monospace'; ctx.fillText((fired ? 'WYPOWIEDZENIE UMOWY nr ' : 'PROTOKÓŁ POWYPADKOWY nr ') + protoNo + '/' + today().slice(0, 4), 340, 30, 650);
      ctx.textAlign = 'left'; ctx.font = 'bold 20px "Courier New", monospace';
      const lines = []; protocol.forEach(p => wrap(p, 600).forEach(l => lines.push(l)));
      const total = lines.reduce((a, l) => a + l.length, 0), want = Math.min(total, Math.floor(Math.max(0, T - 0.4) * 55));
      if (want > typedN) { if (Math.floor(want / 3) > Math.floor(typedN / 3)) sfx.typing(); typedN = want; }
      let left = want, cy = 66;
      lines.slice(0, 11).forEach((l, i) => { if (left <= 0) return; cy = 66 + i * 32; ctx.fillText(l.slice(0, left), 56, cy); left -= l.length; });
      if (want >= total) {                         // pieczątka spada z lekkim odbiciem
        const sp = clamp01((T - 0.4 - total / 55) / 0.25), sc = sp < 1 ? 2.2 - sp * 1.2 : 1;
        ctx.save(); ctx.globalAlpha *= sp; ctx.translate(560, 370); ctx.rotate(-0.25); ctx.scale(sc, sc); ctx.strokeStyle = '#c8322c'; ctx.lineWidth = 4;
        ctx.strokeRect(-80, -26, 160, 52); ctx.font = '900 22px Arial, sans-serif'; ctx.fillStyle = '#c8322c'; ctx.textAlign = 'center'; ctx.fillText('ZATWIERDZAM', 0, 2); ctx.restore();
      }
      ctx.restore(); }
    // dodatkowe wieści pod protokołem (wyzwanie, Mikołaj)
    { const chips = [];
      if (daily) chips.push([goalDone ? '★ WYZWANIE DNIA ZALICZONE ✔' : '★ WYZWANIE DNIA NIEZALICZONE', goalDone ? '#2f8f3d' : '#4a5566']);
      if (mikoVerdict) chips.push([mikoVerdict === 'g' ? '🎅 GRZECZNY! CZAPKA W SZAFCE' : '🎅 NIEGRZECZNY - RÓZGA', mikoVerdict === 'g' ? '#2f8f3d' : '#9a2a22']);
      let x = 50;
      chips.forEach(([s, c], i) => { const p = ent(1 + i * 0.15); ctx.save(); ctx.globalAlpha = p; ctx.font = 'bold 19px Arial, sans-serif'; const w = ctx.measureText(s).width + 40;
        ctx.fillStyle = c; rrect(x, 664, w, 40, 20); ctx.fill(); txt(s, x + w / 2, 685, 'bold 19px Arial, sans-serif', '#ffffff', 'center'); ctx.restore(); x += w + 14; }); }
    // prawa góra: karta wyniku, liczba nabija się od zera
    { const p = ent(0.3), x = 830, y = 140, w = 720, h = 250;
      ctx.save(); ctx.globalAlpha = p; ctx.translate((1 - p) * 300, 0);
      card(x, y, w, h, 24, '#3a78d0', '#1d4a8c', 'rgba(255,255,255,0.35)', 3); shine(x, y, w, h, 24, t / 5);
      const cnt = Math.round(score * easeOut(clamp01((T - 0.5) / 1.2)));
      txt('WYNIK', x + 40, y + 44, '900 26px "Arial Black", Arial, sans-serif', '#bfe3ff');
      const done = T > 1.7, pop = done && T < 2.0 ? 1 + Math.sin((T - 1.7) / 0.3 * Math.PI) * 0.15 : 1;
      ctx.save(); ctx.translate(x + 40, y + 128); ctx.scale(pop, pop); outlined(String(cnt), 0, 0, 108, '#ffffff', 'left'); ctx.restore();
      txt('włączone maszyny: ' + started, x + 42, y + 212, 'bold 24px Arial, sans-serif', '#dbe8ff');
      // śpiący operator z Zzz
      const key = female ? 'postac/k_spi' : 'postac/spi', a = IMG[key], k = 0.44, sx = x + w - a.w * k - 24, sy = y + h - a.h * k - 18 + Math.sin(t * 2) * 2;
      if (a) { ctx.drawImage(sprite(dressed(key), k), sx, sy, a.w * k, a.h * k);
        for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - q; outlined('Z', sx + a.w * k - 30 + q * 40, sy - 6 - q * 70, 20 + q * 18, '#ffffff'); ctx.restore(); } }
      ctx.restore(); }
    // trzy kafle: stanowisko, rekord, tablica
    { const tiles = [{ x: 830, c: ['#c27a1e', '#7a4a10'] }, { x: 1075, c: newBest ? ['#d6a21e', '#8a6410'] : ['#5b6470', '#323840'] }, { x: 1320, c: ['#7a5bc0', '#4a3480'] }];
      tiles.forEach((tl, i) => {
        const p = ent(0.6 + i * 0.12), y = 410, w = 230, h = 240, x = tl.x, cx = x + w / 2;
        ctx.save(); ctx.globalAlpha = p; ctx.translate(cx, y + h / 2 + (1 - p) * 60); ctx.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p); ctx.translate(-cx, -y - h / 2);
        const fl = Math.sin(t * 1.6 + i * 1.2) * 3;
        card(x, y + fl, w, h, 22, tl.c[0], tl.c[1], 'rgba(255,255,255,0.35)', 3); shine(x, y + fl, w, h, 22, t / 4.5 + i * 0.3);
        const yy = y + fl;
        if (i === 0) {
          const sq = Math.abs(Math.cos(t * 1.4)); ctx.save(); ctx.translate(cx, yy + 70); ctx.scale(0.3 + 0.7 * sq, 1);
          ctx.fillStyle = '#d6312b'; ctx.beginPath(); ctx.moveTo(-20, -50); ctx.lineTo(-4, -24); ctx.lineTo(4, -24); ctx.lineTo(20, -50); ctx.closePath(); ctx.fill(); medalDisc(0, 4, 32); ctx.restore();
          txt('STANOWISKO', cx, yy + 140, 'bold 18px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
          const rw = rank.split(' ');
          rw.length > 1 && rank.length > 11 ? rw.forEach((r, j) => outlined(r, cx, yy + 176 + j * 34 - (rw.length - 1) * 8, 28, '#ffffff', 'center')) : outlined(rank, cx, yy + 186, 30, '#ffffff', 'center');
        } else if (i === 1) {
          if (newBest) {
            const pulse = 1 + Math.sin(t * 8) * 0.06;
            for (let k = 0; k < 6; k++) { const q = (t * 0.6 + k / 6) % 1, a2 = k * 1.05 + t; ctx.save(); ctx.globalAlpha *= 1 - q; outlined('★', cx + Math.cos(a2) * (30 + q * 60), yy + 70 + Math.sin(a2) * (20 + q * 40), 18 + q * 10, '#fff3b0'); ctx.restore(); }
            img2('ui/glowa_korona', cx, yy + 68, 92 * pulse);
            outlined('NOWY REKORD!', cx, yy + 150, 28 * pulse, '#ffffff', 'center');
            txt(RECORD_TEXT, cx, yy + 196, 'bold 17px Arial, sans-serif', '#fff3b0', 'center', w - 16);
          } else {
            img2('ui/licznik_maszyn', cx, yy + 70, 96);
            txt('TWÓJ REKORD', cx, yy + 140, 'bold 18px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
            outlined(String(best), cx, yy + 184, 42, '#ffffff', 'center');
          }
        } else {
          const sending = NET.sending, pos = NET.pos >= 0 ? NET.pos : !NET.ok || NET.fail ? boardPos : -1;
          if (sending) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, yy + 72, 30, t * 6, t * 6 + 4.2); ctx.stroke(); }
          else { const b = 1 + Math.sin(t * 3) * 0.06; ctx.save(); ctx.translate(cx, yy + 72); ctx.scale(b, b); outlined(pos >= 0 ? '#' + (pos + 1) : '—', 0, 0, pos >= 0 ? 64 : 48, pos === 0 ? '#f2c230' : '#ffffff'); ctx.restore(); }
          txt('TABLICA', cx, yy + 140, 'bold 18px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
          const l = sending ? 'wysyłanie...' : NET.fail ? 'nie wysłano - brak sieci' : NET.pos >= 0 ? 'w tym miesiącu' : !NET.ok && boardPos >= 0 ? 'na tym urządzeniu' : score > 0 ? 'poza TOP 10' : 'brak wyniku';
          txt(l, cx, yy + 178, 'bold 21px Arial, sans-serif', '#ffffff', 'center', w - 16);
          txt(String(LS.get('imie', '') || 'ANONIM'), cx, yy + 208, 'bold 17px Arial, sans-serif', 'rgba(255,255,255,0.75)', 'center', w - 16);
        }
        ctx.restore();
      }); }
    // przyciski: duże karty
    const B = buttons(), L = [['▶ NADGODZINY', overT > 0.6 ? ['#5fd06d', '#2f8f3d'] : ['#5d6b5f', '#3d473f']], ['📣 POCHWAL SIĘ', shareFile ? ['#3a78d0', '#1d4a8c'] : ['#4a5566', '#323a46']], ['MENU', ['#b0663a', '#6e3a1c']]];
    ctx.save(); ctx.globalAlpha = ent(1.3); drawKawa(KAWA_OVER, t, 'podoba się gra? wesprzyj autora'); ctx.restore();
    B.slice(0, 3).forEach((b, i) => {
      const p = ent(0.9 + i * 0.1), pul = i === 0 && overT > 0.6 ? 1 + Math.sin(t * 3) * 0.02 : 1;
      ctx.save(); ctx.globalAlpha = p; ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (1 - p) * 50); ctx.scale(pul, pul); ctx.translate(-b.x - b.w / 2, -b.y - b.h / 2);
      card(b.x, b.y, b.w, b.h, 22, L[i][1][0], L[i][1][1], '#1b1714', 5); shine(b.x, b.y, b.w, b.h, 22, t / 4 + i * 0.33);
      outlined(L[i][0], b.x + b.w / 2, b.y + b.h / 2 + 2, 36, '#ffffff');
      ctx.restore();
    });
  }
  function img2(key, x, y, box) { const a = IMG[key]; if (!a) return; const k = box / Math.max(a.w, a.h); ctx.drawImage(sprite(key, k), x - a.w * k / 2, y - a.h * k / 2, a.w * k, a.h * k); }

  let last = 0, clock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!paused) { clock += dt; if (hitStop > 0) hitStop -= dt; else update(dt); }   // hit-stop: świat zamiera na ułamek sekundy

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, cv.width, cv.height);
    const k = shakeT > 0 ? shakeAmp * (shakeT / shakeDur) : 0;
    const sx = (Math.random() - 0.5) * k, sy = (Math.random() - 0.5) * k * 0.7;
    ctx.setTransform(Q, 0, 0, Q, OX + sx * Q, OY + sy * Q);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (state === 'splash') { drawSplash(clock); ctx.restore(); requestAnimationFrame(frame); return; }
    if (state === 'title') { drawTitle(clock); drawFsButton(); drawIosHelp(); ctx.restore(); requestAnimationFrame(frame); return; }
    if (MIR) { ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); MIRT = true; }
    drawWorld(clock);
    if (state === 'play' || state === 'dying') drawKlimaFront(clock);
    if (dust && state === 'play') drawDust();
    if (MIR) { MIRT = false; ctx.restore(); }
    if (fin) drawFinFx();
    if (hurtA > 0.01 && (state === 'play' || state === 'dying')) {      // czerwony błysk po uderzeniu
      const gr = ctx.createRadialGradient(W / 2, H / 2, 250, W / 2, H / 2, 950);
      gr.addColorStop(0, 'rgba(225,30,30,0)'); gr.addColorStop(1, `rgba(225,30,30,${Math.min(0.6, hurtA)})`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    if (nyT > 0 && state === 'play') drawNewYear(clock);
    drawNVG(clock, false);
    if (state !== 'start' && state !== 'menu' && state !== 'over' && !(fin && fin.dark > 0.3)) drawHUD();
    drawNVG(clock, true);
    drawNews(dt);
    if (recordFlash > 0 && state === 'play') {
      const a = Math.min(1, recordFlash / 0.4), sc = 1 + Math.max(0, recordFlash - 1.8) * 1.5;
      ctx.globalAlpha = a; outlined(RECORD_TEXT, W / 2, 200, 76 * sc, '#f2c230'); ctx.globalAlpha = 1;
    }
    drawFotoShow();
    if (flashA > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, flashA)})`; ctx.fillRect(0, 0, W, H); }
    if (zakazT > 0 && state === 'play') {
      const on = Math.floor(zakazT * 8) % 2 === 0;
      ctx.fillStyle = on ? 'rgba(225,48,43,0.22)' : 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, W, H);
      outlined('ZAKAZ PALENIA!', W / 2, 330, 120, on ? '#ff2b22' : '#ffffff');
    }
    if (state === 'play' && pauseT > 0 && pauseKind === 'fajrant') drawFajrant();
    if (quiz && (state === 'play' || state === 'dying')) drawQuiz();
    if (cards && state === 'play') drawCards();
    if (pad && state === 'play') drawPadGame();
    if (lk && state === 'play') drawLensGame();
    if (countT > 0 && state === 'play' && !pad && !lk && !quiz && !cards) {
      const n = Math.ceil((countT - 0.8) / 0.8), f = n > 0 ? 1 - ((countT - 0.8) % 0.8) / 0.8 : 1 - countT / 0.8;
      ctx.save(); ctx.globalAlpha = n > 0 ? 1 : Math.min(1, countT / 0.3);
      if (n > 0) { ctx.fillStyle = 'rgba(27,23,20,0.35)'; ctx.fillRect(0, 0, W, H); }
      outlined(n > 0 ? String(n) : 'DO ROBOTY!', W / 2, 380, (n > 0 ? 220 : 120) * (1.25 - Math.min(1, f * 3) * 0.25), n > 0 ? '#ffffff' : '#4cc35a');
      ctx.restore();
    }
    if (state === 'play' && pauseT > 0 && pauseKind === 'spi') {
      const el = SLEEP - pauseT, a = Math.min(1, el / 0.5, pauseT / 0.4);
      ctx.globalAlpha = Math.max(0, a); outlined('NOCNA ZMIANA', W / 2, 300, 110 + Math.sin(clock * 3) * 4, '#bcd0ff'); ctx.globalAlpha = 1;
    }
    if (state === 'start') drawStart(clock);
    if (state === 'menu') drawMenu(clock);
    if (state === 'over') drawOver(clock);
    drawToasts(dt);
    if (paused) drawPaused(clock);
    if (helpOpen) drawHelp(performance.now() / 1000); else if (!((pad || lk || quiz || cards) && state === 'play') && !(state === 'menu' && menuPage) && !(fin && fin.dark > 0.3)) drawFsButton();
    drawIosHelp();
    ctx.restore();
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ sterowanie
  // ------------------------------------------------------------ tryb pełnoekranowy
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  let fsHint = 0;
  function fsRect() { return state === 'title' || state === 'over' ? { x: 24, y: 22, w: 390, h: 60 } : { x: 346, y: 22, w: 390, h: 60 }; }
  function inFs(gx, gy) { const r = fsRect(); return gx > r.x - 8 && gx < r.x + r.w + 8 && gy > r.y - 8 && gy < r.y + r.h + 8; }
  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    try {
      if (fsEl()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (isIPhone && !iosApp) { if (state === 'play' && !paused) setPause(true); iosHelp = true; }   // iPhone: tylko "Do ekranu początkowego"
      else if (fsOk) {
        const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
        // na telefonie od razu obróć poziomo (jeśli przeglądarka pozwala)
        const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* */ } };
        if (r && r.then) r.then(lock).catch(() => { fsHint = 4; }); else lock();
      } else if (isIOS) { if (!iosApp) { if (state === 'play' && !paused) setPause(true); iosHelp = true; } }
      else fsHint = 4;
    } catch (e) { fsHint = 4; }
  }
  function drawFsButton() {
    const r = fsRect(), on = !!fsEl();
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#1b1714'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(r.x, r.y, r.w, r.h, 12) : ctx.rect(r.x, r.y, r.w, r.h); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.9;
    // ikonka: cztery narożniki (do środka, gdy już jest pełny ekran)
    const ix = r.x + 14, iy = r.y + 14, s = 32, c = 10, d = on ? -1 : 1;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
    for (const [px, py, sx, sy] of [[ix, iy, 1, 1], [ix + s, iy, -1, 1], [ix, iy + s, 1, -1], [ix + s, iy + s, -1, -1]]) {
      const ox = on ? px + sx * c : px, oy = on ? py + sy * c : py;
      ctx.moveTo(ox + sx * c * d, oy); ctx.lineTo(ox, oy); ctx.lineTo(ox, oy + sy * c * d);
    }
    ctx.stroke();
    ctx.font = 'bold 22px Arial, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(on ? 'WYJDŹ Z PEŁNEGO EKRANU' : (isIPhone || !fsOk) && isIOS ? (iosApp ? 'JUŻ JAK APLIKACJA' : 'PEŁNY EKRAN (iPhone)') : 'TRYB PEŁNOEKRANOWY', r.x + 60, r.y + r.h / 2 + 1);
    ctx.restore();
    if (fsHint > 0) {
      fsHint -= 1 / 60;
      ctx.save(); ctx.globalAlpha = Math.min(1, fsHint);
      outlined('Ta przeglądarka nie pozwala na pełny ekran.', W / 2, 140, 32, '#ffffff');
      outlined('iPhone: Udostępnij → Do ekranu początkowego', W / 2, 186, 28, '#f2c230');
      ctx.restore();
    }
  }

  let fsDown = false, splashDown = false;
  // kliknięcie zdjęcia startowego = zgoda na dźwięk i pełny ekran: plansza tytułowa od razu gra i jest na pełnym ekranie
  function leaveSplash() {
    if (state !== 'splash') return;
    audio(); titleSnd = true; if (!musicOn) toggleMusic();
    state = 'title';
    if (!fsEl() && fsOk && !isIPhone) {
      try {
        const el = document.documentElement, r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
        const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* */ } };
        if (r && r.then) r.then(lock).catch(() => {}); else lock();
      } catch (e) { /* przeglądarka nie pozwala - gra zostaje w oknie */ }
    }
  }
  let btnDown = null;
  const gameXY = e => { const dpr = cv.width / innerWidth; return [(e.clientX * dpr - OX) / Q, (e.clientY * dpr - OY) / Q]; };
  const isDomUi = e => e.target && e.target.closest && e.target.closest('.dom-ui');
  window.addEventListener('pointerup', e => {
    // pełny ekran można włączyć tylko w geście użytkownika: dotyk kończy się na pointerup
    if (fsDown && e.pointerType !== 'mouse') toggleFullscreen();
    fsDown = false;
    if (splashDown) { splashDown = false; leaveSplash(); }
    if (pad) padUp(e.pointerId);
    if (lk) lkUp(e.pointerId);
    if (holdStop && e.pointerId === holdId) holdStop = false;
    if (btnDown && !isDomUi(e)) {           // przycisk menu / końca zmiany: działa po puszczeniu (udostępnianie wymaga gestu)
      const [gx, gy] = gameXY(e), b = hitBtn(gx, gy);
      if (b && b.id === btnDown) pressBtn(b.id);
    }
    btnDown = null;
  });
  window.addEventListener('pointerdown', e => {
    if (isDomUi(e)) return;                 // pole imienia, obrazek do udostępnienia
    e.preventDefault();
    if (shareBox && shareBox.style.display !== 'none') { hideShare(); return; }
    const [gx, gy] = gameXY(e);
    if (helpOpen) { audio(); helpPress(gx, gy); return; }
    if (iosHelp) { iosHelp = false; return; }
    if (state === 'splash') { splashDown = true; return; }          // przejście na puszczeniu palca (pełny ekran wymaga gestu)
    if (pad && state === 'play' && !paused) { padDown(gx, gy, e.pointerType !== 'mouse', e.pointerId); return; }
    if (lk && state === 'play' && !paused) { lkDown(gx, gy, e.pointerType !== 'mouse', e.pointerId); return; }
    if (inFs(gx, gy) && !(state === 'menu' && menuPage)) { audio(); if (e.pointerType === 'mouse') toggleFullscreen(); else fsDown = true; return; }
    if (paused) {
      if (gx > PAUSE_HELP.x && gx < PAUSE_HELP.x + PAUSE_HELP.w && gy > PAUSE_HELP.y && gy < PAUSE_HELP.y + PAUSE_HELP.h) { openHelp(); return; }
      setPause(false); return;
    }
    if (state !== 'title' && state !== 'start' && state !== 'menu' && state !== 'over' && gx > SPK.x - 10 && gx < SPK.x + SPK.w + 10 && gy > SPK.y - 10 && gy < SPK.y + SPK.h + 10) { audio(); toggleMusic(); return; }
    if (state === 'play' && gx > PAU.x - 6 && gx < PAU.x + PAU.w + 5 && gy > PAU.y - 8 && gy < PAU.y + PAU.h + 8) { setPause(true); return; }
    if (state === 'play' && gx > LEK.x - 5 && gx < LEK.x + LEK.w + 8 && gy > LEK.y - 8 && gy < LEK.y + LEK.h + 8) { toggleLektor(); return; }
    if (state === 'menu' || state === 'over') {
      const b = hitBtn(gx, gy);
      if (b) { btnDown = b.id; return; }
      if (state === 'menu') return;          // w menu trzeba wybrać przycisk
    }
    if (cards) { const i = cardBtns().findIndex(b => gx > b.x && gx < b.x + b.w && gy > b.y && gy < b.y + b.h); if (i >= 0) cardPick(i); return; }
    if (quiz) { const i = quizBtns().findIndex(b => gx > b.x && gx < b.x + b.w && gy > b.y && gy < b.y + b.h); if (i >= 0) quizAnswer(i); return; }
    if (state === 'play' && !quiz && !cards && !pad && !lk && pauseT <= 0 && crossHoldMode()) { audio(); holdStop = true; holdId = e.pointerId; return; }
    if (state === 'play') swipe = { id: e.pointerId, y: gy, t: performance.now(), done: false };
    jump();
  }, { passive: false });
  // przesunięcie palcem w dół = ślizg (skok z tego samego dotknięcia od razu opada)
  let swipe = null;
  window.addEventListener('pointermove', e => {
    if (pad) { const [gx, gy] = gameXY(e); padMove(gx, gy, e.pointerId); return; }
    if (lk) { const [gx, gy] = gameXY(e); lkMove(gx, gy, e.pointerId); return; }
    if (!swipe || swipe.done || e.pointerId !== swipe.id) return;
    const [, gy] = gameXY(e);
    if (performance.now() - swipe.t > 400) { swipe = null; return; }
    if (gy - swipe.y > 55) { swipe.done = true; slide(); }
  });
  window.addEventListener('pointercancel', e => { swipe = null; if (pad) padUp(e.pointerId); if (lk) lkUp(e.pointerId); if (e.pointerId === holdId) holdStop = false; });
  window.addEventListener('keyup', e => { if (/^(Space|ArrowUp|KeyW|Enter)$/.test(e.code) && holdId === -2) holdStop = false; });
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (helpOpen) {
      e.preventDefault();
      if (e.code === 'ArrowLeft') { if (helpCat >= 0) helpGo(-1); }
      else if (e.code === 'ArrowRight' || e.code === 'Space' || e.code === 'Enter') { if (helpCat >= 0) helpGo(1); else helpOpenCat(0); }
      else if (e.code === 'Escape' || e.code === 'Backspace') helpBack();
      else if (e.code === 'KeyH') helpOpen = false;
      else if (helpCat < 0 && /^Digit\d$/.test(e.code)) { const i = (+e.code.slice(5) + 9) % 10; if (HELP[i]) helpOpenCat(i); }
      return;
    }
    if (state === 'menu' && menuPage) { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); menuPage = null; } return; }
    if (e.code === 'KeyH' && state !== 'title' && state !== 'over') { if (state === 'play' || state === 'dying') setPause(true); openHelp(); return; }
    if (e.code === 'KeyM') { audio(); toggleMusic(); return; }
    if (e.code === 'KeyL') { toggleLektor(); return; }
    if (e.code === 'KeyF') { toggleFullscreen(); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { if (paused) setPause(false); else setPause(true); return; }
    if (state === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { pressBtn(female ? 'm' : 'k'); return; }
    if (state === 'menu' && e.code === 'KeyD') { startGame(true); return; }
    if (lk && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (lk.ph === 'intro' && lk.t > 1.2) { lk.ph = 'table'; lk.pt = 0; sfx.chime(); } else if (lk.ph === 'inspect') lkResults(); else if (lk.ph === 'done' && lk.pt > 2.4) lkFinish(); return; }
    if (pad && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (pad.ph === 'intro' && pad.t > 1.2) { pad.ph = 'strip'; pad.pt = 0; sfx.chime(); } else if (pad.ph === 'done' && pad.pt > 1.2) padFinish(); return; }
    if ((cards || quiz) && /^(Digit|Numpad)[123]$/.test(e.code)) { const i = +e.code.slice(-1) - 1; if (cards) cardPick(i); else quizAnswer(i); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') && state === 'play' && !quiz && !cards && !pad && !lk && pauseT <= 0 && !paused && crossHoldMode()) { e.preventDefault(); holdStop = true; holdId = -2; return; }
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) jump(); }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); if (!e.repeat) slide(); }
  });
  window.addEventListener('resize', () => { resize(); if (nameOpen) showName(); });
  // wyjście z karty / zablokowanie telefonu = pauza (gra nie toczy się sama)
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    if (document.hidden) { setPause(true); try { if (AC) AC.suspend(); } catch (e) { /* */ } }
  });
  window.addEventListener('blur', () => setPause(true));

  // do testów automatycznych
  window.__gra = { get state() { return state; }, set state(v) { state = v; }, get iosHelp() { return iosHelp; }, get score() { return score; }, get lives() { return lives; },
    get player() { return P; }, get obstacles() { return obstacles; }, get machines() { return machines; }, jump,
    get items() { return items; }, get started() { return started; }, set started(v) { started = v; },
    get pause() { return pauseT; }, get speed() { return speed; }, get boost() { return boost; }, get photos() { return photos; },
    get specials() { return specials; }, get pauseKind() { return pauseKind; }, get night() { return nightA; }, get passed() { return passed; }, set passed(v) { passed = v; }, get locked() { return locked(); },
    get gz() { return gz; }, get started2() { return started; }, set score(v) { score = v; }, get hasMedal() { return hasMedal; }, get halfLens() { return halfLens; }, set lives(v) { lives = v; },
    get streak() { return streak; }, get LIVE() { return LIVE; }, liveRecord(n, s) { liveRecord(n, s); }, startQuiz() { startQuiz(); }, get quiz() { return quiz; }, spawnGold() { lens = { x: P.x + 30, y: 420, vx: 340, vy: -620, rot: 0, t: 0, gold: true }; }, get NET() { return NET; }, set nextWashAt(v) { nextWashAt = v; }, get nvgT() { return nvgT; }, set nvgAt(v) { nvgAt = v; }, get nvgItem() { return nvgItem; }, get klima() { return klima; }, klimaInfo() { return klimaAt + (klimaCold ? 'Z' : 'G'); }, set klimaAt(v) { klimaAt = v; }, get klimaK() { return klimaK; }, get P() { return P; }, get goo() { return goo; }, get bottles() { return bottles; }, get coolT() { return coolT; }, set streak(v) { streak = v; }, get gangOn() { return gangOn; }, get lockTab() { return lockTab; }, get wear() { return wear; }, get mult() { return mult; }, get djT() { return djT; }, set djT(v) { djT = v; },
    get donuts() { return donuts; }, get env() { return env; }, get mietek() { return mietek; }, get duet() { return duet; },
    get news() { return news; }, get donutPending() { return donutPending; }, get donutT() { return donutT; }, get paused() { return paused; }, get clockMin() { return clockMin; }, get rank() { return rank; },
    get female() { return female; }, get daily() { return daily; }, get G() { return G; }, get toasts() { return toasts; },
    get shareFile() { return shareFile; }, get nameOpen() { return nameOpen; }, get board() { return board; }, get goalDone() { return goalDone; },
    set nextMietekAt(v) { nextMietekAt = v; }, set nextDuetAt(v) { nextDuetAt = v; }, set donutAt(v) { donutAt = v; }, set envAt(v) { envAt = v; },
    get audit() { return audit; }, get power() { return power; }, get puddles() { return puddles; }, get lens() { return lens; },
    get slipT() { return slipT; }, get shiftNo() { return shiftNo; }, get shiftMul() { return shiftMul; }, get protocol() { return protocol; },
    set auditAt(v) { auditAt = v; }, set powerAt(v) { powerAt = v; }, set nextPuddleAt(v) { nextPuddleAt = v; }, set hat(v) { hat = v; },
    set bestEver(v) { bestEver = v; }, get bestEver() { return bestEver; }, spawnLens() { lens = { x: P.x + 30, y: 420, vx: 340, vy: -620, rot: 0, t: 0 }; },
    slide, get rush() { return rush; }, get prez() { return prez; }, get dust() { return dust; }, get hungry() { return hungry; }, set hungry(v) { hungry = v; },
    get sandwiches() { return sandwiches; }, set rushAt(v) { rushAt = v; }, set prezAt(v) { prezAt = v; }, set smokeAt(v) { smokeAt = v; },
    set breakfastAt(v) { breakfastAt = v; }, get CAL() { return CAL; }, get nightHall() { return nightHall; }, set shiftNo(v) { shiftNo = v; },
    dbgObs(id, x) { const def = OBSTACLES.find(o => o.id === id); let w, h;
      if (def.tape) { w = 64; h = def.over ? FEET_Y - OVER_GAP : 105; } else { const a = IMG['przeszkody/' + id]; w = a.w * obsK(def); h = a.h * obsK(def); }
      const y = def.tape ? (def.over ? 0 : FEET_Y - h) : def.over ? FEET_Y - OVER_GAP - def.hb[3] * h : FEET_Y - h * def.ground;
      obstacles.push({ def, x, w, h, y, bob: 0, v: 0 }); },
    set nextObs(v) { nextObs = v; }, dbgQuiet() { rspIn = vendIn = budaIn = szlIn = crossIn = 1e9; lkAt = 1e9; }, get MIR() { return MIR; }, get wig() { return wig; }, get wigA() { return wigA; }, get outfit() { return outfit; }, get fin() { return fin; }, get fired() { return fired; }, get mirr() { return mirr; }, get shown() { return shown(); }, get mirT() { return mirT; }, dbgSmoke() { smokeAt = 0; }, dbgPause(k) { startPause(k); }, dbgCross(k) { cross = { kind: k, x: P.x + 700, t: -1, done: false, hit: false, stopped: false, hitT: -1, hitN: -1, fly: [] }; }, set dust(v) { dust = v; }, set lensT(v) {},
    get helpOpen() { return helpOpen; }, openHelp, set helpPage(v) { helpPage = v; }, set helpCat(v) { helpCat = v; helpPage = 0; }, get helpCat() { return helpCat; },
    setPause, pressBtn, startGame, get stateObj() { return { state }; },
    dbgPause(k) { startPause(k); }, dbgCross(k) { cross = { kind: k, x: P.x + 700, t: -1, done: false, hit: false, stopped: false, hitT: -1, hitN: -1, fly: [] }; }, pushToast(o) { toasts.push(o); }, set menuPage(v) { menuPage = v; menuPageT = 0; }, get menuPage() { return menuPage; }, liveFake(n) { LIVE.ok = true; LIVE.who = new Map(); LIVE.fem = new Map(); for (let i = 0; i < n; i++) { LIVE.who.set('f' + i, ['ADAM', 'KASIA', 'ZBYCH', 'OLA', 'MIREK', 'EWA', 'JANEK', 'BOGDAN', 'ANIA'][i % 9]); LIVE.fem.set('f' + i, i % 2); } }, addGraf(x, v) { photos.push({ x, rot: -2, graf: true, v: v || 0, y: 440, p: 0, snd: 0 }); }, get rsps() { return rsps; }, get clock() { return clock; }, set clock(v) { clock = v; }, get pad() { return pad; }, get vend() { return vend; }, get buda() { return buda; }, get szl() { return szl; }, get palacz() { return palacz; }, palaczNew() { palaczNew(); }, set nextItem(v) { nextItem = v; }, set szlIn(v) { szlIn = v; }, set budaIn(v) { budaIn = v; }, spawnVend(dx) { vend = vendNew(P.x + (dx || 600)); }, get lk() { return lk; }, set lkAt(v) { lkAt = v; }, get lkAt() { return lkAt; }, get lkBad() { return lkBad; }, set lkBadAt(v) { if (lkBad) lkBad.at = v; }, startLens() { startLens(); }, lkDown(x, y, tch) { lkDown(x, y, tch, 1); }, lkMove(x, y) { lkMove(x, y, 1); }, lkUp() { lkUp(1); }, get cross() { return cross; }, set crossIn(v) { crossIn = v; }, set holdStop(v) { holdStop = v; }, get holdStop() { return holdStop; }, get countT() { return countT; }, startPadGame() { startPadGame(); }, get padWear() { return padWear; }, get padRuns() { return padRuns; }, set padWear(v) { padWear = v; }, get padTop() { return padTop; }, padDown(x, y, tch) { padDown(x, y, tch, 1); }, padMove(x, y) { padMove(x, y, 1); }, padUp() { padUp(1); }, set rspIn(v) { rspIn = v; }, get ups() { return ups; }, get cards() { return cards; }, get nyT() { return nyT; }, set clockMin(v) { clockMin = v; }, dbgGz(forced, only) { lastGz = -99; grazynaOut(forced, only); } };

  resize();
  loadAssets().then(() => {
    reset();
    requestAnimationFrame(t => { last = t; frame(t); });
  }).catch(err => {
    ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif'; ctx.fillText(String(err), 20, 40);
  });
})();
