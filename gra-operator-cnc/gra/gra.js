/* Operator CNC - gra przeglądarkowa.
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
  const SPEED0 = 560, SPEED_MAX = 1180, ACCEL = 20;   // tempo: start, max, przyrost na sekundę
  const REACTION = 0.32;         // s na reakcję po wylądowaniu
  const PAUSE = 1.5;             // przerwa na fajkę / kawę (s)
  const CIG_AT = 20, COFFEE_AT = 30;        // po ilu uruchomionych maszynach pojawiają się fajki / kawa
  const NIGHT_AT = 50, SLEEP = 5;           // nocna zmiana: drzemka na materacu (s)
  const WASH = 3;                           // mycie maszyny Karczerem (najwyżej s)
  const SMOKE = 2;                          // palenie (s)
  const DUR = { pali: SMOKE, kawa: PAUSE, myje: WASH, spi: SLEEP, foto: 5, medal: 5 };
  const COFFEE_MUL = 1.10, COFFEE_CHAIN = 5;  // kawa: +10% tempa, najwyżej 5 pod rząd
  const SPEED_CAP = 1500;                   // twardy limit tempa (żeby dało się grać)
  const SLOW_MUL = 0.85, SLOW_TIME = 5;     // po papierosie: 5 s wolniej o 15%
  const GZ_EVERY = 25, GZ_TIME = 2.8, GZ_FINE = 5;   // Grażyna z BHP: nie częściej niż co 25 maszyn, kara -5
  const FOTO_AT = 90, MEDAL_AT = 140;
  const NICE_TEXTS = ['ŁADNIE DZIŚ WYGLĄDASZ!', 'WZOROWY OPERATOR!', 'OKULARY SĄ? BRAWO!', 'UWAŻAJ NA SIEBIE, ZŁOTKO!',
    'TAK TRZYMAĆ!', 'PRZYNIOSŁAM CI DROŻDZÓWKĘ!', 'ALE TU CZYSTO!'];
  // punkty medalu na obrazkach operatora: [lewa wstążka x,y, prawa x,y, medal x,y]
  const MEDAL = { stoi: [194, 254, 230, 256, 210, 309], biegnie: [228, 262, 263, 272, 233, 319],
    biegnie2: [224, 249, 258, 257, 230, 306], skacze: [184, 203, 220, 200, 208, 255], pali: [189, 254, 225, 255, 207, 309],
    pije: [189, 254, 225, 255, 207, 309], myje: [175, 254, 211, 253, 197, 308], spi: [306, 179, 306, 143, 360, 159] };
  const ITEM_S = 0.6, ITEM_Y = 372;         // skala i górna krawędź fant do złapania (tylko w skoku)
  const PHOTO_S = 0.55;
  const GLOW_PAD = 22;           // poświata przeszkód
  const BOSS_TIME = 2.6;         // ile sekund kierownik wystaje zza maszyny
  const LIVES = 3;
  const PLAYER_X = 380;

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
    { id: 'kret_bhp',         hb: [0.18, 0.84, 0.30], ground: 0.96 },
    { id: 'kubek_kierownika', hb: [0.16, 0.80, 0.26], ground: 0.90 },
    { id: 'skrzynka',         hb: [0.09, 0.93, 0.12], ground: 0.95 },
    { id: 'waz_myjacy',       hb: [0.30, 0.95, 0.905], ground: 0.95, wall: 0.42, weight: 0.7 },  // wall: zwoje na ścianie (ułamek szerokości)
  ];
  const OBS_WEIGHT = OBSTACLES.reduce((a, o) => a + (o.weight || 1), 0);
  function pickObstacle() {
    let r = Math.random() * OBS_WEIGHT;
    for (const o of OBSTACLES) { r -= o.weight || 1; if (r <= 0) return o; }
    return OBSTACLES[0];
  }
  const HIT_TEXTS = ['AUĆ!', 'NO ŻESZ...', 'KTO TO TU POSTAWIŁ?!', 'MOJE KOLANO!', 'ZNOWU?!'];
  const START_TEXTS = ['CHODZI!', 'JEDZIE!', 'POLERUJE!', 'JAZDA!'];
  const MISS_TEXTS = ['MASZYNA STOI!', 'PRZESTÓJ!', 'KIEROWNIK WIDZIAŁ!', 'A KTO TO WŁĄCZY?!'];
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

  // sama poświata (miękki żółty blask) wokół sprite'a - liczona raz, potem tylko rysowana
  function glow(key, k) {
    const ck = key + '@' + k + '@glow';
    let c = cache.get(ck);
    if (!c) {
      const a = IMG[key], src = sprite(key, k), pad = GLOW_PAD * Q, off = 10000;
      c = document.createElement('canvas');
      c.width = src.width + pad * 2; c.height = src.height + pad * 2;
      const g = c.getContext('2d');
      g.shadowColor = 'rgba(255, 214, 64, 1)'; g.shadowBlur = pad * 0.7; g.shadowOffsetX = off;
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
  function waterSound() {
    const ac = AC; if (!ac) return () => {};
    const len = ac.sampleRate, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; src.loop = true;
    f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.6;
    f2.type = 'peaking'; f2.frequency.value = 400; f2.gain.value = 8;
    const t = ac.currentTime;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.15);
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
    const playing = state === 'play' && !(pauseT > 0 && (pauseKind === 'spi' || pauseKind === 'foto' || pauseKind === 'medal'));
    if (!playing) { nextNoteT = ac.currentTime + 0.1; return; }
    while (nextNoteT < ac.currentTime + 0.25) {
      const m = MEL[step % 32];
      if (m) note(m, nextNoteT, STEP * 0.9, 'triangle', 0.045);
      if (step % 2 === 0) { const b = BASS[(step / 2) % 16]; if (b) note(b, nextNoteT, STEP * 1.6, 'square', 0.018); }
      if (step % 4 === 2) note(96, nextNoteT, 0.03, 'square', 0.006);   // cyk-cyk
      nextNoteT += STEP; step++;
    }
  }, 50);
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
  function toggleMusic() { musicOn = !musicOn; try { localStorage.setItem('operatorCNC_muzyka', musicOn ? '1' : '0'); } catch (e) { /* */ } }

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
    record: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.16, 0.06), i * 110)); },
  };

  // ------------------------------------------------------------ stan gry
  let state = 'title';          // title (obrazek) | start (instrukcja) | play | dying | over
  let P, machines, obstacles, particles, texts, items, photos, smoke, flying;
  let halfLens = 0, started = 0, boost = 0, coffees = 0, coffeeMul = 1, chain = 0, slowT = 0, gz = null, lastGz = 0, zakazT = 0, flashA = 0,
    fotoDone = false, medalDone = false, hasMedal = false, foto = null, wallFoto = false, nextItem = 0, nextPhoto = 0, pauseT = 0, pauseKind = '', pauseFx = 0;
  let specials = [], queued = [], water = [], nextWashAt = 0, nextSleepAt = 0, passed = 0, due = '', dimUntil = 0, night = false, nightA = 0, stopWater = null, snoreT = 0;
  let speed, time, score, lives, wallX, floorX, nextObs, best = 0, overT = 0, newBest = false, recordShown = false, startBest = 0;
  let shakeT = 0, shakeDur = 1, shakeAmp = 0, dyingT = 0, recordFlash = 0, counterFlash = 0;
  try { best = +localStorage.getItem('operatorCNC_rekord') || 0; } catch (e) { /* brak dostępu */ }

  function reset() {
    P = { x: PLAYER_X, y: FEET_Y, vy: 0, air: false, inv: 0, buf: 0, anim: 0, treat: null };
    machines = []; obstacles = []; particles = []; texts = [];
    speed = SPEED0; time = 0; score = 0; lives = LIVES; halfLens = 0; wallX = 0; floorX = 0; shakeT = 0; dyingT = 0;
    items = []; photos = [{ x: rnd(700, 1100), rot: rnd(-5, 3) }]; smoke = []; flying = [];
    started = 0; boost = 0; coffees = 0; coffeeMul = 1; chain = 0; slowT = 0; gz = null; lastGz = 0; zakazT = 0; flashA = 0;
    fotoDone = false; medalDone = false; hasMedal = false; foto = null; wallFoto = false; nextItem = rnd(2, 5); nextPhoto = rnd(8, 15); pauseT = 0; pauseKind = '';
    specials = []; queued = []; water = []; nextWashAt = rint(20, 30); nextSleepAt = NIGHT_AT; passed = 0; due = ''; dimUntil = 0; night = false; nightA = 0;
    if (stopWater) { stopWater(); stopWater = null; }
    nextObs = rnd(600, 1000); newBest = false; recordShown = false; startBest = best;
    let x = rnd(700, 1000);
    while (x < W + 1800) x = addMachine(x);
    nextMachineX = x;
  }

  // losowa maszyna; zwraca x, od którego może stanąć następna (losowy odstęp)
  function addMachine(x) {
    const def = MACHINES[Math.floor(Math.random() * MACHINES.length)];
    const a = IMG['maszyny/' + def.id + '_otwarta'];
    machines.push({ def, x, w: a.w * MK, h: a.h * MK, running: false, missed: false, t: 0, boss: -1, bossSide: 1 });
    const r = Math.random();
    const gap = r < 0.25 ? rnd(160, 260)         // ciasno, dwie pod rząd (kierownik się zmieści)
      : r < 0.75 ? rnd(250, 900)                // zwykła przerwa
      : rnd(1000, 2200);                        // długo nic
    return x + a.w * MK + gap;
  }
  let nextMachineX = 0;

  // Próbuje postawić przeszkodę za prawą krawędzią ekranu. Zwraca 0, jeśli się udało,
  // albo o ile trzeba ją przesunąć, żeby nie stała w miejscu lądowania po skoku do maszyny.
  function tryObstacle() {
    let def = pickObstacle();
    const x = W + 40;
    // wąż: zwoje najlepiej widać na gołej ścianie - zwykle szukamy innego miejsca niż za maszyną
    if (def.wall && Math.random() < 0.65 && machines.some(m => {
      const ww = IMG['przeszkody/' + def.id].w * S;
      return x + def.wall * ww > m.x + m.def.body[0] * m.w - 20 && x < m.x + m.def.body[1] * m.w + 20; }))
      while (def.wall) def = pickObstacle();
    const a = IMG['przeszkody/' + def.id];
    const w = a.w * S, h = a.h * S;
    const hx0 = x + def.hb[0] * w, hx1 = x + def.hb[1] * w;
    const v = Math.min(SPEED_CAP, speed * 1.1);
    const land = v * AIR, react = v * REACTION;
    // Karczer i materac: przed nimi i za nimi luz
    for (const sp of specials) {
      if (hx1 > sp.x - 300 && hx0 < sp.x + sp.w + land * 0.5 + react + 200) return sp.x + sp.w + land * 0.5 + react + 220 - hx0;
    }
    for (const m of machines) {
      if (m.running || m.missed) continue;
      const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w;
      if (hx0 >= z0 + 10 && hx1 <= z1 - 10) continue;     // stoi w oknie maszyny: jeden skok załatwia oba
      // zakazana jest tylko strefa lądowania po skoku z okna (od najwcześniejszego do najpóźniejszego) + czas reakcji;
      // przeszkodę przed maszyną i w łuku skoku widać zawczasu, więc da się dobrać moment wybicia
      if (hx1 > z0 + land - 60 && hx0 < z1 + land + react) return (z1 + land + react) - hx0 + 20;
    }
    obstacles.push({ def, x, w, h, y: FEET_Y - h * def.ground, bob: Math.random() * 6 });
    return 0;
  }

  function jump() {
    audio();
    if (state === 'play' && pauseT > 0) {          // na przerwie nie skacze
      if (pauseKind === 'myje' && DUR.myje - pauseT > 0.5) pauseT = Math.min(pauseT, 0.001);   // dość mycia
      return;
    }
    if (state === 'title') { state = 'start'; return; }
    if (state === 'start') { state = 'play'; reset(); return; }
    if (state === 'play' && locked()) return;      // widać Karczer / materac: operator sam do niego biegnie
    if (state === 'dying') return;
    if (state === 'over') { if (overT > 0.6) { state = 'play'; reset(); } return; }
    if (!P.air) doJump(); else P.buf = 0.14;   // bufor: skok tuż przed lądowaniem
  }
  // blokada skoku od pojawienia się Karczera / materaca do dobiegnięcia
  const locked = () => specials.some(sp => !sp.done);
  function doJump() { P.vy = -JUMP_V; P.air = true; P.buf = 0; sfx.jump(); }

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
    counterFlash = Math.max(0, counterFlash - dt);
    if (state === 'dying') {
      dyingT += dt; updateFx(dt, 0);
      if (dyingT >= DEATH_SHAKE) { state = 'over'; overT = 0; }
      return;
    }
    if (state !== 'play') { overT += dt; return; }
    for (const m of machines) { if (m.running) m.t += dt; if (m.boss >= 0) m.boss += dt; }
    zakazT = Math.max(0, zakazT - dt); flashA = Math.max(0, flashA - dt * 1.8);
    if (pauseT > 0) { updateGrazyna(dt, 0); updatePause(dt); return; }     // przerwa: świat stoi
    time += dt;
    slowT = Math.max(0, slowT - dt);
    speed = Math.min(SPEED_CAP, Math.min(SPEED_MAX, SPEED0 + time * ACCEL) * coffeeMul) * (slowT > 0 ? SLOW_MUL : 1);
    updateGrazyna(dt, speed * dt);
    const dx = speed * dt;
    wallX = (wallX - dx * 0.45) % W;
    floorX = (floorX - dx) % W;

    // gracz
    P.anim += dt * speed / 480;
    if (P.air) {
      P.vy += GRAV * dt; P.y += P.vy * dt;
      if (P.y >= FEET_Y) {
        P.y = FEET_Y; P.vy = 0; P.air = false;
        if (P.treat) { startPause(P.treat); P.treat = null; P.buf = 0; return; }   // złapał w skoku: przerwa po wylądowaniu
        if (queued.length) { startPause(queued.shift()); P.buf = 0; return; }
        if (P.buf > 0 && !locked()) doJump();
      }
    }
    P.buf = Math.max(0, P.buf - dt);
    P.inv = Math.max(0, P.inv - dt);

    // maszyny
    for (const m of machines) {
      m.x -= dx;
      const z0 = m.x + m.def.zone[0] * m.w, z1 = m.x + m.def.zone[1] * m.w;
      if (!m.running && P.air && P.x > z0 && P.x < z1) {
        if (m.boss >= 0 && m.boss < BOSS_TIME - 0.3) m.boss = BOSS_TIME - 0.3;   // jednak włączył: chowa się
        m.running = true; score++; started++; passed++; sfx.machine();
        // rekord padł w trakcie zmiany
        if (!recordShown && startBest > 0 && score > startBest) {
          recordShown = true; recordFlash = 2.2; sfx.record();
        }
        const wx = m.x + (m.def.zone[0] + m.def.zone[1]) / 2 * m.w;
        burst(wx, MACH_BASE_Y - m.h * 0.55, 26, ['#ffffff', '#f4f3ee', '#cfe3ee'], 420, 120);
        say(START_TEXTS[Math.floor(Math.random() * START_TEXTS.length)], wx, MACH_BASE_Y - m.h - 20, '#4cc35a');
      }
      // kara: okno maszyny minęło operatora, a ona dalej stoi otwarta
      if (!m.running && !m.missed && z1 < P.x - 50 && state === 'play') {
        m.missed = true; passed++;
        if (locked()) { m.free = true; continue; }   // nie dało się skoczyć - bez kary
        bossOut(m);
        // kara: minus punkt (licznik nie schodzi poniżej zera)
        if (score > 0) { score--; say('-1', W - 160, 150, '#e1302b'); }
        counterFlash = 0.6; sfx.miss(); shake(0.2, 10);
      }
    }
    while (machines.length && machines[0].x + machines[0].w < -50) machines.shift();
    nextMachineX -= dx;
    // maszyny planujemy daleko za ekranem, żeby przeszkody wiedziały, gdzie trzeba będzie skakać
    if (nextMachineX < W + 1800) nextMachineX = addMachine(Math.max(nextMachineX, W + 60));

    // przeszkody
    if (!due && !specials.length) nextObs -= dx;     // przed Karczerem / materacem droga musi być pusta
    if (nextObs <= 0) {
      const delay = tryObstacle();
      if (delay > 0) nextObs = delay;                // przesuń za strefę lądowania
      else {
        const minGap = speed * (AIR + REACTION) + 60;    // da się wylądować, zobaczyć i odbić
        const r = Math.random();
        const sec = r < 0.4 ? rnd(0.55, 0.9) : r < 0.85 ? rnd(0.9, 1.6) : rnd(1.6, 2.6);   // losowe odstępy
        nextObs = Math.max(minGap, speed * sec * Math.max(0.6, 1 - time / 60));
      }
    }
    const pb = playerBox();
    for (const o of obstacles) {
      o.x -= dx;
      if (!o.hit && P.inv <= 0 && state === 'play') {
        const hx0 = o.x + o.def.hb[0] * o.w, hx1 = o.x + o.def.hb[1] * o.w, hy0 = o.y + o.def.hb[2] * o.h;
        if (pb.x1 > hx0 && pb.x0 < hx1 && pb.y1 > hy0) hit(o);
      }
    }
    while (obstacles.length && obstacles[0].x + obstacles[0].w < -50) obstacles.shift();

    // zdjęcie na ścianie (jedzie z paralaksą ściany)
    for (const ph of photos) ph.x -= dx * 0.45;
    photos = photos.filter(ph => ph.x > -300);
    nextPhoto -= dt;
    if (nextPhoto <= 0) {
      photos.push({ x: W + 40, rot: rnd(-6, 4), zasl: wallFoto && Math.random() < 0.5 });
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
    if (due && roadClear && (due === 'spi' || washTarget)) {
      const key = due === 'spi' ? 'ui/materac' : 'ui/karczer', a = IMG[key];
      specials.push({ kind: due, key, x: W + 60, w: a.w * S, h: a.h * S });
      if (due === 'spi') { night = true; nextSleepAt = (Math.floor(passed / NIGHT_AT) + 1) * NIGHT_AT; say('ŚWIATŁA GASNĄ...', W / 2, 260, '#bcd0ff'); }
      else { nextWashAt = passed + rint(20, 30); say('KARCZER!', W / 2, 260, '#f2c230'); }
      if (nextWashAt <= nextSleepAt && nextWashAt > nextSleepAt - 8) nextWashAt = nextSleepAt + rint(8, 14);   // nie tuż przed materacem
      due = ''; nextObs = 0;
    }
    if (night && !specials.some(sp => sp.kind === 'spi') && !(pauseT > 0 && pauseKind === 'spi') && passed >= dimUntil) night = false;   // jasno po 10 maszynach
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
    const nearFree = !obstacles.some(o => o.x + o.w > P.x - 60 && o.x < P.x + 700) && !P.air && !specials.length;
    if (!fotoDone && started >= FOTO_AT && nearFree) { fotoDone = true; startPause('foto'); updateFx(dt, dx); return; }
    if (!medalDone && passed >= MEDAL_AT && nearFree) { medalDone = true; startPause('medal'); updateFx(dt, dx); return; }

    // fanty do złapania: fajki po 20 maszynach, kawa od 30
    if (started >= CIG_AT) {
      nextItem -= dt;
      if (nextItem <= 0 && !items.length && !P.treat) {
        const kawa = started >= COFFEE_AT && chain < COFFEE_CHAIN && Math.random() < 0.65;
        const key = kawa ? 'ui/kawa' : 'ui/paczka_papierosow', a = IMG[key];
        items.push({ kind: kawa ? 'kawa' : 'pali', key, x: W + 60, w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6 });
        nextItem = rnd(5, 9);
        if (!seenItem[kawa ? 1 : 0]) { seenItem[kawa ? 1 : 0] = true; say(kawa ? 'KAWA!' : 'FAJKI!', W - 260, 300, '#f2c230'); }
      }
    }
    for (const it of items) {
      it.x -= dx;
      if (!it.got && P.air && !P.treat && pb.x1 > it.x + 8 && pb.x0 < it.x + it.w - 8 && pb.y0 < ITEM_Y + it.h - 10) {
        it.got = true; P.treat = it.kind;
        if (it.kind === 'pali') { sfx.whistle(); say('FAJECZKA!', P.x + 40, P.y - 330, '#f2c230'); }
        else { sfx.coffee(); say('KAWUSIA!', P.x + 40, P.y - 330, '#f2c230'); }
        burst(it.x + it.w / 2, ITEM_Y + it.h / 2, 14, ['#f2c230', '#ffffff'], 300, 100);
      }
    }
    items = items.filter(it => !it.got && it.x + it.w > -40);
    updateFx(dt, dx);
  }
  const seenItem = [false, false];

  // usta operatora w pozach "pali" i "pije" (współrzędne obrazka 420x610, stopy w 205,574)
  const mouth = kind => kind === 'pali' ? { x: P.x + (248 - 205) * S, y: P.y - (574 - 237) * S }
    : { x: P.x + (244 - 205) * S, y: P.y - (574 - 226) * S };

  // śpiący leży na materacu (obrazek 660x250: głowa po lewej, plecy ok. y=232)
  function sleepPos() {
    const m = specials.find(sp => sp.kind === 'spi') || { x: P.x - 120, w: 726 * S };
    return { x: m.x - 28, y: FEET_Y + 6 - 150 * S + 40 * S - 226 * S + 50, mx: m.x };
  }
  function startPause(kind) {
    if (kind === 'pali' && Math.random() < 0.7) grazynaOut(true);
    pauseT = DUR[kind]; pauseKind = kind; pauseFx = 0; P.buf = 0;
    if (kind === 'myje') { stopWater = waterSound(); say('MYCIE MASZYNY!', P.x + 120, P.y - 340, '#5aa9d6'); }
    if (kind === 'foto') foto = { wx: 0 };
    if (kind === 'spi') { snoreT = 0.4; }
  }
  // dysza lancy w pozie "myje" (obrazek 420x610, stopy w 205,574)
  const nozzle = () => ({ x: P.x + (400 - 205) * S, y: P.y - (574 - 278) * S });

  function updatePause(dt) {
    const el = DUR[pauseKind] - pauseT;           // ile już trwa przerwa
    pauseT -= dt;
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
      if (el >= 2.9 && pauseFx === 2) { pauseFx = 3; sfx.pat(); say('DOBRA ROBOTA!', P.x - 140, P.y - 380, '#ffffff'); }
    }
    if (pauseKind === 'spi') {
      snoreT -= dt;
      if (snoreT <= 0) { snoreT = 1.7; snore(); const sl = sleepPos(); say('Z', sl.x + 110 + rnd(-10, 10), sl.y + 10, '#ffffff'); }
    }
    if (pauseKind === 'pali') {
      // zaciąga się... potem wypuszcza dym z ust
      if (el >= 1.2 && pauseFx === 0) { pauseFx = 1; sfx.exhale(); }
      if (el >= 1.2 && el < SMOKE - 0.1 && Math.random() < 0.4) {
        const m = mouth('pali');
        smoke.push({ x: m.x + 6, y: m.y, vx: rnd(120, 320), vy: rnd(-130, -10), r: rnd(6, 11), t: 0, life: rnd(1.4, 2.2) });
      }
    } else if (pauseKind === 'kawa') {
      // pije... wyrzuca kubek za siebie
      if (el >= 1.05 && pauseFx === 0) {
        pauseFx = 1; sfx.throwCup();
        const m = mouth('pije');
        flying.push({ key: 'ui/kawa', x: m.x - 30, y: m.y - 40, vx: -380, vy: -900, rot: 0, vr: -9, t: 0 });
      }
    }
    if (pauseT <= 0) {
      pauseT = 0;
      if (pauseKind === 'myje') { if (stopWater) stopWater(); stopWater = null; say('LŚNI!', P.x + 300, P.y - 330, '#5aa9d6');
        slowT = SLOW_TIME; say('ZMĘCZONY...', P.x + 60, P.y - 380, '#9aa0a6'); }   // po myciu 5 s wolniej
      if (pauseKind === 'spi') {
        say('POBUDKA!', P.x + 60, P.y - 330, '#f2c230'); dimUntil = passed + 10;
        // wyspany operator: pół soczewki; dwie drzemki = cała soczewka
        if (halfLens) { halfLens = 0; lives = Math.min(LIVES, lives + 1); say('+1 SOCZEWKA!', 260, 150, '#cfe3ee'); }
        else { halfLens = 1; say('+½ SOCZEWKI', 260, 150, '#cfe3ee'); }
        sfx.medal();
      }
      if (pauseKind === 'pali') { slowT = SLOW_TIME; chain = 0; say('WOLNIEJ...', P.x + 60, P.y - 330, '#9aa0a6'); }
      if (pauseKind === 'foto') { fotoEnd(); }
      if (pauseKind === 'medal') say('DO ROBOTY!', P.x + 80, P.y - 330, '#4cc35a');
      if (queued.length) { startPause(queued.shift()); return; }
      if (pauseKind === 'kawa') {
        coffees++; chain++; coffeeMul *= COFFEE_MUL; boost = Math.round((coffeeMul - 1) * 100);
        sfx.turbo(); say(chain >= COFFEE_CHAIN ? 'TURBO! (DOŚĆ KAWY)' : 'TURBO! +10%', P.x + 60, P.y - 330, '#4cc35a');
        burst(P.x - 40, P.y - 20, 14, ['#d8cfc2', '#ffffff'], 260, 80);
      }
    }
    updateFx(dt, 0);
  }

  // cząsteczki i napisy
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
    for (const t of texts) { t.t += dt; t.y -= (t.lock ? 25 : 60) * dt; t.x -= dx * (t.lock ? 1 : 0.3); }
    texts = texts.filter(t => t.t < (t.lock ? 2.2 : 1.2));
  }

  function playerBox() {
    return { x0: P.x - 46, x1: P.x + 52, y0: P.y - 250, y1: P.y - (P.air ? 46 : 10) };
  }

  // Kierownik: najlepiej wychyla się zza lewej krawędzi następnej maszyny przed operatorem,
  // twarzą do niego. Gdy takiej nie widać - zza prawej krawędzi ominiętej maszyny.
  function bossOut(missed) {
    const txt = MISS_TEXTS[Math.floor(Math.random() * MISS_TEXTS.length)];
    // najdalsza widoczna maszyna przed operatorem - kierownika widać wtedy najdłużej
    const ahead = machines.filter(n => n !== missed && n.boss < 0 && n.x + n.def.body[0] * n.w > P.x + 300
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
      if (m.boss < 0 && b0 > P.x + 320 && b0 < W - 160) spots.push({ mode: 'maszyna', m }, { mode: 'maszyna', m });
    }
    for (let i = -1; i < 2; i++) for (const [wx] of WINDOWS) {
      const x = Math.floor(wallX + i * W) - i * 0.5 + wx;
      if (x > P.x + 220 && x + 320 < W - 20) spots.push({ mode: 'okno', wx: x });
    }
    const ok = only ? spots.filter(x => x.mode === only) : spots;
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
  }
  function grazynaOut(forced, only) {
    if (gz || passed - lastGz < GZ_EVERY) return;
    const sp = grazynaSpot(only); if (!sp) return;
    gz = { ...sp, t: 0, caught: false, nice: !forced && Math.random() < 0.6 };
    lastGz = passed;
  }
  function updateGrazyna(dt, dx) {
    if (!gz && passed - lastGz >= GZ_EVERY && pauseT <= 0 && Math.random() < dt * 0.08) grazynaOut(false);
    if (!gz) return;
    gz.t += dt;
    if (gz.mode === 'okno') gz.wx -= dx * 0.45;
    const out = gz.t > 0.3 && gz.t < GZ_TIME - 0.3;
    // przyłapała na papierosie!
    if (out && !gz.caught && pauseT > 0 && pauseKind === 'pali') {
      gz.caught = true; gz.t = Math.min(gz.t, 0.5); zakazT = 1.5;
      score = Math.max(0, score - GZ_FINE); counterFlash = 1.5; shake(1.5, 22); sfx.busted();
      say('-' + GZ_FINE, W - 160, 150, '#e1302b');
      gzSay('PRZYŁAPANY!', '#e1302b');
    }
    if (out && !gz.said && !gz.caught && gz.t > 0.6) {
      gz.said = true;
      if (gz.nice) gzSay(NICE_TEXTS[Math.floor(Math.random() * NICE_TEXTS.length)], '#ffd84d');
    }
    if (gz.t > GZ_TIME + (gz.caught ? 0.6 : 0)) gz = null;
  }
  function gzSay(str, c) {
    const x = gz.mode === 'okno' ? gz.wx + 160 : gz.m.x + gz.m.def.body[0] * gz.m.w - 40;
    say(str, Math.max(300, Math.min(W - 300, x)), gz.mode === 'okno' ? 380 : MACH_BASE_Y - 430, c, true);
  }

  // ------------------------------------------------------------ fotograf
  function fotoEnd() {
    wallFoto = true;
    photos.push({ x: W * 0.62 - 150 * PHOTO_S * 1.1, rot: -3, zasl: true });
    foto = null;
  }

  function shake(dur, amp) { shakeT = dur; shakeDur = dur; shakeAmp = amp; }

  function hit(o) {
    o.hit = true; P.inv = 1.6;
    say(HIT_TEXTS[Math.floor(Math.random() * HIT_TEXTS.length)], P.x + 30, P.y - 330, '#e1302b');
    loseLens(0.35);
  }

  function loseLens(shakeDurSec) {
    lives--; sfx.hit(); shake(shakeDurSec, 18);
    burst(P.x + 40, P.y - 140, 18, ['#cfe3ee', '#ffffff', '#a9c6d6'], 380, 200);
    if (lives <= 0) {
      lives = 0; state = 'dying'; dyingT = 0; sfx.over();
      if (stopWater) { stopWater(); stopWater = null; }
      shake(DEATH_SHAKE, 30);                        // trzęsie się 3 s, potem ekran końca
      if (score > best) { best = score; newBest = true; try { localStorage.setItem('operatorCNC_rekord', best); } catch (e) { /* */ } }
    }
  }

  // ------------------------------------------------------------ rysowanie
  const easeOut = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function outlined(str, x, y, size, fill, align) {
    ctx.font = `900 ${size}px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.18; ctx.strokeStyle = '#1b1714';
    ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
  }

  function drawObstacle(o, t) {
    const bob = o.def.id === 'kret_bhp' ? Math.abs(Math.sin(t * 4 + o.bob)) * -8
      : o.def.id === 'golab_kontroler' ? Math.abs(Math.sin(t * 9 + o.bob)) * -5 : 0;
    // delikatna, pulsująca poświata - przeszkody od razu rzucają się w oczy
    const key = 'przeszkody/' + o.def.id, g = glow(key, S);
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 5 + o.bob);
    ctx.drawImage(g, o.x - GLOW_PAD, o.y + bob - GLOW_PAD, g.width / Q, g.height / Q);
    ctx.globalAlpha = 1;
    draw(key, o.x, o.y + bob, S);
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
  function medalDisc(x, y, r) {
    ctx.fillStyle = '#f2c94c'; ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.stroke();
  }
  // postać: stopy w (205,590) obrazka, flip = patrzy w lewo
  function drawFigure(key, fx, fy, flip, bob) {
    const a = IMG[key];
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
    drawFigure('postac/kierownik_dobry', x, FEET_Y, flip, bob);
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
    let x, flip = true, bob = 0;
    if (el < 1.2) { x = lerpN(W + 160, stand, el / 1.2); bob = walk; }
    else if (el < 4.2) x = stand;
    else { x = lerpN(stand, W + 200, (el - 4.2) / 0.8); flip = false; bob = walk; }
    drawFigure('postac/fotograf', x, FEET_Y, flip, bob);
  }
  // portret pokazany na chwilę na środku, potem leci na ścianę
  function drawFotoShow() {
    if (!(pauseT > 0 && pauseKind === 'foto')) return;
    const el = DUR.foto - pauseT;
    if (el < 1.9) return;
    const a = IMG['tlo/zasluzony'];
    const big = 1.45, small = PHOTO_S * 1.1;
    const k1 = Math.min(1, (el - 1.9) / 0.25), k2 = Math.max(0, Math.min(1, (el - 3.5) / 0.7));
    const e2 = easeOut(k2);
    const sc = lerpN(big * (0.6 + 0.4 * easeOut(k1)), small, e2);
    const cx = lerpN(W / 2, W * 0.62, e2), top = lerpN(H / 2 - a.h * big / 2, 40, e2);
    if (k2 < 1) {
      if (k2 === 0) { ctx.fillStyle = 'rgba(27,23,20,0.45)'; ctx.fillRect(0, 0, W, H); }
      ctx.save(); ctx.translate(cx, top); ctx.rotate(lerpN(0, -3, e2) * Math.PI / 180);
      ctx.drawImage(sprite('tlo/zasluzony', sc), -a.w * sc / 2, 0, a.w * sc, a.h * sc);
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
    // Grażyna zagląda przez okno (zza szyby)
    if (gz && gz.mode === 'okno') drawGrazynaWindow();
    for (const ph of photos) {
      const key = ph.zasl ? 'tlo/zasluzony' : 'tlo/zdjecie_ramka', a = IMG[key], k = ph.zasl ? PHOTO_S * 1.1 : PHOTO_S;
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

    // wąż wisi na ścianie - rysowany ZA maszynami (zwoje mogą chować się za obudową)
    for (const o of obstacles) if (o.def.wall) drawObstacle(o, t);

    for (const m of machines) {
      if (m.x > W + 20 || m.x + m.w < -20) continue;
      const key = 'maszyny/' + m.def.id + (m.running ? '_pracuje' : '_otwarta');
      const jig = m.running ? Math.sin(t * 70 + m.x) * 1.6 : 0;
      draw(key, m.x + jig, MACH_BASE_Y - m.h, MK);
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

    if (nightA > 0.005) {
      ctx.fillStyle = `rgba(10,14,40,${nightA})`; ctx.fillRect(0, 0, W, H);
      // plama światła z jedynej działającej lampy nad operatorem
      const gr = ctx.createRadialGradient(P.x + 80, FEET_Y - 120, 40, P.x + 80, FEET_Y - 120, 420);
      gr.addColorStop(0, `rgba(255,236,170,${nightA * 0.35})`); gr.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    for (const o of obstacles) if (!o.def.wall) drawObstacle(o, t);

    // Karczer i materac na podłodze
    for (const sp of specials) {
      if (sp.x > W + 40 || sp.x + sp.w < -40) continue;
      const y = FEET_Y + 6 - sp.h;
      if (!sp.done) {
        const g = glow(sp.key, S);
        ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 5);
        ctx.drawImage(g, sp.x - GLOW_PAD, y - GLOW_PAD, g.width / Q, g.height / Q);
        ctx.globalAlpha = 1;
      }
      draw(sp.key, sp.x, y, S);
      if (sp.kind === 'myje' && pauseT > 0 && pauseKind === 'myje') {
        // wąż od myjki do pistoletu
        const ox = sp.x + 246 * S, oy = y + 232 * S, hx = P.x + (8 - 205) * S, hy = P.y + (600 - 574) * S - 4;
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

    const sleeping = state === 'play' && pauseT > 0 && pauseKind === 'spi';
    // cień operatora
    const lift = Math.min(1, (FEET_Y - P.y) / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); if (!sleeping) ctx.ellipse(P.x + 20, FEET_Y + 4, 62 * (1 - lift * 0.5), 10 * (1 - lift * 0.5), 0, 0, Math.PI * 2); ctx.fill();

    // operator
    let key;
    if (state === 'start') key = 'postac/stoi';
    else if (state === 'dying' || state === 'over') key = 'postac/skacze';
    else if (pauseT > 0 && (pauseKind === 'foto' || pauseKind === 'medal')) key = 'postac/stoi';
    else if (pauseT > 0) key = pauseKind === 'myje' ? 'postac/myje' : pauseKind === 'spi' ? 'postac/spi'
      : (pauseKind === 'kawa' && PAUSE - pauseT > 1.05) ? 'postac/stoi' : pauseKind === 'kawa' ? 'postac/pije' : 'postac/pali';
    else if (P.air) key = 'postac/skacze';
    else key = (Math.floor(P.anim * 7) % 2) ? 'postac/biegnie2' : 'postac/biegnie';
    const blink = P.inv > 0 && pauseT <= 0 && Math.floor(P.inv * 12) % 2 === 0;
    if (!blink || state !== 'play') {
      const bobY = (!P.air && state === 'play' && pauseT <= 0) ? Math.abs(Math.sin(P.anim * 11)) * -5 : 0;
      // kierownik przechodzi ZA operatorem, żeby klepnąć go po plecach
      if (pauseT > 0 && pauseKind === 'medal') drawBossMedal(t, true);
      let ox, oy;
      if (key === 'postac/spi') { const sl = sleepPos(); ox = sl.x; oy = sl.y + Math.sin(t * 3.7) * 2; }
      else { ox = P.x - 205 * S; oy = P.y - 574 * S + bobY; }
      draw(key, ox, oy, S);
      if (hasMedal) drawMedal(MEDAL[key.slice(7)] || MEDAL.stoi, ox, oy);
      if (pauseT > 0 && pauseKind === 'medal') drawBossMedal(t, false);
      if (pauseT > 0 && pauseKind === 'foto') drawPhotographer(t);
    }

    // woda z Karczera
    ctx.fillStyle = '#bfe3f2'; ctx.strokeStyle = '#3d7fa8'; ctx.lineWidth = 2;
    for (const w of water) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }

    // dym z papierosa
    for (const s of smoke) {
      ctx.globalAlpha = 0.55 * Math.max(0, 1 - s.t / s.life);
      ctx.fillStyle = '#d9d6d0'; ctx.strokeStyle = '#8d8983'; ctx.lineWidth = 3;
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
    ctx.fillText(String(score).padStart(3, '0'), cx + 246, cy + 77);
    ctx.shadowBlur = 0;
    drawSpeaker(SPK.x, SPK.y);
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
    [['ui/kawa'], 'Od 30 maszyn: łap w skoku KAWĘ', 'każda +10% tempa, najwyżej 5 pod rząd'],
    [['ui/karczer'], 'Co 20–30 maszyn: KARCZER', 'nie skaczesz, myjesz do 3 s, potem 5 s wolniej (−15%)'],
    [['ui/materac'], 'Co 50 maszyn: NOCNA ZMIANA', '5 s drzemki = +½ soczewki (2 drzemki = cała)'],
    [['przeszkody/waz_myjacy', 'przeszkody/skrzynka'], 'Nowe przeszkody: WĄŻ i SKRZYNKI', 'przeskakuj je jak resztę'],
    [['postac/grazyna'], 'GRAŻYNA z BHP zagląda znienacka', 'przyłapie na fajce = −5 maszyn'],
    [['tlo/zasluzony'], '90 maszyn: zdjęcie ZASŁUŻONY', '140 maszyn: medal od kierownika'],
    [[], 'Muzyka: głośnik u góry albo klawisz M', ''],
  ];
  function drawTitle(t) {
    draw('tlo/ekran_tytulowy', 0, 0, 1);
    const p = 1 + Math.sin(t * 5) * 0.06;
    ctx.fillStyle = 'rgba(27,23,20,0.55)'; ctx.fillRect(0, 790, W, 110);
    outlined('KLIKNIJ TUTAJ', W / 2, 845, 64 * p, '#f2c230');
  }
  function drawStart(t) {
    panel(30, 840, 0.86);
    outlined('OPERATOR CNC', W / 2, 105, 96, '#f2c230');
    outlined('szlifierz-polerownik szkła optycznego', W / 2, 172, 32, '#ffffff');
    ctx.font = 'bold 27px Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Dotknij ekranu (albo spacja) = skok. Skacz przy otwartych maszynach, żeby je uruchomić.', W / 2, 230);
    ctx.fillText('Przeskakuj przeszkody (masz 3 soczewki). Ominięta maszyna = minus punkt.', W / 2, 268);
    outlined('CO CIĘ CZEKA NA ZMIANIE:', W / 2, 330, 36, '#4cc35a');
    INFO.forEach(([keys, title, sub], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = col ? 840 : 90, y = 392 + row * 96;
      if (keys.length === 1) icon(keys[0], x + 50, y, 84);
      else if (keys.length === 2) { icon(keys[0], x + 30, y - 6, 80); icon(keys[1], x + 74, y + 18, 50); }
      else drawSpeaker(x + 16, y - 30);
      ctx.textAlign = 'left';
      ctx.font = 'bold 28px Arial, sans-serif'; ctx.fillStyle = '#f2c230'; ctx.fillText(title, x + 115, y - (sub ? 16 : 0));
      if (sub) { ctx.font = '24px Arial, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText(sub, x + 115, y + 18); }
    });
    ctx.textAlign = 'center';
    if (Math.floor(t * 2) % 2 === 0) outlined('DOTKNIJ, ABY ZACZĄĆ ZMIANĘ', W / 2, 790, 44, '#4cc35a');
    if (best > 0) outlined('REKORD: ' + best, W / 2, 842, 30, '#ffffff');
    if (innerHeight > innerWidth) outlined('Obróć telefon poziomo', W / 2, 60, 40, '#e1302b');
  }

  function drawOver(t) {
    panel(170, 380);
    outlined('KONIEC ZMIANY!', W / 2, 260, 100, '#e1302b');
    outlined('Uruchomione maszyny: ' + score, W / 2, 360, 48, '#ffffff');
    if (newBest) {
      const pulse = 1 + Math.sin(t * 8) * 0.05;
      outlined(RECORD_TEXT, W / 2, 428, 52 * pulse, '#f2c230');
    } else outlined('Rekord: ' + best, W / 2, 425, 38, '#ffffff');
    if (overT > 0.6 && Math.floor(t * 2) % 2 === 0) outlined('DOTKNIJ, ABY WZIĄĆ NADGODZINY', W / 2, 500, 38, '#4cc35a');
  }

  let last = 0, clock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; clock += dt;
    update(dt);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1b1714'; ctx.fillRect(0, 0, cv.width, cv.height);
    const k = shakeT > 0 ? shakeAmp * (shakeT / shakeDur) : 0;
    const sx = (Math.random() - 0.5) * k, sy = (Math.random() - 0.5) * k * 0.7;
    ctx.setTransform(Q, 0, 0, Q, OX + sx * Q, OY + sy * Q);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (state === 'title') { drawTitle(clock); drawFsButton(); ctx.restore(); requestAnimationFrame(frame); return; }
    drawWorld(clock);
    drawHUD();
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
    if (state === 'play' && pauseT > 0 && pauseKind === 'spi') {
      const el = SLEEP - pauseT, a = Math.min(1, el / 0.5, pauseT / 0.4);
      ctx.globalAlpha = Math.max(0, a); outlined('NOCNA ZMIANA', W / 2, 300, 110 + Math.sin(clock * 3) * 4, '#bcd0ff'); ctx.globalAlpha = 1;
    }
    if (state === 'start') drawStart(clock);
    if (state === 'over') drawOver(clock);
    drawFsButton();
    ctx.restore();
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ sterowanie
  // ------------------------------------------------------------ tryb pełnoekranowy
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  let fsHint = 0;
  function fsRect() { return state === 'title' ? { x: 24, y: 22, w: 390, h: 60 } : { x: 346, y: 22, w: 390, h: 60 }; }
  function inFs(gx, gy) { const r = fsRect(); return gx > r.x - 8 && gx < r.x + r.w + 8 && gy > r.y - 8 && gy < r.y + r.h + 8; }
  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    try {
      if (fsEl()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (fsOk) {
        const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
        // na telefonie od razu obróć poziomo (jeśli przeglądarka pozwala)
        const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* */ } };
        if (r && r.then) r.then(lock).catch(() => { fsHint = 4; }); else lock();
      } else fsHint = 4;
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
    ctx.fillText(on ? 'WYJDŹ Z PEŁNEGO EKRANU' : 'TRYB PEŁNOEKRANOWY', r.x + 60, r.y + r.h / 2 + 1);
    ctx.restore();
    if (fsHint > 0) {
      fsHint -= 1 / 60;
      ctx.save(); ctx.globalAlpha = Math.min(1, fsHint);
      outlined('Ta przeglądarka nie pozwala na pełny ekran.', W / 2, 140, 32, '#ffffff');
      outlined('iPhone: Udostępnij → Do ekranu początkowego', W / 2, 186, 28, '#f2c230');
      ctx.restore();
    }
  }

  let fsDown = false;
  window.addEventListener('pointerup', e => {
    // pełny ekran można włączyć tylko w geście użytkownika: dotyk kończy się na pointerup
    if (fsDown && e.pointerType !== 'mouse') toggleFullscreen();
    fsDown = false;
  });
  window.addEventListener('pointerdown', e => {
    e.preventDefault();
    const dpr = cv.width / innerWidth, gx = (e.clientX * dpr - OX) / Q, gy = (e.clientY * dpr - OY) / Q;
    if (inFs(gx, gy)) { audio(); if (e.pointerType === 'mouse') toggleFullscreen(); else fsDown = true; return; }
    if (state !== 'title' && gx > SPK.x - 10 && gx < SPK.x + SPK.w + 10 && gy > SPK.y - 10 && gy < SPK.y + SPK.h + 10) { audio(); toggleMusic(); return; }
    jump();
  }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyM') { audio(); toggleMusic(); return; }
    if (e.code === 'KeyF') { toggleFullscreen(); return; }
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) jump(); }
  });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  // do testów automatycznych
  window.__gra = { get state() { return state; }, get score() { return score; }, get lives() { return lives; },
    get player() { return P; }, get obstacles() { return obstacles; }, get machines() { return machines; }, jump,
    get items() { return items; }, get started() { return started; }, set started(v) { started = v; },
    get pause() { return pauseT; }, get speed() { return speed; }, get boost() { return boost; }, get photos() { return photos; },
    get specials() { return specials; }, get pauseKind() { return pauseKind; }, get night() { return nightA; }, get passed() { return passed; }, set passed(v) { passed = v; }, get locked() { return locked(); },
    get gz() { return gz; }, get started2() { return started; }, set score(v) { score = v; }, get hasMedal() { return hasMedal; }, get halfLens() { return halfLens; }, set lives(v) { lives = v; },
    dbgPause(k) { startPause(k); }, dbgGz(forced, only) { lastGz = -99; grazynaOut(forced, only); } };

  resize();
  loadAssets().then(() => {
    reset();
    requestAnimationFrame(t => { last = t; frame(t); });
  }).catch(err => {
    ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif'; ctx.fillText(String(err), 20, 40);
  });
})();
