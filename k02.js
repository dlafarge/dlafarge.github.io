const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Réglages ---------- */

const MISSION_START = new Date('2027-01-09T00:00:00+01:00').getTime();
const MISSION_END = new Date('2027-01-10T00:00:00+01:00').getTime();
const STORAGE_KEY = 'k02-accepted';

const WISH = 'Cher Papa,\n\nen cette belle période de fêtes, nous te souhaitons beaucoup de bonheur, de repos et surt';
const BOOT = [
  ['> Interception de la carte de vœux...'],
  ['> Connexion sécurisée établie'],
  ['> Destinataire : Papa'],
  ['> Correction :'],
  ['AGENT J-M', 'loud'],
];
const TRANSMISSION = [
  'Agent J-M,',
  "Nous sommes désolés d'interrompre vos fêtes. Enfin, pas vraiment.",
  "Vos états de service sur la mission K-01 n'ont échappé à personne.",
  "L'agence a de nouveau besoin de vous.",
];
const REFUSALS = [
  'Bien essayé, Agent J-M.',
  "Insister ne changera rien.",
  "Cette tentative a été signalée à l'Agent D.",
];

/* ---------- Mémoire (peut être bloquée en navigation privée) ---------- */

function isAccepted() {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}
function rememberAccepted() {
  try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* le site marche sans */ }
}

/* ---------- Son : tout est synthétisé, rien à télécharger ---------- */

const sound = {
  ctx: null, bend: null, music: null,

  start() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!this.ctx) this.ctx = new Ctx();
    this.ctx.resume?.();
  },

  tone(freq, at, length, volume, type, output, bend) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    if (bend) bend.connect(osc.detune);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(output);
    osc.start(at);
    osc.stop(at + length);
  },

  // Refrain de « Vive le vent » en boîte à musique
  musicBox() {
    if (!this.ctx) return;
    this.stopMusic();
    const C = 1046.5, D = 1174.7, E = 1318.5, F = 1396.9, G = 1568;
    const tune = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],
      [F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,1],[G,1],[G,1],[F,1],[D,1],[C,4]];
    this.music = this.ctx.createGain();
    this.music.connect(this.ctx.destination);
    this.bend = this.ctx.createConstantSource();
    this.bend.offset.value = 0;
    this.bend.start();
    let at = this.ctx.currentTime + 0.5;
    for (const [freq, beats] of tune) {
      this.tone(freq, at, 1.2, 0.13, 'sine', this.music, this.bend);
      this.tone(freq * 3, at, 0.35, 0.025, 'sine', this.music, this.bend);
      at += beats * 0.29;
    }
  },

  derail() {
    if (!this.ctx || !this.bend) return;
    const now = this.ctx.currentTime;
    this.bend.offset.setValueAtTime(0, now);
    this.bend.offset.linearRampToValueAtTime(-2600, now + 1.7);
  },

  stopMusic() {
    this.music?.disconnect();
    this.bend?.stop();
    this.music = this.bend = null;
  },

  static(length) {
    if (!this.ctx) return;
    const { ctx } = this;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.12;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();
  },

  beep(...freqs) {
    if (!this.ctx) return;
    freqs.forEach((f, i) => this.tone(f, this.ctx.currentTime + i * 0.11, 0.16, 0.05, 'square', this.ctx.destination));
  },

  tick() {
    if (this.ctx) this.tone(1900, this.ctx.currentTime, 0.02, 0.012, 'square', this.ctx.destination);
  },
};

/* ---------- Déroulé : chaque séquence annule la précédente ---------- */

const CANCELLED = Symbol('cancelled');
let currentRun = 0;
let skipTyping = false;

function play(sequence) {
  const run = ++currentRun;
  const wait = (ms) => new Promise((resolve, reject) => {
    setTimeout(() => (run === currentRun ? resolve() : reject(CANCELLED)), ms);
  });
  sequence(wait).catch((error) => { if (error !== CANCELLED) throw error; });
}

// Le texte complet est présent dès le départ : la mise en page ne bouge pas pendant la frappe.
async function type(element, text, speed, wait, ticking) {
  const typed = document.createElement('span');
  const rest = document.createElement('span');
  rest.className = 'untyped';
  rest.textContent = text;
  element.replaceChildren(typed, rest);
  for (let i = 1; i <= text.length && !skipTyping; i++) {
    typed.textContent = text.slice(0, i);
    rest.textContent = text.slice(i);
    if (ticking && i % 2) sound.tick();
    await wait(speed);
  }
  element.textContent = text;
}

function showScene(scene) {
  const onCard = scene === 'card';
  document.body.dataset.scene = scene;
  $('card-scene').hidden = !onCard;
  $('terminal').hidden = onCard;
  document.title = onCard ? 'Joyeux Noël' : 'Mission K-02';
  document.querySelector('meta[name="theme-color"]').content = onCard ? '#7d1a20' : '#020704';
  scrollTo(0, 0);
  snow.toggle(onCard);
}

function showPanel(name) {
  for (const id of ['boot', 'transmission', 'order']) $(id).hidden = id !== name;
  showScene('terminal');
}

function showCover() {
  currentRun++;
  sound.stopMusic();
  $('card').classList.remove('open', 'hacked');
  $('card-cover').disabled = false;
  $('card-hint').hidden = false;
  $('wish').hidden = false;
  $('wish').textContent = '';
  $('final-word').hidden = true;
  $('to-order').hidden = true;
  showScene('card');
}

async function openCard(wait) {
  $('card-cover').disabled = true;
  sound.start();
  sound.musicBox();
  $('card').classList.add('open');
  skipTyping = false;
  await wait(1300);
  await type($('wish'), WISH, 55, wait);
  await wait(500);
  await hack(wait);
  await boot(wait);
  await transmit(wait);
}

