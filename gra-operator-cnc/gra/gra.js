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
  const CIG_AT = 20, COFFEE_AT = 20 + 35;   // po ilu uruchomionych maszynach pojawiają się fajki / kawa
  const COFFEE_BOOST = 100, COFFEE_MAX = 3; // każda kawa: +100 do tempa (najwyżej 3 razy)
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
  ];
  const HIT_TEXTS = ['AUĆ!', 'NO ŻESZ...', 'KTO TO TU POSTAWIŁ?!', 'MOJE KOLANO!', 'ZNOWU?!'];
  const START_TEXTS = ['CHODZI!', 'JEDZIE!', 'POLERUJE!', 'JAZDA!'];
  const MISS_TEXTS = ['MASZYNA STOI!', 'PRZESTÓJ!', 'KIEROWNIK WIDZIAŁ!', 'A KTO TO WŁĄCZY?!'];
  const RECORD_TEXT = 'OPERATOR ROKU KU**A!';
  const DEATH_SHAKE = 3;        // sekundy trzęsienia po utracie ostatniej soczewki
  const rnd = (a, b) => a + Math.random() * (b - a);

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
  }
  const sfx = {
    jump: () => tone('square', 220, 520, 0.16, 0.06),
    machine: () => { tone('sawtooth', 70, 140, 0.5, 0.07); noise(0.45, 0.25, 2500); tone('sine', 880, 880, 0.12, 0.05); },
    hit: () => { noise(0.25, 0.5, 4000); tone('triangle', 1800, 300, 0.2, 0.08); },
    over: () => { tone('square', 400, 90, 0.9, 0.07); },
    miss: () => { tone('square', 200, 120, 0.25, 0.06); },
    whistle: () => {                // gwizd "fiu-fiuuu"
      tone('sine', 900, 2300, 0.2, 0.09);
      setTimeout(() => { tone('sine', 1000, 2700, 0.16, 0.09); setTimeout(() => tone('sine', 2700, 700, 0.42, 0.09), 160); }, 300);
    },
    coffee: () => { noise(0.35, 0.3, 700); tone('sine', 300, 180, 0.12, 0.08); setTimeout(() => tone('sine', 300, 160, 0.12, 0.08), 260); },
    exhale: () => noise(0.7, 0.35, 900),
    throwCup: () => tone('triangle', 500, 1400, 0.2, 0.06),
    turbo: () => { [392, 523, 784].forEach((f, i) => setTimeout(() => tone('sawtooth', f, f * 1.5, 0.14, 0.05), i * 80)); },
    record: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.16, 0.06), i * 110)); },
  };

  // ------------------------------------------------------------ stan gry
  let state = 'start';          // start | play | dying | over
  let P, machines, obstacles, particles, texts, items, photos, smoke, flying;
  let started = 0, boost = 0, coffees = 0, nextItem = 0, nextPhoto = 0, pauseT = 0, pauseKind = '', pauseFx = 0;
  let speed, time, score, lives, wallX, floorX, nextObs, best = 0, overT = 0, newBest = false, recordShown = false, startBest = 0;
  let shakeT = 0, shakeDur = 1, shakeAmp = 0, dyingT = 0, recordFlash = 0, counterFlash = 0;
  try { best = +localStorage.getItem('operatorCNC_rekord') || 0; } catch (e) { /* brak dostępu */ }

  function reset() {
    P = { x: PLAYER_X, y: FEET_Y, vy: 0, air: false, inv: 0, buf: 0, anim: 0, treat: null };
    machines = []; obstacles = []; particles = []; texts = [];
    speed = SPEED0; time = 0; score = 0; lives = LIVES; wallX = 0; floorX = 0; shakeT = 0; dyingT = 0;
    items = []; photos = [{ x: rnd(700, 1100), rot: rnd(-5, 3) }]; smoke = []; flying = [];
    started = 0; boost = 0; coffees = 0; nextItem = rnd(2, 5); nextPhoto = rnd(8, 15); pauseT = 0; pauseKind = '';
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
    const def = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)];
    const a = IMG['przeszkody/' + def.id];
    const w = a.w * S, h = a.h * S, x = W + 40;
    const hx0 = x + def.hb[0] * w, hx1 = x + def.hb[1] * w;
    const v = Math.min(SPEED_MAX + boost, speed * 1.1);
    const land = v * AIR, react = v * REACTION;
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
    if (state === 'play' && pauseT > 0) return;   // na przerwie nie skacze
    if (state === 'start') { state = 'play'; reset(); return; }
    if (state === 'dying') return;
    if (state === 'over') { if (overT > 0.6) { state = 'play'; reset(); } return; }
    if (!P.air) doJump(); else P.buf = 0.14;   // bufor: skok tuż przed lądowaniem
  }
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
    if (pauseT > 0) { updatePause(dt); return; }     // przerwa: świat stoi
    time += dt;
    speed = Math.min(SPEED_MAX + boost, SPEED0 + time * ACCEL + boost);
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
        if (P.buf > 0) doJump();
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
        m.running = true; score++; started++; sfx.machine();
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
        m.missed = true;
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
    nextObs -= dx;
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
    if (nextPhoto <= 0) { photos.push({ x: W + 40, rot: rnd(-6, 4) }); nextPhoto = rnd(10, 18); }

    // fanty do złapania: fajki po 20 maszynach, kawa po kolejnych 35
    if (started >= CIG_AT) {
      nextItem -= dt;
      if (nextItem <= 0 && !items.length && !P.treat) {
        const kawa = started >= COFFEE_AT && coffees < COFFEE_MAX && Math.random() < 0.5;
        const key = kawa ? 'ui/kawa' : 'ui/paczka_papierosow', a = IMG[key];
        items.push({ kind: kawa ? 'kawa' : 'pali', key, x: W + 60, w: a.w * ITEM_S, h: a.h * ITEM_S, ph: Math.random() * 6 });
        nextItem = rnd(6, 11);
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

  function startPause(kind) { pauseT = PAUSE; pauseKind = kind; pauseFx = 0; }

  function updatePause(dt) {
    const el = PAUSE - pauseT;                    // ile już trwa przerwa
    pauseT -= dt;
    if (pauseKind === 'pali') {
      // zaciąga się... potem wypuszcza dym z ust
      if (el >= 0.85 && pauseFx === 0) { pauseFx = 1; sfx.exhale(); }
      if (el >= 0.85 && el < PAUSE - 0.1 && Math.random() < 0.4) {
        const m = mouth('pali');
        smoke.push({ x: m.x + 6, y: m.y, vx: rnd(120, 320), vy: rnd(-130, -10), r: rnd(6, 11), t: 0, life: rnd(1.4, 2.2) });
      }
    } else {
      // pije... wyrzuca kubek za siebie
      if (el >= 1.05 && pauseFx === 0) {
        pauseFx = 1; sfx.throwCup();
        const m = mouth('pije');
        flying.push({ key: 'ui/kawa', x: m.x - 30, y: m.y - 40, vx: -380, vy: -900, rot: 0, vr: -9, t: 0 });
      }
    }
    if (pauseT <= 0) {
      pauseT = 0;
      if (pauseKind === 'kawa') {
        coffees++; boost = Math.min(COFFEE_MAX, coffees) * COFFEE_BOOST;
        sfx.turbo(); say('TURBO!', P.x + 60, P.y - 330, '#4cc35a');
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

  function drawWorld(t) {
    // ściana (wolniej - paralaksa) i podłoga
    for (let i = 0; i < 2; i++) draw('tlo/hala_sciana', Math.floor(wallX + i * W) - i * 0.5, 0, 1);
    for (let i = 0; i < 2; i++) draw('tlo/hala_podloga', Math.floor(floorX + i * W) - i * 0.5, 740, 1);
    for (const ph of photos) {
      const a = IMG['tlo/zdjecie_ramka'];
      ctx.save(); ctx.translate(ph.x + a.w * PHOTO_S / 2, 30); ctx.rotate(ph.rot * Math.PI / 180);
      ctx.drawImage(sprite('tlo/zdjecie_ramka', PHOTO_S), -a.w * PHOTO_S / 2, 0, a.w * PHOTO_S, a.h * PHOTO_S);
      ctx.restore();
    }

    // kierownik wychyla się zza prawej krawędzi ominiętej maszyny (rysowany ZA maszynami)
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

    for (const m of machines) {
      if (m.x > W + 20 || m.x + m.w < -20) continue;
      const key = 'maszyny/' + m.def.id + (m.running ? '_pracuje' : '_otwarta');
      const jig = m.running ? Math.sin(t * 70 + m.x) * 1.6 : 0;
      draw(key, m.x + jig, MACH_BASE_Y - m.h, MK);
      if (m.missed) {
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

    for (const o of obstacles) {
      const bob = o.def.id === 'kret_bhp' ? Math.abs(Math.sin(t * 4 + o.bob)) * -8
        : o.def.id === 'golab_kontroler' ? Math.abs(Math.sin(t * 9 + o.bob)) * -5 : 0;
      // delikatna, pulsująca poświata - przeszkody od razu rzucają się w oczy
      const key = 'przeszkody/' + o.def.id, g = glow(key, S);
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 5 + o.bob);
      ctx.drawImage(g, o.x - GLOW_PAD, o.y + bob - GLOW_PAD, g.width / Q, g.height / Q);
      ctx.globalAlpha = 1;
      draw(key, o.x, o.y + bob, S);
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

    // cień operatora
    const lift = Math.min(1, (FEET_Y - P.y) / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(P.x + 20, FEET_Y + 4, 62 * (1 - lift * 0.5), 10 * (1 - lift * 0.5), 0, 0, Math.PI * 2); ctx.fill();

    // operator
    let key;
    if (state === 'start') key = 'postac/stoi';
    else if (state === 'dying' || state === 'over') key = 'postac/skacze';
    else if (pauseT > 0) key = (pauseKind === 'kawa' && PAUSE - pauseT > 1.05) ? 'postac/stoi' : pauseKind === 'kawa' ? 'postac/pije' : 'postac/pali';
    else if (P.air) key = 'postac/skacze';
    else key = (Math.floor(P.anim * 7) % 2) ? 'postac/biegnie2' : 'postac/biegnie';
    const blink = P.inv > 0 && Math.floor(P.inv * 12) % 2 === 0;
    if (!blink || state !== 'play') {
      const bobY = (!P.air && state === 'play' && pauseT <= 0) ? Math.abs(Math.sin(P.anim * 11)) * -5 : 0;
      draw(key, P.x - 205 * S, P.y - 574 * S + bobY, S);
    }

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
    }
    const cx = W - 24 - 280, cy = 14;
    draw('ui/licznik_maszyn', cx, cy, 1);
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    const dc = counterFlash > 0 && Math.floor(counterFlash * 10) % 2 === 0 ? '#ff3b30' : '#3dff6a';  // miga na czerwono po karze
    ctx.fillStyle = dc; ctx.shadowColor = dc; ctx.shadowBlur = 8;
    ctx.fillText(String(score).padStart(3, '0'), cx + 246, cy + 77);
    ctx.shadowBlur = 0;
  }

  function panel(y0, h) {
    ctx.fillStyle = 'rgba(27,23,20,0.72)';
    ctx.fillRect(0, y0, W, h);
  }

  function drawStart(t) {
    panel(150, 420);
    outlined('OPERATOR CNC', W / 2, 250, 110, '#f2c230');
    outlined('szlifierz-polerownik szkła optycznego', W / 2, 340, 34, '#ffffff');
    ctx.font = 'bold 30px Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText('Dotknij ekranu (albo spacja) = skok.', W / 2, 410);
    ctx.fillText('Skacz przy maszynach z otwartymi drzwiczkami, żeby je uruchomić.', W / 2, 452);
    ctx.fillText('Przeskakuj przeszkody (masz 3 soczewki). Ominięta maszyna = minus punkt.', W / 2, 494);
    if (Math.floor(t * 2) % 2 === 0) outlined('DOTKNIJ, ABY ZACZĄĆ ZMIANĘ', W / 2, 545, 40, '#4cc35a');
    if (best > 0) outlined('REKORD: ' + best, W / 2, 610, 30, '#ffffff');
    if (innerHeight > innerWidth) outlined('Obróć telefon poziomo', W / 2, 100, 40, '#e1302b');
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
    drawWorld(clock);
    drawHUD();
    if (recordFlash > 0 && state === 'play') {
      const a = Math.min(1, recordFlash / 0.4), sc = 1 + Math.max(0, recordFlash - 1.8) * 1.5;
      ctx.globalAlpha = a; outlined(RECORD_TEXT, W / 2, 200, 76 * sc, '#f2c230'); ctx.globalAlpha = 1;
    }
    if (state === 'start') drawStart(clock);
    if (state === 'over') drawOver(clock);
    ctx.restore();
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ sterowanie
  window.addEventListener('pointerdown', e => { e.preventDefault(); jump(); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) jump(); }
  });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  // do testów automatycznych
  window.__gra = { get state() { return state; }, get score() { return score; }, get lives() { return lives; },
    get player() { return P; }, get obstacles() { return obstacles; }, get machines() { return machines; }, jump,
    get items() { return items; }, get started() { return started; }, set started(v) { started = v; },
    get pause() { return pauseT; }, get speed() { return speed; }, get boost() { return boost; }, get photos() { return photos; } };

  resize();
  loadAssets().then(() => {
    reset();
    requestAnimationFrame(t => { last = t; frame(t); });
  }).catch(err => {
    ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif'; ctx.fillText(String(err), 20, 40);
  });
})();