async function hack(wait) {
  const glyphs = '#%&/<>01=+*?!$';
  const letters = [...WISH, ...'out'];
  sound.derail();
  for (let step = 1; step <= 16; step++) {
    if (step === 7) {
      $('card').classList.add('hacked');
      sound.static(1.1);
    }
    $('wish').textContent = letters
      .map((c) => (c.trim() && Math.random() < step / 18 ? glyphs[Math.floor(Math.random() * glyphs.length)] : c))
      .join('');
    await wait(110);
  }
  sound.stopMusic();
}

async function boot(wait) {
  $('boot').replaceChildren();
  showPanel('boot');
  await wait(800);
  for (const [text, style] of BOOT) {
    const line = document.createElement('p');
    if (style) line.className = style;
    $('boot').append(line);
    sound.beep(...(style ? [660, 880, 1320] : [880]));
    await type(line, text, 24, wait);
    await wait(style ? 1700 : 450);
  }
}

async function transmit(wait) {
  $('open-order').hidden = true;
  $('transmission-lines').replaceChildren();
  showPanel('transmission');
  skipTyping = false;
  for (const text of TRANSMISSION) {
    const line = document.createElement('p');
    $('transmission-lines').append(line);
    await type(line, text, 34, wait, true);
    if (!skipTyping) await wait(550);
  }
  $('open-order').hidden = false;
}

function showOrder() {
  currentRun++;
  sound.stopMusic();
  const accepted = isAccepted() || acceptedNow;
  $('accept').hidden = accepted;
  $('replay').hidden = !accepted;
  $('countdown').hidden = !accepted;
  $('caught').textContent = '';
  updateCountdown();
  showPanel('order');
  $('order-title').focus({ preventScroll: true });
}

async function accept(wait) {
  acceptedNow = true;
  rememberAccepted();
  sound.start();
  sound.beep(660, 880, 1100, 1320);
  $('boot').replaceChildren();
  showPanel('boot');
  for (const text of ['> Mission acceptée. Merci, Agent J-M.', '> Fin de transmission', '> Nous vous rendons votre carte de Noël.']) {
    const line = document.createElement('p');
    $('boot').append(line);
    await type(line, text, 26, wait);
    await wait(700);
  }
  await wait(600);
  showFinalWord();
}

function showFinalWord() {
  currentRun++;
  sound.start();
  sound.musicBox();
  $('card').classList.remove('hacked');
  $('card').classList.add('open');
  $('card-cover').disabled = true;
  $('card-hint').hidden = true;
  $('wish').hidden = true;
  $('final-word').hidden = false;
  $('to-order').hidden = false;
  showScene('card');
  $('card-inside').focus({ preventScroll: true });
}

/* ---------- Compte à rebours ---------- */

let acceptedNow = false;

function updateCountdown() {
  const now = Date.now();
  const reached = now >= MISSION_START;
  $('digits').hidden = reached;
  $('countdown').classList.toggle('reached', reached);
  if (reached) {
    $('countdown-label').textContent = now < MISSION_END ? "C'est aujourd'hui, Agent J-M." : 'Mission accomplie.';
    return;
  }
  const seconds = Math.floor((MISSION_START - now) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  $('d').textContent = Math.floor(seconds / 86400);
  $('h').textContent = pad(Math.floor(seconds / 3600) % 24);
  $('m').textContent = pad(Math.floor(seconds / 60) % 60);
  $('s').textContent = pad(seconds % 60);
}
setInterval(updateCountdown, 1000);

/* ---------- Neige ---------- */

const snow = {
  canvas: $('snow'), flakes: [], frame: 0,

  resize() {
    const { canvas } = this;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    this.w = canvas.clientWidth;
    this.h = canvas.clientHeight;
    canvas.width = this.w * ratio;
    canvas.height = this.h * ratio;
    canvas.getContext('2d').scale(ratio, ratio);
    this.draw(0);
  },

  draw(time) {
    const g = this.canvas.getContext('2d');
    g.clearRect(0, 0, this.w, this.h);
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (const f of this.flakes) {
      const y = (f.y + time * f.speed) % 1.04 - 0.02;
      const x = f.x * this.w + Math.sin(time / 1800 + f.phase) * 12;
      g.beginPath();
      g.arc(x, y * this.h, f.r, 0, 7);
      g.fill();
    }
  },

  toggle(on) {
    cancelAnimationFrame(this.frame);
    if (!on) return;
    this.resize();
    if (calm) return;
    const loop = (time) => { this.draw(time); this.frame = requestAnimationFrame(loop); };
    this.frame = requestAnimationFrame(loop);
  },
};
snow.flakes = Array.from({ length: 70 }, () => ({
  x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2,
  speed: 0.00003 + Math.random() * 0.00005, phase: Math.random() * 7,
}));
addEventListener('resize', () => { if (!$('card-scene').hidden) snow.resize(); });

/* ---------- Actions ---------- */

$('card-cover').addEventListener('click', () => play(openCard));
$('transmission').addEventListener('click', () => { skipTyping = true; });
$('open-order').addEventListener('click', () => { sound.beep(880, 1320); showOrder(); });
$('accept').addEventListener('click', () => { skipTyping = false; play(accept); });
$('to-word').addEventListener('click', showFinalWord);
$('to-order').addEventListener('click', showOrder);
$('restart').addEventListener('click', showCover);

let refusals = 0;
$('redacted').addEventListener('click', () => {
  sound.start();
  sound.beep(220, 160);
  $('caught').textContent = REFUSALS[Math.min(refusals++, REFUSALS.length - 1)];
});

if (isAccepted()) showOrder();
else showCover();
