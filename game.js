'use strict';
/* =========================================================
   모찌의 별빛 대모험  (Mochi's Starlight Adventure)
   러너 + 스킬 보스전 / 5개 월드 15 스테이지 + 무한 모드
   ========================================================= */
const W = 960, H = 540, GROUND = 440, PX = 180, OL = '#5a4033';
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
let dpr = 1, scale = 1, offX = 0, offY = 0;
const W3D = window.W3 || null;          // 3D 세계 (없으면 2D로 그림)
const backdrop = { wi: 0, cam: 0 };
function resize() {
  dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  scale = Math.min(innerWidth / W, innerHeight / H);
  offX = (innerWidth - W * scale) / 2; offY = (innerHeight - H * scale) / 2;
  if (W3D) W3D.resize(offX, offY, W * scale, H * scale, dpr);
}
addEventListener('resize', resize); resize();

/* ---------------- 저장 ---------------- */
const SAVE_KEY = 'mochi-adventure-save-v1';
const defUpg = () => ({ hp: 0, atk: 0, cd: 0, magnet: 0, coin: 0 });
// 업그레이드는 세계마다 따로 저장 (0~4: 세계, 5: 별빛 달리기)
const defSave = () => ({ cleared: 0, coins: 0, upgW: [0, 1, 2, 3, 4, 5].map(defUpg), level: 1, xp: 0, endlessBest: 0, seen: {}, mute: false, ending: false, iapTokens: [], lang: null });
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) {
      const d = defSave(), upgW = d.upgW.map((u, i) => Object.assign(u, (s.upgW && s.upgW[i]) || {}));
      // 예전 저장(모든 세계 공통 업그레이드) → 지금 진행 중인 세계로 옮기기
      if (s.upg && !s.upgW) Object.assign(upgW[Math.min(4, Math.floor((s.cleared || 0) / 3))], s.upg);
      delete s.upg;
      return Object.assign(d, s, { upgW, seen: Object.assign({}, s.seen || {}) });
    }
  } catch (e) {}
  return defSave();
}
let save = loadSave();
if (window.I18N) I18N.set(save.lang || I18N.guess());
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

let upgSlot = 0;                               // 지금 적용되는 업그레이드 칸 (세계 번호, 5 = 별빛 달리기)
const curUpg = () => save.upgW[upgSlot];
const upgSlotName = i => i === 5 ? '별빛 달리기' : WORLDS[i].name;
const maxHp = () => 3 + curUpg().hp;
const atkPow = () => 1 + 0.5 * curUpg().atk + 0.15 * (save.level - 1);
const cdMul = () => 1 - 0.06 * curUpg().cd;
const magnetR = () => 50 + curUpg().magnet * 45;
const coinMul = () => 1 + 0.2 * curUpg().coin;
const needXp = l => 60 + l * 40;
function addXp(x) { save.xp += x; while (save.xp >= needXp(save.level)) { save.xp -= needXp(save.level); save.level++; } }

const UPG = [
  { k: 'hp', name: '최대 하트', icon: 'heart', desc: l => `하트 ${3 + l}개`, max: 3, base: 160 },
  { k: 'atk', name: '하트 공격력', icon: 'atk', desc: l => `공격력 +${(l * 0.5).toFixed(1)}`, max: 10, base: 70 },
  { k: 'cd', name: '스킬 쿨타임', icon: 'cd', desc: l => `쿨타임 -${l * 6}%`, max: 8, base: 90 },
  { k: 'magnet', name: '별사탕 자석', icon: 'magnet', desc: l => `자석 범위 ${50 + l * 45}`, max: 5, base: 60 },
  { k: 'coin', name: '별사탕 보너스', icon: 'coin', desc: l => `획득량 +${l * 20}%`, max: 5, base: 90 },
];
const upgCost = (u, l) => Math.round(u.base * Math.pow(l + 1, 1.6));

/* ---------------- 사운드 ---------------- */
let actx = null;
function ensureAudio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (actx && actx.state === 'suspended') actx.resume();
}
function tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
  if (save.mute || !actx || !freq) return;
  const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const SFX = {
  jump: () => tone(520, 0.14, 'square', 0.05, 320),
  coin: () => { tone(988, 0.07, 'square', 0.04); setTimeout(() => tone(1319, 0.1, 'square', 0.04), 55); },
  hit: () => tone(220, 0.28, 'sawtooth', 0.08, -140),
  shot: () => tone(760, 0.08, 'triangle', 0.06, 260),
  stomp: () => tone(330, 0.12, 'square', 0.07, -160),
  boss: () => { tone(140, 0.4, 'sawtooth', 0.08, -50); setTimeout(() => tone(110, 0.5, 'sawtooth', 0.08, -40), 250); },
  clear: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.09), i * 110)),
  fail: () => [523, 440, 349, 262].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.08), i * 150)),
  skill: () => tone(440, 0.3, 'triangle', 0.08, 500),
  click: () => tone(680, 0.06, 'triangle', 0.06),
  heal: () => { tone(660, 0.1, 'sine', 0.08); setTimeout(() => tone(880, 0.15, 'sine', 0.08), 90); },
};
const MEL = [659, 784, 880, 784, 659, 523, 587, 659, 523, 587, 659, 784, 659, 587, 523, 0];
const MEL_BOSS = [330, 0, 392, 330, 0, 440, 392, 0, 330, 0, 494, 440, 392, 0, 349, 0];
const bgm = { t: 0, i: 0 };
function bgmUpdate(dt) {
  if (save.mute || !actx) return;
  bgm.t -= dt;
  if (bgm.t <= 0) {
    const boss = scene === 'play' && run && run.boss && !run.boss.dead;
    bgm.t = boss ? 0.17 : 0.24;
    const m = boss ? MEL_BOSS : MEL, f = m[bgm.i % m.length];
    if (f) tone(f, 0.2, 'triangle', 0.022);
    if (bgm.i % 4 === 0) tone((m[bgm.i % m.length] || m[0]) / 4, 0.35, 'sine', 0.035);
    bgm.i++;
  }
}

/* ---------------- 입력 ---------------- */
const keys = {}, justPressed = new Set();
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!e.repeat) justPressed.add(e.code);
  keys[e.code] = true; ensureAudio();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (scene === 'play' && run && run.failT < 0 && run.clearT < 0) paused = true; });
const pressed = c => justPressed.has(c);
const mouse = { x: -1, y: -1 };
let buttons = [], lastButtons = [], holdRelease = null;
let touchUI = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const toGame = e => ({ x: (e.clientX - offX) / scale, y: (e.clientY - offY) / scale });
cv.addEventListener('pointermove', e => { const p = toGame(e); mouse.x = p.x; mouse.y = p.y; });
cv.addEventListener('pointerdown', e => {
  ensureAudio();
  const p = toGame(e); mouse.x = p.x; mouse.y = p.y;
  if (e.pointerType === 'touch') touchUI = true;
  for (let i = lastButtons.length - 1; i >= 0; i--) {
    const b = lastButtons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.disabled) return;
      if (b.hold) { b.hold(true); holdRelease = b.hold; return; }
      if (!b.quiet) SFX.click();
      if (b.cb) b.cb();
      return;
    }
  }
  sceneClick(p);
});
addEventListener('pointerup', () => { if (holdRelease) { holdRelease(false); holdRelease = null; } });
addEventListener('pointercancel', () => { if (holdRelease) { holdRelease(false); holdRelease = null; } });

/* ---------------- 그리기 도우미 ---------------- */
const tr = s => (window.I18N ? I18N.tr(s) : s);   // 화면에 그릴 글자를 지금 언어로 바꾸기
function font(sz, w = 700) { ctx.font = `${w} ${sz}px ${window.I18N ? I18N.font() : '"Jua","Malgun Gothic","맑은 고딕","Apple SD Gothic Neo",sans-serif'}`; }
function txt(s, x, y, size, col = OL, align = 'center', stroke = null) {
  const t = tr(s);
  if (t !== s) {   // 번역한 글자가 원래(한국어)보다 길면 자리에 맞게 조금 작게
    font(size); const w0 = ctx.measureText(s).width * 1.12 + 6, w1 = ctx.measureText(t).width;
    if (w1 > w0) size = Math.max(size * 0.62, size * w0 / w1);
    s = t;
  }
  font(size); ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = Math.max(4, size / 4.5); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function rr(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
/* 입체 음영 : 왼쪽 위에서 빛이 들어오는 둥근 그라데이션 */
const _hex = {};
function hexRgb(h) {
  if (_hex[h]) return _hex[h];
  let s = h.replace('#', ''); if (s.length === 3) s = s.split('').map(c => c + c).join('');
  const n = parseInt(s, 16); return (_hex[h] = [n >> 16 & 255, n >> 8 & 255, n & 255]);
}
function mix(h, to, a) {
  const c = hexRgb(h), d = to === 'w' ? [255, 255, 255] : [62, 38, 78];
  return '#' + c.map((v, i) => Math.round(v + (d[i] - v) * a).toString(16).padStart(2, '0')).join('');
}
function shadeFill(fill, x, y, rx, ry) {
  if (typeof fill !== 'string' || fill[0] !== '#' || fill.length > 7) return fill;
  const r = Math.max(Math.abs(rx), Math.abs(ry), 1);
  const g = ctx.createRadialGradient(x - rx * 0.38, y - ry * 0.48, r * 0.05, x, y, r * 1.12);
  const c = hexRgb(fill), light = (c[0] + c[1] + c[2]) / 3 > 225;
  if (light) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, fill); g.addColorStop(1, '#e6d6ec'); }
  else { g.addColorStop(0, mix(fill, 'w', 0.6)); g.addColorStop(0.42, fill); g.addColorStop(1, mix(fill, 'd', 0.3)); }
  return g;
}
function ell(x, y, rx, ry, fill, stroke = true, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = stroke ? shadeFill(fill, x, y, rx, ry) : fill; ctx.fill(); }
  if (stroke) ctx.stroke();
}
function tri(a, b, c, d, e, f, fill, stroke = true) {
  ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) ctx.stroke();
}
function starPath(x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.5 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}
function drawStar(x, y, r, col, ol = OL, lw = 2, rot = 0) {
  ctx.save(); ctx.lineJoin = 'round'; starPath(x, y, r, rot); ctx.fillStyle = col; ctx.fill();
  if (ol) { ctx.lineWidth = lw; ctx.strokeStyle = ol; ctx.stroke(); } ctx.restore();
}
function heartPath(x, y, s) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.9, y - s * 1.1, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.3, y, x, y + s * 0.9); ctx.closePath();
}
function drawHeart(x, y, s, col, ol = OL, lw = 2.5) {
  ctx.save(); heartPath(x, y, s); ctx.fillStyle = col; ctx.fill();
  if (ol) { ctx.lineWidth = lw; ctx.strokeStyle = ol; ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x - s * 0.45, y - s * 0.35, s * 0.18, s * 0.12, -0.6, 0, 7); ctx.fill();
  ctx.restore();
}
function fluff(cx, cy, r, col, ol, lw = 3) {
  const C = [[0, 0, 1], [-0.95, 0.2, 0.68], [0.95, 0.2, 0.68], [-0.45, -0.4, 0.72], [0.48, -0.35, 0.66]];
  if (ol) { ctx.lineWidth = lw * 2; ctx.strokeStyle = ol; for (const c of C) { ctx.beginPath(); ctx.arc(cx + c[0] * r, cy + c[1] * r, c[2] * r, 0, 7); ctx.stroke(); } }
  ctx.fillStyle = shadeFill(col, cx, cy, r * 1.6, r * 1.2); for (const c of C) { ctx.beginPath(); ctx.arc(cx + c[0] * r, cy + c[1] * r, c[2] * r, 0, 7); ctx.fill(); }
}
function btn(x, y, w, h, label, cb, o = {}) {
  const hov = !o.disabled && mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  const r = o.r != null ? o.r : Math.min(18, h / 2), dy = hov ? -2 : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(90,64,51,.25)'; rr(x, y + 5, w, h, r); ctx.fill();
  ctx.fillStyle = o.disabled ? '#ddd3dc' : (o.color || '#ff9ec4'); rr(x, y + dy, w, h, r); ctx.fill();
  if (hov) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(); }
  ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(x + 8, y + dy + 5, w - 16, Math.max(4, h * 0.22), 6); ctx.fill();
  if (o.disabled) txt(label, x + w / 2, y + h / 2 + dy + 1, o.size || 22, '#9a8f99');
  else txt(label, x + w / 2, y + h / 2 + dy + 1, o.size || 22, o.text || '#fff', 'center', o.text ? null : OL);
  ctx.restore();
  buttons.push({ x, y, w, h, cb, disabled: o.disabled, hold: o.hold, quiet: o.quiet });
}
function hitArea(x, y, w, h, cb, o = {}) { buttons.push({ x, y, w, h, cb, quiet: o.quiet }); }

/* ---------------- 캐릭터 ---------------- */
// 모찌 / 블루 : 귀가 축 늘어진 하얀 강아지
const MOCHI = { eyes: 'mochi' }, BLUE = { eyes: 'dot', ear: '#b9cdf5', bow: true };
function puppyEar(x, y, rot, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.ellipse(0, 14, 12.5, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = shadeFill('#ffffff', 0, 14, 12.5, 22); ctx.fill();
  if (col) {
    const g = ctx.createLinearGradient(0, -8, 0, 36);
    g.addColorStop(0, mix(col, 'd', 0.12)); g.addColorStop(0.7, col); g.addColorStop(1, 'rgba(255,255,255,0.5)');
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.stroke(); ctx.restore();
}
function drawFace(o, eyeY = -50, eyeX = 11, mouthY = -42) {
  const blink = !o.noBlink && (performance.now() % 3200) < 110;
  ctx.save(); ctx.globalAlpha *= 0.6;
  ell(-eyeX - 6, eyeY + 7, 7, 4.5, '#ffb3c6', false); ell(eyeX + 6, eyeY + 7, 7, 4.5, '#ffb3c6', false);
  ctx.restore();
  ctx.lineWidth = 2.6; ctx.strokeStyle = OL; ctx.lineCap = 'round';
  const face = o.face || 'normal';
  if (face === 'happy' || face === 'hurt') {
    ctx.beginPath();
    ctx.moveTo(-eyeX - 4, eyeY - 4); ctx.lineTo(-eyeX + 2, eyeY); ctx.lineTo(-eyeX - 4, eyeY + 4);
    ctx.moveTo(eyeX + 4, eyeY - 4); ctx.lineTo(eyeX - 2, eyeY); ctx.lineTo(eyeX + 4, eyeY + 4); ctx.stroke();
    if (face === 'hurt') { ctx.fillStyle = '#9fd3ff'; ctx.beginPath(); ctx.ellipse(eyeX + 16, eyeY - 10, 3.5, 5, 0, 0, 7); ctx.fill(); }
  } else if (face === 'sad') {
    ctx.beginPath(); ctx.arc(-eyeX, eyeY + 2, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(eyeX, eyeY + 2, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.fillStyle = '#9fd3ff'; ctx.beginPath(); ctx.ellipse(-eyeX, eyeY + 8, 2.5, 4, 0, 0, 7); ctx.fill();
  } else if (blink) {
    ctx.beginPath(); ctx.moveTo(-eyeX - 4, eyeY); ctx.lineTo(-eyeX + 4, eyeY); ctx.moveTo(eyeX - 4, eyeY); ctx.lineTo(eyeX + 4, eyeY); ctx.stroke();
  } else if (o.eyes === 'mochi') {
    ctx.lineWidth = 1.6;
    ell(-eyeX, eyeY, 4.4, 5.8, '#9a86e0'); ell(eyeX, eyeY, 4.4, 5.8, '#6aa6ff');
    ell(-eyeX + 1.4, eyeY - 2, 1.7, 1.9, '#fff', false); ell(eyeX + 1.4, eyeY - 2, 1.7, 1.9, '#fff', false);
    ell(-eyeX - 1.3, eyeY + 2.4, 0.9, 0.9, '#fff', false); ell(eyeX - 1.3, eyeY + 2.4, 0.9, 0.9, '#fff', false);
  } else {
    ell(-eyeX, eyeY, 3.4, 4, '#3a2a22', false); ell(eyeX, eyeY, 3.4, 4, '#3a2a22', false);
    ell(-eyeX + 1, eyeY - 1.4, 1.2, 1.2, '#fff', false); ell(eyeX + 1, eyeY - 1.4, 1.2, 1.2, '#fff', false);
  }
  // 입
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-4, mouthY); ctx.quadraticCurveTo(0, mouthY + (face === 'sad' ? -3 : 7), 4, mouthY);
  if (face !== 'sad') { ctx.closePath(); ctx.fillStyle = '#e86a7a'; ctx.fill(); }
  ctx.stroke();
}
/* 직접 그린 캐릭터 그림 (2D 화면용) */
const SPR2 = {};
['mochi_excited', 'mochi_heart', 'mochi_sleep', 'mochi_peek', 'blue_front', 'blue_smile', 'blue_wow', 'blue_sleep', 'blue_peek', 'byeoli_front', 'byeoli_star', 'byeoli_angry', 'byeoli_sleep', 'byeoli_peek']
  .forEach(n => { const im = new Image(); im.onload = () => { SPR2[n] = im; }; im.src = 'art/' + n + '.png'; });
function sprite2D(n, x, y, s, o) {
  const im = SPR2[n]; if (!im) return false;
  const k = s * 0.4, w = im.width * k, h = im.height * k;
  const bob = o.running ? Math.abs(Math.sin(o.phase || 0)) * 4 * s : 0;
  ctx.save(); ctx.translate(x, y - bob); if (o.running) ctx.rotate(-0.06 + Math.sin(o.phase || 0) * 0.05); if (o.flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return true;
}
function spriteName(who, o) {
  const f = o.face || 'normal';
  const T = { mochi: ['mochi_excited', 'mochi_heart', 'mochi_peek', 'mochi_peek', 'mochi_sleep'], blue: ['blue_front', 'blue_smile', 'blue_wow', 'blue_peek', 'blue_sleep'], byeoli: ['byeoli_front', 'byeoli_star', 'byeoli_angry', 'byeoli_peek', 'byeoli_sleep'] }[who];
  return o.slide ? T[4] : f === 'happy' ? T[1] : f === 'hurt' ? T[2] : f === 'sad' ? T[3] : T[0];
}
function drawPuppy(x, y, s, o = {}) {
  const who = o.bow ? 'blue' : 'mochi';
  if (sprite2D(spriteName(who, o), x, y, s, o)) {
    if (o.flower || o.hat) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineWidth = 3; ctx.strokeStyle = OL;
      if (o.flower) { ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = k * 1.2566; ell(-34 + Math.cos(a) * 7, -70 + Math.sin(a) * 7, 6, 6, '#ff9ec4'); } ell(-34, -70, 4, 4, '#ffe066'); }
      if (o.hat) { ell(0, -84, 28, 7, '#8a6248'); ctx.fillStyle = shadeFill('#a57a5c', 0, -96, 16, 14); rr(-16, -108, 32, 24, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9ec4'; ctx.fillRect(-16, -90, 32, 5); }
      ctx.restore();
    }
    return;
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.flip) ctx.scale(-1, 1);
  if (o.slide) ctx.scale(1.25, 0.62);
  ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.lineJoin = 'round';
  const ph = o.phase || 0, run = o.running;
  ctx.translate(0, run ? -Math.abs(Math.sin(ph)) * 3 : 0);
  const f = run ? Math.sin(ph) * 6 : 0;
  ell(-11 + f, -4, 9, 6, '#fff'); ell(11 - f, -4, 9, 6, '#fff');
  ell(0, -22, 22, 19, '#fff');
  const a = run ? Math.cos(ph) * 3 : 0;
  ell(-15, -26 + a, 6, 7, '#fff'); ell(15, -26 - a, 6, 7, '#fff');
  if (o.heart) drawHeart(0, -28, 9, '#ff9bb3', OL, 2);
  if (o.bouquet) { for (let i = 0; i < 5; i++) ell(-6 + (i % 3) * 6, -36 + Math.floor(i / 3) * 6, 4, 4, '#9cc4ff', true); }
  ell(0, -52, 31, 25, '#fff');
  const flap = run ? Math.sin(ph) * 0.2 : Math.sin(performance.now() / 600) * 0.05;
  puppyEar(-26, -62, 0.38 + flap, o.ear); puppyEar(26, -62, -0.38 - flap, o.ear);
  if (o.bow) {
    ctx.lineWidth = 2;
    tri(0, -33, -10, -39, -10, -27, '#a9c8ff'); tri(0, -33, 10, -39, 10, -27, '#a9c8ff'); ell(0, -33, 3, 3, '#cfe0ff');
    ctx.lineWidth = 3;
  }
  if (o.flower) { ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = k * 1.2566; ell(-24 + Math.cos(a) * 6, -74 + Math.sin(a) * 6, 5, 5, '#ff9ec4'); } ell(-24, -74, 3.5, 3.5, '#ffe066'); ctx.lineWidth = 3; }
  if (o.hat) { ell(0, -74, 24, 6, '#8a6248'); ctx.fillStyle = shadeFill('#a57a5c', 0, -86, 14, 12); rr(-14, -96, 28, 22, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9ec4'; ctx.fillRect(-14, -80, 28, 5); }
  drawFace(o);
  ctx.restore();
}
// 별이 : 별 머리핀을 한 삼색 고양이
function drawCat(x, y, s, o = {}) {
  if (!o.sil && sprite2D(spriteName('byeoli', o), x, y, s, o)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.flip) ctx.scale(-1, 1);
  const C = o.sil ? { w: '#4a4060', p: '#4a4060', b: '#4a4060', y: '#4a4060' } : { w: '#fffaf5', p: '#ffc2cf', b: '#c9a08a', y: '#ffd66b' };
  ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const ph = o.phase || 0, run = o.running;
  ctx.translate(0, run ? -Math.abs(Math.sin(ph)) * 3 : 0);
  const tw = Math.sin(performance.now() / 300) * 4;
  ctx.beginPath(); ctx.moveTo(16, -14); ctx.quadraticCurveTo(42, -20 + tw, 34, -42);
  ctx.lineWidth = 11; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = C.w; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = OL; ell(34, -42, 5, 5, C.b);
  const f = run ? Math.sin(ph) * 6 : 0;
  ell(-10 + f, -4, 8.5, 6, C.w); ell(10 - f, -4, 8.5, 6, C.w);
  ell(0, -22, 21, 18, C.w);
  ell(-14, -26, 6, 7, C.w); ell(14, -26, 6, 7, C.w);
  if (o.star) drawStar(0, -30, 11, C.y, OL, 2);
  tri(-28, -58, -21, -88, -4, -72, C.w); tri(28, -58, 21, -88, 4, -72, C.b);
  if (!o.sil) { ctx.lineWidth = 0; tri(-23, -64, -20, -80, -11, -70, C.p, false); ctx.lineWidth = 3; }
  ell(0, -50, 30, 24, C.w);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -50, 30, 24, 0, 0, 7); ctx.clip(); ell(19, -66, 17, 13, C.b, false); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, -50, 30, 24, 0, 0, 7); ctx.stroke();
  drawStar(22, -66, 9, C.y, OL, 2, 0.2);
  if (!o.sil) drawFace(Object.assign({ eyes: 'dot' }, o), -48, 11, -40);
  else { txt('?', 0, -48, 26, '#fff'); }
  ctx.restore();
}
// 보스
const BOSS_TYPES = ['robot', 'ufo', 'octo', 'golem', 'alien'];
function angryFace(ex, ey, eyeCol = '#3a2a22') {
  ell(-ex, ey, 6, 7, eyeCol, false); ell(ex, ey, 6, 7, eyeCol, false);
  ell(-ex + 2, ey - 2, 2, 2, '#fff', false); ell(ex + 2, ey - 2, 2, 2, '#fff', false);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = OL;
  ctx.beginPath(); ctx.moveTo(-ex - 11, ey - 17); ctx.lineTo(-ex + 8, ey - 10); ctx.moveTo(ex + 11, ey - 17); ctx.lineTo(ex - 8, ey - 10); ctx.stroke();
  ctx.save(); ctx.globalAlpha *= 0.5; ell(-ex - 10, ey + 14, 9, 5, '#ff9bb3', false); ell(ex + 10, ey + 14, 9, 5, '#ff9bb3', false); ctx.restore();
}
function drawBoss(type, x, y, s, t, hurt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (hurt > 0 && Math.floor(t * 30) % 2 === 0) ctx.globalAlpha = 0.5;
  ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (type) {
    case 'robot': {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(0, -104); ctx.stroke();
      ell(0, -110, 10, 10, Math.floor(t * 4) % 2 ? '#ff6b8b' : '#ffd66b');
      ell(-86, 10 + Math.sin(t * 4) * 8, 18, 26, '#cfd8ea'); ell(86, 10 - Math.sin(t * 4) * 8, 18, 26, '#cfd8ea');
      const bg = ctx.createLinearGradient(-70, -78, 70, 80); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#dfe6f2'); bg.addColorStop(1, '#8f9ab8');
      ctx.fillStyle = bg; rr(-70, -78, 140, 140, 34); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2e3550'; rr(-52, -58, 104, 70, 20); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.shadowColor = '#7fe0ff'; ctx.shadowBlur = 14; angryFace(24, -26, '#7fe0ff'); ctx.restore();
      ctx.fillStyle = '#ff9ec4'; rr(-30, 26, 60, 18, 9); ctx.fill(); ctx.stroke();
      ell(-46, 76, 22, 14, '#8f9ab8'); ell(46, 76, 22, 14, '#8f9ab8');
      break;
    }
    case 'ufo': {
      ctx.save(); ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 6); ctx.fillStyle = '#fff6a8';
      ctx.beginPath(); ctx.moveTo(-40, 30); ctx.lineTo(40, 30); ctx.lineTo(90, 190); ctx.lineTo(-90, 190); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, -20, 52, 50, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = shadeFill('#bfefff', 0, -40, 52, 40); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, -20, 50, 48, 0, Math.PI, 0); ctx.clip();
      ell(0, -26, 26, 24, '#b8f06a'); angryFace(10, -30); ctx.restore();
      ell(0, 0, 110, 32, '#ffb3d1');
      for (let k = 0; k < 7; k++) { const a = k / 6; ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 10; ell(-84 + a * 168, 6 + Math.sin(a * Math.PI) * 10, 7, 7, (Math.floor(t * 8) + k) % 2 ? '#ffe066' : '#fff'); ctx.restore(); }
      break;
    }
    case 'alien': {
      ctx.lineWidth = 4;
      ctx.fillStyle = shadeFill('#8a56c9', 0, 40, 100, 70);
      ctx.beginPath(); ctx.moveTo(-60, -10); ctx.quadraticCurveTo(-120, 80, -90, 110); ctx.lineTo(90, 110); ctx.quadraticCurveTo(120, 80, 60, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 30, -70); ctx.quadraticCurveTo(s * 60, -120, s * 44 + Math.sin(t * 3) * 6, -140); ctx.stroke();
        ctx.save(); ctx.shadowColor = '#ff7ad1'; ctx.shadowBlur = 16; ell(s * 44 + Math.sin(t * 3) * 6, -140, 10, 10, '#ff7ad1'); ctx.restore();
      }
      ell(0, -10, 78, 72, '#b8f06a');
      ctx.beginPath(); ctx.moveTo(-40, -74); ctx.lineTo(-44, -112); ctx.lineTo(-20, -92); ctx.lineTo(0, -122); ctx.lineTo(20, -92); ctx.lineTo(44, -112); ctx.lineTo(40, -74); ctx.closePath();
      ctx.fillStyle = shadeFill('#ffd34d', 0, -96, 44, 26); ctx.fill(); ctx.stroke();
      ell(0, -92, 6, 6, '#ff6b8b');
      ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 18; angryFace(30, -14, '#ffe066'); ell(0, -38, 9, 11, '#ffe066', false); ctx.restore();
      ctx.lineWidth = 3; ctx.fillStyle = '#3a2a3a';
      ctx.beginPath(); ctx.moveTo(-24, 18); ctx.quadraticCurveTo(0, 42, 24, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      tri(-12, 19, -6, 26, 0, 20, '#fff', false); tri(4, 20, 10, 26, 14, 19, '#fff', false);
      break;
    }
    case 'bear': {
      ell(-50, -56, 21, 21, '#ffb6d5'); ell(50, -56, 21, 21, '#ffb6d5');
      ell(-50, -56, 10, 10, '#ff8fbf', false); ell(50, -56, 10, 10, '#ff8fbf', false);
      fluff(0, 0, 60, '#ffc4de', OL, 2.5);
      ctx.lineWidth = 3; ell(0, 20, 24, 16, '#fff0f6'); ell(0, 12, 7, 5, OL, false);
      angryFace(26, -12);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 34, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      break;
    }
    case 'golem': {
      ctx.lineWidth = 4;
      ctx.fillStyle = '#7d72a8'; rr(-100, -14 + Math.sin(t * 3) * 6, 32, 62, 15); ctx.fill(); ctx.stroke();
      rr(68, -14 - Math.sin(t * 3) * 6, 32, 62, 15); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shadeFill('#a59bc7', 0, 0, 90, 90); rr(-72, -78, 144, 152, 44); ctx.fill(); ctx.stroke();
      for (const c of [[-40, 30, 12], [30, 42, 9], [45, -45, 10], [-48, -40, 8], [8, -58, 7]]) ell(c[0], c[1], c[2], c[2] * 0.7, '#857aad', false);
      ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4); ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-40, 10); ctx.lineTo(-30, 50); ctx.moveTo(60, -10); ctx.lineTo(44, 20); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 14; angryFace(28, -12, '#ffe066'); ctx.restore();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-18, 18); ctx.lineTo(-9, 12); ctx.lineTo(0, 18); ctx.lineTo(9, 12); ctx.lineTo(18, 18); ctx.stroke();
      break;
    }
    case 'octo': {
      for (let i = 0; i < 6; i++) {
        const bx = -50 + i * 20;
        ctx.beginPath(); ctx.moveTo(bx, 20);
        for (let k = 1; k <= 6; k++) ctx.lineTo(bx + Math.sin(t * 4 + i + k * 0.8) * 9 + (i - 2.5) * k * 2.2, 20 + k * 13);
        ctx.lineWidth = 18; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 12; ctx.strokeStyle = '#c9b4ff'; ctx.stroke();
      }
      ctx.lineWidth = 4; ctx.strokeStyle = OL;
      ctx.beginPath(); ctx.ellipse(0, -10, 74, 64, 0, Math.PI, 0); ctx.quadraticCurveTo(70, 34, 0, 30); ctx.quadraticCurveTo(-70, 34, -74, -10); ctx.closePath();
      ctx.save(); ctx.shadowColor = '#9fe6ff'; ctx.shadowBlur = 25; ctx.fillStyle = shadeFill('#b49cff', 0, -20, 74, 60); ctx.fill(); ctx.restore(); ctx.stroke();
      ell(-30, -44, 16, 9, 'rgba(255,255,255,.6)', false, -0.5);
      angryFace(28, -10);
      ctx.lineWidth = 3; ell(0, 12, 7, 6, '#ff9bb3');
      break;
    }
    case 'thunder': {
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, 30); ctx.lineTo(18, 30); ctx.lineTo(4, 66); ctx.lineTo(22, 66); ctx.lineTo(-14, 120); ctx.lineTo(-2, 78); ctx.lineTo(-20, 78); ctx.closePath();
      ctx.fillStyle = '#ffe066'; ctx.fill(); ctx.stroke();
      fluff(0, 0, 60, '#c8c4da', OL, 2.5);
      angryFace(24, -4);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, 22); ctx.lineTo(-4, 16); ctx.lineTo(4, 22); ctx.lineTo(12, 16); ctx.stroke();
      if (Math.floor(t * 6) % 2) { drawStar(-70, -40, 8, '#ffe066'); drawStar(72, 10, 7, '#ffe066'); }
      break;
    }
    case 'king': {
      ctx.lineWidth = 4;
      fluff(0, 6, 70, '#6b5aa0', OL, 2.5);
      ctx.beginPath(); ctx.moveTo(-44, -54); ctx.lineTo(-48, -100); ctx.lineTo(-22, -76); ctx.lineTo(0, -110); ctx.lineTo(22, -76); ctx.lineTo(48, -100); ctx.lineTo(44, -54); ctx.closePath();
      ctx.fillStyle = '#ffd34d'; ctx.fill(); ctx.stroke();
      ell(0, -72, 6, 6, '#ff6b8b'); ell(-30, -66, 4, 4, '#7fd3ff'); ell(30, -66, 4, 4, '#7fd3ff');
      angryFace(28, -6, '#ffe066');
      ctx.lineWidth = 3; ctx.fillStyle = '#3a2a3a';
      ctx.beginPath(); ctx.moveTo(-22, 18); ctx.quadraticCurveTo(0, 40, 22, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      tri(-12, 19, -6, 26, 0, 20, '#fff', false); tri(4, 20, 10, 26, 14, 19, '#fff', false);
      break;
    }
  }
  ctx.restore();
}
function drawSlime(x, y, col, t, s = 1) {
  ctx.save(); ctx.translate(x, y);
  const sq = Math.sin(t * 8) * 0.08; ctx.scale(s * (1 - sq), s * (1 + sq));
  ctx.lineWidth = 3; ctx.strokeStyle = OL;
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.bezierCurveTo(-24, -30, -12, -38, 0, -38); ctx.bezierCurveTo(12, -38, 24, -30, 22, 0); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  ell(-9, -27, 5, 3, 'rgba(255,255,255,.65)', false, -0.5);
  ell(-7, -17, 2.6, 3.4, OL, false); ell(7, -17, 2.6, 3.4, OL, false);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -25); ctx.lineTo(-4, -22); ctx.moveTo(12, -25); ctx.lineTo(4, -22); ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.5; ell(-13, -10, 4, 2.5, '#ff8fab', false); ell(13, -10, 4, 2.5, '#ff8fab', false); ctx.restore();
  ctx.restore();
}

/* ---------------- 세계 ---------------- */
const WORLDS = [
  { name: '몽글몽글 마을', sky: ['#ffcfe4', '#fff6fb'], far: '#ffdcec', near: '#ffc2da', ground: '#ffd96a', top: '#fff6d0', tile: '#e8b84a', slime: '#b8f06a', spike: '#ff6f9e', deco: 'house', light: 'sun', bossName: '정찰 로봇 삐삐', bossHp: 70, shot: '#ff8fbf' },
  { name: '무지개 하늘', sky: ['#bfe3ff', '#fff4fb'], far: '#ffffff', near: '#e6f1ff', ground: '#dfe9ff', top: '#ffffff', tile: '#bccbef', slime: '#ffb3d1', spike: '#ff8fb8', deco: 'cloud', light: 'rainbow', bossName: '꼬마 UFO 뿅뿅', bossHp: 130, shot: '#ffd66b' },
  { name: '달나라', sky: ['#2e2a52', '#6b62a0'], far: '#8a83b8', near: '#b7b2d6', ground: '#d9d6ea', top: '#f4f2ff', tile: '#b3aed0', slime: '#9fe6c8', spike: '#ffd66b', deco: 'moon', light: 'earth', stars: true, bossName: '우주 해파리 몽실', bossHp: 200, shot: '#9fe6c8' },
  { name: '별사탕 은하', sky: ['#1f1b3d', '#4b3f7f'], far: '#3b3270', near: '#55489a', ground: '#7a6bbf', top: '#ffd6f0', tile: '#5f52a3', slime: '#ff9ccf', spike: '#ffe066', deco: 'planet', light: 'none', stars: true, bossName: '운석 골렘 쿵쿵', bossHp: 280, shot: '#c9b8ff' },
  { name: '쿠르릉 행성', sky: ['#2a3f5a', '#8fd3b0'], far: '#5aa88a', near: '#3f8a70', ground: '#8a6fc9', top: '#c8ffdf', tile: '#6f56ad', slime: '#b8f06a', spike: '#ff7ad1', deco: 'alien', light: 'moons', stars: true, bossName: '외계 대왕 주르', bossHp: 380, shot: '#b8f06a' },
];
function hills(col, cam, par, base, amp, freq) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 16; x += 16) {
    const wx = x + cam * par;
    ctx.lineTo(x, base - Math.abs(Math.sin(wx * freq)) * amp - Math.sin(wx * freq * 0.37) * amp * 0.4);
  }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
}
function drawDeco(wi, cam, t) {
  const par = 0.45, sp = 260, start = Math.floor(cam * par / sp) - 1;
  ctx.lineWidth = 3; ctx.strokeStyle = OL;
  for (let i = start; i < start + 6; i++) {
    const m = ((i % 7) + 7) % 7;
    const x = i * sp - cam * par + m * 11, h = (m * 13) % 40, by = GROUND + 6;
    switch (WORLDS[wi].deco) {
      case 'house': {
        const c = ['#fff4e0', '#e8f3ff', '#fff0f6'][m % 3], roof = ['#ff9ec4', '#9fc4ff', '#ffc66b'][m % 3];
        ctx.fillStyle = c; rr(x - 40, by - 80 - h * 0.5, 80, 80 + h * 0.5, 8); ctx.fill(); ctx.stroke();
        tri(x - 52, by - 78 - h * 0.5, x, by - 124 - h * 0.5, x + 52, by - 78 - h * 0.5, roof);
        ctx.fillStyle = '#fff3a8'; rr(x - 26, by - 60 - h * 0.5, 18, 18, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c99a7a'; rr(x + 6, by - 40, 20, 40, 8); ctx.fill(); ctx.stroke();
        break;
      }
      case 'moon': {
        ctx.fillStyle = '#c5c0e0'; ctx.beginPath(); ctx.ellipse(x, by - 10, 40 + h * 0.5, 12, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#a9a3cf'; ctx.beginPath(); ctx.ellipse(x, by - 8, 26 + h * 0.4, 7, 0, 0, 7); ctx.fill();
        if (m % 3 === 0) { ctx.fillStyle = '#fff'; rr(x + 40, by - 90, 4, 80, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9ec4'; tri(x + 44, by - 90, x + 78, by - 78, x + 44, by - 66, '#ff9ec4'); drawHeart(x + 56, by - 78, 5, '#fff', null); }
        break;
      }
      case 'planet': {
        const yy = by - 200 - h * 2 + Math.sin(t + i) * 8, r = 16 + m * 4, c = ['#ff9ec4', '#9fd3ff', '#ffd66b', '#b8f06a'][m % 4];
        ell(x, yy, r, r, c);
        ctx.save(); ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, yy, r * 1.7, r * 0.45, -0.3, 0, 7); ctx.stroke(); ctx.restore();
        ctx.fillStyle = '#9b8fd6'; ctx.beginPath(); ctx.ellipse(x + 60, by - 6, 30, 16, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
        break;
      }
      case 'alien': {
        ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, by); ctx.quadraticCurveTo(x - 20, by - 60, x + 6, by - 110 - h); ctx.stroke();
        ctx.strokeStyle = '#7fe0a8'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
        const glow = 0.6 + 0.4 * Math.sin(t * 3 + i);
        ctx.save(); ctx.globalAlpha = glow; ell(x + 6, by - 118 - h, 16, 16, ['#ff7ad1', '#ffe066', '#9fd3ff'][m % 3]); ctx.restore();
        ctx.fillStyle = '#c8a4ff'; ctx.beginPath(); ctx.ellipse(x + 70, by - 34, 30, 18, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; rr(x + 62, by - 34, 16, 34, 6); ctx.fill(); ctx.stroke();
        break;
      }
      case 'lolli': {
        ctx.fillStyle = '#fff'; rr(x - 4, by - 120 - h, 8, 120 + h, 4); ctx.fill(); ctx.stroke();
        const c = ['#ff9ec4', '#ffd66b', '#a9e5ff'][m % 3];
        ell(x, by - 132 - h, 28, 28, c);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath();
        for (let a = 0; a < 12; a += 0.3) ctx.lineTo(x + Math.cos(a) * a * 2, by - 132 - h + Math.sin(a) * a * 2);
        ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 3;
        break;
      }
      case 'cookieTree': {
        ctx.fillStyle = '#a8703f'; rr(x - 9, by - 110 - h, 18, 110 + h, 6); ctx.fill(); ctx.stroke();
        fluff(x, by - 130 - h, 42, '#e8b97a', OL, 1.5);
        for (let k = 0; k < 4; k++) ell(x - 22 + k * 15, by - 136 - h + (k % 2) * 14, 4, 3, '#6b3f24', false);
        break;
      }
      case 'bubble': {
        for (let k = 0; k < 3; k++) {
          const yy = by - 40 - ((t * 40 + k * 110 + m * 60) % 340), xx = x + Math.sin(t * 2 + k) * 10 + k * 30;
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(xx, yy, 8 + k * 4, 0, 7); ctx.stroke();
          ell(xx - 3, yy - 3, 2, 2, 'rgba(255,255,255,.9)', false);
        }
        ctx.fillStyle = '#ff9ec4'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
        if (m % 2) { ctx.beginPath(); ctx.moveTo(x, by); ctx.quadraticCurveTo(x - 10, by - 40, x + 4, by - 70 - h); ctx.lineWidth = 6; ctx.strokeStyle = '#7fcf9a'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = OL; }
        break;
      }
      case 'cloud': {
        ctx.fillStyle = '#fff'; rr(x - 22, by - 100 - h, 44, 100 + h, 14); ctx.fill(); ctx.stroke();
        fluff(x, by - 110 - h, 40, '#fff', OL, 1.5);
        break;
      }
      case 'castle': {
        ctx.fillStyle = '#3d3563'; rr(x - 28, by - 170 - h, 56, 170 + h, 6); ctx.fill();
        tri(x - 36, by - 168 - h, x, by - 220 - h, x + 36, by - 168 - h, '#2e2850', false);
        ctx.fillStyle = (Math.floor(t * 2 + m) % 3) ? '#ffe9a0' : '#ffd34d'; rr(x - 8, by - 140 - h, 16, 22, 8); ctx.fill();
        break;
      }
    }
  }
}
function drawBG(wi, cam, t) {
  if (W3D) { backdrop.wi = wi; backdrop.cam = cam; return; }
  const Wd = WORLDS[wi];
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, Wd.sky[0]); g.addColorStop(1, Wd.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (Wd.stars) {
    for (let i = 0; i < 50; i++) {
      const sx = (i * 137 - cam * 0.03) % W, sy = (i * 71) % 300;
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i));
      drawStar((sx + W) % W, sy + 10, 1.5 + (i % 3), '#fff6c2', null);
    }
    ctx.globalAlpha = 1;
    // 성운
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18;
    const ng = ctx.createRadialGradient(300, 120, 10, 300, 120, 260); ng.addColorStop(0, '#ff7ad1'); ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // 광원 (빛 번짐)
  const lx = 800, ly = 95;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const lg = ctx.createRadialGradient(lx, ly, 10, lx, ly, 380);
  lg.addColorStop(0, Wd.stars ? 'rgba(160,200,255,.35)' : 'rgba(255,245,200,.55)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (Wd.light === 'sun') ell(lx, ly, 44, 44, '#fff3b0', false);
  if (Wd.light === 'rainbow') {
    ctx.save(); ctx.globalAlpha = 0.55; ctx.lineWidth = 14;
    ['#ff9ec4', '#ffd66b', '#b8f0a0', '#9fd3ff', '#c9b8ff'].forEach((c, k) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(640, 420, 300 - k * 14, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); });
    ctx.restore(); ell(lx, ly, 40, 40, '#fff6c8', false);
  }
  if (Wd.light === 'earth') { ell(lx, ly, 46, 46, '#6fb6ff'); ctx.save(); ctx.globalAlpha = 0.9; ell(lx - 14, ly - 8, 16, 11, '#8fe0a0', false); ell(lx + 16, ly + 14, 12, 8, '#8fe0a0', false); ctx.restore(); }
  if (Wd.light === 'moons') { ell(lx, ly, 40, 40, '#e8d6ff'); ell(lx - 110, ly + 40, 20, 20, '#ffb3e0'); }
  // 아주 먼 산 (대기 원근)
  ctx.save(); ctx.globalAlpha = 0.45; hills(mix(Wd.far, 'w', 0.35), cam, 0.08, 300, 110, 0.003); ctx.restore();
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 - cam * 0.1) % (W + 320) + W + 320) % (W + 320) - 160;
    ctx.globalAlpha = Wd.stars ? 0.3 : 0.95;
    fluff(cx, 60 + (i * 37) % 90, 22 + (i % 3) * 6, '#ffffff', null);
    ctx.globalAlpha = 1;
  }
  hills(Wd.far, cam, 0.2, 330, 70, 0.005);
  // 안개층
  const fg = ctx.createLinearGradient(0, 250, 0, 400); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, Wd.stars ? 'rgba(180,160,255,.28)' : 'rgba(255,255,255,.45)');
  ctx.fillStyle = fg; ctx.fillRect(0, 250, W, 150);
  drawDeco(wi, cam, t);
  hills(Wd.near, cam, 0.5, 395, 40, 0.009);
  // 떠다니는 빛가루
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const px = ((i * 173 - cam * (0.3 + (i % 3) * 0.2) + Math.sin(t + i) * 20) % W + W) % W, py = 60 + (i * 97 + t * 12 * (1 + i % 2)) % 340;
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 2 + i);
    ctx.fillStyle = Wd.stars ? '#c9b8ff' : '#fff6d0'; ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.restore();
}
// 전경(카메라 앞) 흐릿한 실루엣 – 깊이감
function drawForeground(wi, cam) {
  if (W3D) return;
  const Wd = WORLDS[wi], sp = 820, par = 1.45, start = Math.floor(cam * par / sp) - 1;
  ctx.save(); ctx.filter = 'blur(5px)'; ctx.globalAlpha = 0.9;
  ctx.fillStyle = mix(Wd.near, 'd', 0.55);
  for (let i = start; i < start + 3; i++) {
    const x = i * sp - cam * par + ((i * 131) % 200), m = ((i % 4) + 4) % 4;
    if (m === 3) continue;
    ctx.beginPath(); ctx.ellipse(x, H + 10, 90 + m * 30, 60 + m * 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 70, H + 20, 60, 50, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function vignette(a = 0.38) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(30,15,45,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function groundShadow(x, feetY, w, baseY = GROUND) {
  const hgt = Math.max(0, baseY - feetY), k = Math.max(0.25, 1 - hgt / 260);
  ctx.save(); ctx.globalAlpha = 0.28 * k; ctx.fillStyle = '#2a1830';
  ctx.beginPath(); ctx.ellipse(x, baseY + 2, w * k, w * 0.22 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function drawGroundSeg(sx, w, Wd) {
  ctx.save();
  const gg = ctx.createLinearGradient(0, GROUND, 0, H);
  gg.addColorStop(0, Wd.ground); gg.addColorStop(1, mix(Wd.ground, 'd', 0.55));
  ctx.fillStyle = gg; rr(sx, GROUND, w, H - GROUND + 30, 12); ctx.fill();
  ctx.save(); ctx.clip();
  // 구멍 쪽 옆면 그림자
  const sg = ctx.createLinearGradient(sx, 0, sx + 26, 0); sg.addColorStop(0, 'rgba(40,20,50,.35)'); sg.addColorStop(1, 'rgba(40,20,50,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx, GROUND, 26, H);
  const sg2 = ctx.createLinearGradient(sx + w, 0, sx + w - 26, 0); sg2.addColorStop(0, 'rgba(40,20,50,.35)'); sg2.addColorStop(1, 'rgba(40,20,50,0)');
  ctx.fillStyle = sg2; ctx.fillRect(sx + w - 26, GROUND, 26, H);
  ctx.fillStyle = 'rgba(40,20,50,.18)'; ctx.fillRect(sx, GROUND + 22, w, 6);
  ctx.strokeStyle = Wd.tile; ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    const y = GROUND + 18 + row * 36;
    ctx.beginPath(); ctx.moveTo(sx, y + 18); ctx.lineTo(sx + w, y + 18); ctx.stroke();
    const off = row % 2 ? 24 : 0;
    for (let tx = sx - ((sx % 48) + 48) % 48 + off; tx < sx + w; tx += 48) { ctx.beginPath(); ctx.moveTo(tx, y - 18); ctx.lineTo(tx, y + 18); ctx.stroke(); }
  }
  ctx.fillStyle = Wd.top; ctx.fillRect(sx, GROUND - 2, w, 12);
  ctx.beginPath();
  for (let tx = sx; tx < sx + w; tx += 24) { ctx.moveTo(tx, GROUND + 10); ctx.arc(tx + 12, GROUND + 10, 12, 0, Math.PI); }
  ctx.fill();
  ctx.restore();
  rr(sx, GROUND, w, H - GROUND + 30, 12); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
  ctx.restore();
}
function drawGround(cam, gaps, wi) {
  if (W3D) return;
  const Wd = WORLDS[wi], a0 = cam - 60, end = cam + W + 60;
  let cur = a0;
  for (const g of gaps) {
    if (g.x1 < a0 || g.x0 > end) continue;
    if (g.x0 > cur) drawGroundSeg(cur - cam, g.x0 - cur, Wd);
    cur = Math.max(cur, g.x1);
  }
  if (cur < end) drawGroundSeg(cur - cam, end - cur, Wd);
}

/* ---------------- 스토리 ---------------- */
const STAGE_LINES = [
  ['모찌', '엄마 아빠를 태운 행성이 저쪽으로 날아갔어! 달리자!'],
  ['블루', '마을 로봇들이 이상해졌어. 모찌, 조심해!'],
  ['별이', '마을 끝에 커다란 정찰 로봇이 있어!'],
  ['블루', '구름 위라니… 모찌, 발밑 꼭 봐!'],
  ['별이', 'UFO들이 무지개를 타고 몰려와!'],
  ['모찌', '저 UFO가 길을 막고 있어. 비켜!'],
  ['별이', '달에서는 구멍이 더 깊어. 떨어지면 큰일 나!'],
  ['블루', '모찌, 지친 거 아니지? 조금만 더 힘내!'],
  ['모찌', '달 뒤편에서 반짝이는 무언가가…!'],
  ['별이', '별사탕 운석이 쏟아진다! 피해!'],
  ['블루', '저 멀리 보랏빛 행성이 보여!'],
  ['모찌', '거대한 운석이… 움직인다?!'],
  ['모찌', '쿠르릉 행성 도착! 엄마, 아빠!'],
  ['블루', '행성 경비대가 엄청 많아… 셋이서 돌파하자!'],
  ['모찌', '외계 대왕 주르! 우리 가족을 돌려줘!'],
];
const STORY = {
  prologue: [
    ['', '평화로운 몽글몽글 마을에 사는 하얀 강아지 모찌.'],
    ['', '모찌는 다정한 엄마, 아빠와 함께 살고 있어요.'],
    ['엄마', '모찌야~ 오늘 저녁은 네가 좋아하는 딸기 찹쌀떡이란다.'],
    ['모찌', '와아! 엄마 최고! ♡'],
    ['', '그날 밤, 하늘에 커다란 보랏빛 행성이 나타났어요.'],
    ['외계 대왕 주르', '쿠르릉~ 지구에서 가장 몽글몽글하고 따뜻한 생명체를 찾았다!'],
    ['아빠', '모찌야, 숨어…!'],
    ['', '눈부신 빛과 함께, 엄마와 아빠가 외계행성으로 빨려 올라갔어요.'],
    ['모찌', '엄마! 아빠!!'],
    ['블루', '모찌야! 괜찮아?! 방금 그 빛 봤어!'],
    ['별이', '저 행성, 하늘 너머로 도망가고 있어! 지금 쫓아가면 따라잡을 수 있어!'],
    ['모찌', '…응. 블루, 별이. 같이 가 줄래?'],
    ['블루', '당연하지! 난 언제나 네 편이야 ♡'],
    ['별이', '셋이 함께라면 우주 끝까지라도!'],
    ['', '[조작] 스페이스·↑ 점프(2단)  ↓ 슬라이드  Q 하트  W 블루의 리본 보호막  E 무지개 대시'],
    ['', '이번 모험은 쉽지 않아요. 패턴을 익히고, 강화하고, 다시 도전하세요!'],
  ],
  clear0: [
    ['정찰 로봇 삐삐', '삐빅… 오류… 지구 생명체… 너무… 강함…'],
    ['별이', '로봇 몸에 지도가 있어! 외계행성은 무지개 하늘 쪽으로 갔대!'],
    ['블루', '모찌야, 이거 봐. 어머님 목도리 실이야. 이 길이 맞아!'],
    ['모찌', '엄마… 조금만 기다려요. 꼭 갈게요.'],
    ['', '별이의 별빛 힘이 깨어났어요!  [R] 별똥별 스킬을 쓸 수 있어요.'],
    ['', '무한 모드 「우주 달리기」가 열렸어요! 랭크에 도전해 보세요.'],
  ],
  intro1: [
    ['', '무지개 하늘. 구름 사이로 작은 UFO들이 윙윙 날아다녀요.'],
    ['블루', '구름이 폭신폭신해… 그래도 발밑 조심해, 모찌!'],
  ],
  clear1: [
    ['꼬마 UFO 뿅뿅', '뿅… 대왕님한테 혼나겠다…'],
    ['모찌', '우리 엄마 아빠 어디 있어?!'],
    ['꼬마 UFO 뿅뿅', '달나라를 지나 은하 너머, 쿠르릉 행성이야… 거긴 아주 춥고 깜깜해…'],
    ['별이', '춥고 깜깜하다고…? 서두르자!'],
  ],
  intro2: [
    ['', '달나라. 발을 디딜 때마다 몸이 붕 떠오르는 것 같아요.'],
    ['별이', '저기 봐, 지구가 저렇게 작아!'],
    ['모찌', '…반드시 엄마 아빠랑 같이 돌아갈 거야.'],
  ],
  clear2: [
    ['우주 해파리 몽실', '몽실… 대왕님은 나쁜 분이 아니야… 그냥 외로우실 뿐이야…'],
    ['블루', '외롭다고 남의 가족을 데려가면 안 돼.'],
    ['우주 해파리 몽실', '맞아… 이 별빛 지도를 가져가. 은하 지름길이야.'],
  ],
  intro3: [
    ['', '별사탕 은하. 반짝이는 운석들이 쏟아져 내려요.'],
    ['별이', '여긴 내 고향 같은 곳이야! 별빛이 힘을 줘!'],
  ],
  clear3: [
    ['운석 골렘 쿵쿵', '쿵… 쿵… 너희… 진짜… 끈질기다…'],
    ['아빠', '(멀리서) 모찌야…! 거기 모찌니?!'],
    ['모찌', '아빠!!! 아빠 목소리야!'],
    ['블루', '이제 정말 코앞이야. 끝까지 같이 가자!'],
  ],
  intro4: [
    ['', '쿠르릉 행성. 차갑고 깜깜한 바람이 불어와요.'],
    ['외계 대왕 주르', '여기까지 오다니! 하지만 이 몽글몽글한 가족은 돌려줄 수 없다!'],
    ['모찌', '우리 엄마 아빠야! 돌려줘!'],
  ],
  clear4: [
    ['외계 대왕 주르', '으윽… 어째서 그렇게까지…'],
    ['모찌', '가족이니까! 엄마 아빠가 없으면 나는…'],
    ['외계 대왕 주르', '…우리 행성은 늘 춥고 깜깜해. 서로 안아 주는 법도 몰라.'],
    ['외계 대왕 주르', '망원경으로 너희 가족이 꼭 안고 있는 걸 봤어. 그 따뜻함이 갖고 싶었어…'],
    ['엄마', '그럼 데려가지 말고, 놀러 오면 되지 않니?'],
    ['아빠', '따뜻함은 빼앗는 게 아니라 나누는 거란다.'],
    ['블루', '우리가 안아 줄게! 자, 이렇게!'],
    ['', '모두가 주르를 꼬옥 안아 주자, 쿠르릉 행성에 처음으로 따뜻한 빛이 퍼졌어요.'],
    ['엄마', '모찌야, 친구들이랑 여기까지 와 줘서 고마워. 정말 자랑스럽구나.'],
    ['모찌', '엄마! 아빠! 보고 싶었어요!!'],
    ['별이', '이제 지구로 돌아가자! 다 같이!'],
    ['', '- THE END -  그 뒤로 쿠르릉 행성은 지구의 제일 친한 이웃이 되었답니다.'],
    ['', '무한 모드에서 챌린저 랭크에 도전해 보세요!'],
  ],
};
const STORY_BG = { prologue: 0, clear0: 0, intro1: 1, clear1: 1, intro2: 2, clear2: 2, intro3: 3, clear3: 3, intro4: 4, clear4: 4 };
const VILLAINS = { '정찰 로봇 삐삐': 'robot', '꼬마 UFO 뿅뿅': 'ufo', '우주 해파리 몽실': 'octo', '운석 골렘 쿵쿵': 'golem', '외계 대왕 주르': 'alien' };
const MOM = { eyes: 'dot', ear: '#ffd9e6', flower: true }, DAD = { eyes: 'dot', ear: '#e6d6c3', hat: true };
function drawSpeaker(name, x, y, s, face) {
  if (name === '모찌') drawPuppy(x, y, s, Object.assign({ face }, MOCHI));
  else if (name === '블루') drawPuppy(x, y, s, Object.assign({ face }, BLUE));
  else if (name === '별이') drawCat(x, y, s, { face });
  else if (name === '엄마') drawPuppy(x, y, s * 1.1, Object.assign({ face }, MOM));
  else if (name === '아빠') drawPuppy(x, y, s * 1.15, Object.assign({ face }, DAD));
  else if (name === '???') drawCat(x, y, s, { sil: true });
}
// 무한 모드 랭크
const RANKS = [[0, '아이언', '#8a7f86'], [800, '브론즈', '#c98a5a'], [1600, '실버', '#a9b4c6'], [2600, '골드', '#e6b84a'], [3800, '플래티넘', '#5fc4b8'],
  [5200, '에메랄드', '#3fbf7f'], [7000, '다이아몬드', '#6fa8ff'], [9000, '마스터', '#c06fe0'], [11500, '그랜드마스터', '#e0506f'], [15000, '챌린저', '#ffd34d']];
function rankOf(m) { let r = RANKS[0]; for (const k of RANKS) if (m >= k[0]) r = k; return r; }

/* ---------------- 장면 상태 ---------------- */
let scene = 'title', sceneT = 0, paused = false, run = null, story = null, result = null;
let mapWorld = 0, mapSel = 0, resetArm = 0;

function startGame() {
  ensureAudio();
  if (!save.seen.prologue) playStory('prologue', () => goMap(0)); else goMap();
}
function playStory(id, after) { scene = 'story'; sceneT = 0; story = { id, lines: STORY[id], i: 0, typed: 0, after }; }
function storyAdvance() {
  const L = story.lines[story.i];
  if (story.typed < tr(L[1]).length) { story.typed = tr(L[1]).length; return; }
  story.i++; story.typed = 0;
  if (story.i >= story.lines.length) storyEnd();
}
function storyEnd() {
  save.seen[story.id] = true;
  if (story.id === 'clear4') save.ending = true;
  persist();
  const a = story.after; story = null; if (a) a(); else goMap();
}
function goMap(sel) {
  scene = 'map'; sceneT = 0; paused = false;
  mapSel = sel != null ? sel : Math.min(save.cleared, 14);
  mapWorld = Math.floor(mapSel / 3);
}
function goStage(i) {
  const w = Math.floor(i / 3);
  if (i === 0 && !save.seen.prologue) return playStory('prologue', () => startStage(0));
  if (i % 3 === 0 && w > 0 && !save.seen['intro' + w]) return playStory('intro' + w, () => startStage(i));
  startStage(i);
}

/* ---------------- 게임플레이 ---------------- */
const SKILLS = {
  q: { name: '하트', cd: 0.42, unlock: () => true, col: '#ff9ec4' },
  w: { name: '보호막', cd: 14, unlock: () => true, col: '#a9c8ff' },
  e: { name: '대시', cd: 10, unlock: () => true, col: '#b8f0c8' },
  r: { name: '별똥별', cd: 22, unlock: () => save.cleared >= 3, col: '#ffe066' },
};
const TIPS = {
  spike: '가시 사탕은 점프로 피해요! (스페이스 / ↑)',
  gapm: '구멍이다! 공중에서 한 번 더 누르면 2단 점프!',
  slime: '슬라임은 머리를 밟거나 Q 하트로 물리쳐요!',
  bar: '막대 사탕은 ↓ 슬라이드로 빠져나가요!',
  plat: '발판 위 별사탕을 노려 봐요!',
  popper: '땅이 들썩들썩! 밑에서 적이 튀어나와요!',
  flyer: '박쥐별이 날아와요! 낮게 오면 슬라이드, 높게 오면 점프 금지!',
  hopper: '통통 슬라임! 뛰어오를 때 밑으로 지나가거나 밟아요!',
  gate: '레이저 문! 파란 줄 높이가 바뀌어요. 보고 점프·슬라이드!',
  turret: '포탑이 총알을 쏴요! 밟거나 Q로 부숴요!',
  roller: '굴러오는 바위! 점프로 넘어요!',
};
const MODS = { wind: '돌풍', meteor: '운석우', pots: '화분 낙하', thunder: '번개', fast: '쾌속', swarm: '적 대행진', lowg: '저중력' };
// 스테이지마다 다른 개성 (패턴 가중치 + 고정 이벤트)
const STAGE_THEME = [
  { tag: '골목 질주 · 땅속 기습', pats: { popper: 2.6, enemy: 1.2 }, mods: [] },
  { tag: '지붕 위 추격', pats: { plat: 2, mplat: 1.6, gap: 1.2, stairs: 1 }, mods: ['pots'] },
  { tag: '보스전', pats: { popper: 1 }, mods: [] },
  { tag: '구름 징검다리', pats: { mplat: 3, plat: 1.5, doublegap: 2, gap: 1.2 }, mods: ['wind'] },
  { tag: '번개 구름', pats: { flyer: 3, bar: 1.2, spikebar: 1.2 }, mods: ['thunder'] },
  { tag: '보스전', pats: { flyer: 1.5, mplat: 1 }, mods: [] },
  { tag: '저중력 달 표면', pats: { hopper: 3, doublegap: 1.8, stairs: 1.5, gap: 1.2 }, mods: ['lowg'] },
  { tag: '운석 폭풍', pats: { roller: 2.6, popper: 1.5, gap: 1 }, mods: ['meteor'] },
  { tag: '보스전', pats: { hopper: 1.5 }, mods: [] },
  { tag: '레이저 성운', pats: { gate: 3, flyer: 2, spikebar: 1.4 }, mods: [] },
  { tag: '소행성대', pats: { roller: 2, stairs: 2, mplat: 2, doublegap: 1.5 }, mods: ['meteor', 'fast'] },
  { tag: '보스전', pats: { gate: 1.5, roller: 1 }, mods: [] },
  { tag: '외계 정글', pats: { popper: 3, hopper: 2, bar: 1.4, flyer: 1.4 }, mods: ['wind'] },
  { tag: '모선 침투', pats: { turret: 3, gate: 2.4, gauntlet: 2 }, mods: ['thunder'] },
  { tag: '보스전', pats: { turret: 1.5, popper: 1.5 }, mods: [] },
];
function worldPats(w) {
  const a = STAGE_THEME[w * 3].pats, b = STAGE_THEME[w * 3 + 1].pats, o = {};
  for (const k in a) o[k] = a[k] * 0.7; for (const k in b) o[k] = (o[k] || 0) + b[k] * 0.7; return o;
}
const ENEMY = new Set(['slime', 'popper', 'hopper', 'flyer', 'turret', 'roller']);
const ENEMY_PATS = new Set(['enemy', 'popper', 'hopper', 'flyer', 'turret', 'combo']);
function rng32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function newRun(mode, idx = 0) {
  const w = Math.floor(idx / 3), s = idx % 3;
  upgSlot = mode === 'endless' ? 5 : w;
  return {
    mode, idx, world: mode === 'stage' ? w : 0, isBoss: mode === 'stage' && s === 2,
    cam: 0, speed: mode === 'stage' ? 400 + w * 35 + s * 15 : 380, length: 5200 + w * 700 + s * 500,
    ents: [], gaps: [], shots: [], bshots: [], parts: [], boss: null, coins: 0, t: 0,
    cd: { q: 0, w: 0, e: 0, r: 0 },
    player: { y: GROUND, vy: 0, onGround: true, jumps: 0, slide: false, inv: 0, shield: 0, dash: 0, hp: maxHp(), hurtT: 0, plat: null },
    banner: null, banner2: null, shake: 0, clearT: -1, failT: -1, touchJump: false, touchSlide: false, coinSfx: 0, bossCoinT: 2, bossCount: 0, hist: [],
    mods: [], spMul: 1, lowg: false, modT: 3, lastPat: '', themePats: {}, modText: '', lastW: -1,
  };
}
function genChunk(R, x, diff, rng) {
  const E = R.ents, G = R.gaps, TP = R.themePats || {}, swarm = R.mods.includes('swarm');
  const base = [['coins', 1.0], ['spike', 1.6], ['gap', 1.4 + diff * 0.08], ['enemy', 1.6], ['bar', diff >= 2 ? 1.3 : 0],
    ['plat', diff >= 3 ? 1 : 0], ['combo', diff >= 4 ? 1 + diff * 0.08 : 0], ['gauntlet', diff >= 9 ? 0.5 + diff * 0.05 : 0], ['heal', diff < 10 ? 0.16 : 0.08],
    ['popper', diff >= 4 ? 0.6 : 0], ['flyer', diff >= 6 ? 0.6 : 0], ['hopper', diff >= 6 ? 0.5 : 0], ['mplat', diff >= 5 ? 0.5 : 0],
    ['doublegap', diff >= 7 ? 0.6 : 0], ['stairs', diff >= 7 ? 0.4 : 0], ['spikebar', diff >= 6 ? 0.6 : 0], ['roller', diff >= 8 ? 0.5 : 0],
    ['gate', diff >= 10 ? 0.5 : 0], ['turret', diff >= 12 ? 0.5 : 0]];
  const pats = base.map(([k, w]) => [k, (w + (TP[k] || 0)) * (swarm && ENEMY_PATS.has(k) ? 2 : 1)]);
  let tot = 0; for (const p of pats) tot += p[1];
  let pick = 'coins';
  for (let tries = 0; tries < 3; tries++) {
    let r = rng() * tot;
    for (const p of pats) { r -= p[1]; if (r <= 0) { pick = p[0]; break; } }
    if (pick !== R.lastPat) break;
  }
  R.lastPat = pick;
  const coinLine = (x0, y, n, dx = 42) => { for (let i = 0; i < n; i++) E.push({ type: 'coin', x: x0 + i * dx, y }); };
  const coinArc = (x0, w, h, n) => { for (let i = 0; i < n; i++) { const f = i / (n - 1); E.push({ type: 'coin', x: x0 + f * w, y: GROUND - 40 - Math.sin(f * Math.PI) * h }); } };
  const sp = () => 30 + diff * 5 + rng() * 30;
  const gapW = (mx = 265) => Math.min(mx, 110 + diff * 8 + rng() * 60);
  const popper = (px) => E.push({ type: 'popper', x: px, jy: 0, vy: 0, st: 0, trig: 140 + rng() * 230, cd: 0, t: rng() * 6 });
  switch (pick) {
    case 'coins': coinLine(x, GROUND - 40 - (rng() < 0.5 ? 0 : 70), 6); if (diff >= 6 && rng() < 0.5) E.push({ type: 'spike', x: x + 300 }); return x + 360;
    case 'spike': {
      const n = diff > 5 && rng() < 0.45 ? 2 : 1;
      for (let i = 0; i < n; i++) E.push({ type: 'spike', x: x + 60 + i * 40 });
      coinArc(x + 20, 80 + n * 40, 120, 5); return x + 180 + n * 40;
    }
    case 'gap': {
      const gw = gapW();
      G.push({ x0: x + 60, x1: x + 60 + gw }); E.push({ type: 'gapm', x: x + 60 });
      coinArc(x + 30, gw + 60, 130, 6); return x + 60 + gw + 80;
    }
    case 'doublegap': {
      const g1 = gapW(190), g2 = gapW(190), land = 90 + rng() * 40;
      G.push({ x0: x + 60, x1: x + 60 + g1 }); E.push({ type: 'gapm', x: x + 60 });
      const x2 = x + 60 + g1 + land; G.push({ x0: x2, x1: x2 + g2 });
      coinArc(x + 30, g1 + 60, 120, 4); coinArc(x2 - 30, g2 + 60, 120, 4); return x2 + g2 + 90;
    }
    case 'enemy': {
      const n = diff >= 3 && rng() < 0.5 ? (diff >= 9 && rng() < 0.4 ? 3 : 2) : 1;
      for (let i = 0; i < n; i++) E.push({ type: 'slime', x: x + 120 + i * 150, sp: sp(), t: rng() * 6 });
      coinLine(x + 100, GROUND - 130, 4); return x + 200 + n * 150;
    }
    case 'popper': {
      const n = diff >= 7 && rng() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) popper(x + 120 + i * 230);
      coinLine(x + 60, GROUND - 40, 3); return x + 260 + n * 230;
    }
    case 'hopper': {
      const n = diff >= 8 && rng() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) E.push({ type: 'hopper', x: x + 160 + i * 200, sp: 20 + rng() * 40, t: 0, jy: 0, vy: 0, wait: rng() * 0.5 });
      coinLine(x + 120, GROUND - 160, 4); return x + 280 + n * 200;
    }
    case 'flyer': {
      const n = diff >= 8 && rng() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) E.push({ type: 'flyer', x: x + 420 + i * 260, y: rng() < 0.55 ? GROUND - 50 : GROUND - 125, sp: 90 + diff * 6, t: rng() * 6 });
      coinLine(x + 60, GROUND - 40, 4); return x + 420 + n * 260;
    }
    case 'bar': {
      const n = diff >= 7 && rng() < 0.4 ? 2 : 1;
      for (let i = 0; i < n; i++) { E.push({ type: 'bar', x: x + 80 + i * 170, w: 56 }); coinLine(x + 60 + i * 170, GROUND - 18, 3, 40); }
      return x + 200 + n * 170;
    }
    case 'spikebar': {
      E.push({ type: 'spike', x: x + 60 }); coinArc(x + 30, 100, 110, 4);
      E.push({ type: 'bar', x: x + 440, w: 56 }); coinLine(x + 420, GROUND - 18, 3, 40);
      return x + 600;
    }
    case 'plat': {
      const pw = 200 + rng() * 60, py = GROUND - 110 - rng() * 30;
      E.push({ type: 'plat', x: x + 60, y: py, w: pw });
      coinLine(x + 90, py - 30, Math.floor(pw / 45));
      if (diff >= 3 && rng() < 0.6) { G.push({ x0: x + 90, x1: x + 30 + pw }); E.push({ type: 'gapm', x: x + 90 }); }
      return x + 60 + pw + 80;
    }
    case 'mplat': {
      const pw = 170 + rng() * 50, by = GROUND - 95 - rng() * 20;
      G.push({ x0: x + 50, x1: x + 70 + pw }); E.push({ type: 'gapm', x: x + 50 });
      E.push({ type: 'plat', x: x + 60, y: by, by, w: pw, amp: 35 + rng() * 25 + Math.min(20, diff), ph: rng() * 6 });
      coinLine(x + 80, by - 60, Math.floor(pw / 45));
      return x + 70 + pw + 90;
    }
    case 'stairs': {
      const pw = 140;
      for (let i = 0; i < 3; i++) E.push({ type: 'plat', x: x + 60 + i * 190, y: GROUND - 85 - i * 70, w: pw });
      G.push({ x0: x + 240, x1: x + 60 + 2 * 190 + pw }); E.push({ type: 'gapm', x: x + 240 });
      coinLine(x + 440, GROUND - 255, 3); E.push({ type: 'coin', x: x + 130, y: GROUND - 120 });
      return x + 60 + 2 * 190 + pw + 100;
    }
    case 'roller': {
      E.push({ type: 'roller', x: x + 700, sp: 150 + diff * 8, go: false, rot: 0 });
      if (diff >= 10 && rng() < 0.5) E.push({ type: 'roller', x: x + 1050, sp: 150 + diff * 8, go: false, rot: 0 });
      coinLine(x + 60, GROUND - 40, 4); return x + 520;
    }
    case 'gate': {
      const n = diff >= 12 && rng() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) E.push({ type: 'gate', x: x + 120 + i * 260, low: rng() < 0.5, flip: rng() < 0.35 + diff * 0.025, ft: 0.8 + rng() * 0.5, t: 0 });
      coinLine(x + 60, GROUND - 40, 3); return x + 260 + n * 260;
    }
    case 'turret': {
      E.push({ type: 'turret', x: x + 300, t: 0.3 + rng() * 0.5 });
      coinArc(x + 260, 100, 120, 4); return x + 480;
    }
    case 'combo': {
      const r = rng();
      if (r < 0.33) {
        E.push({ type: 'spike', x: x + 60 }); E.push({ type: 'slime', x: x + 330, sp: sp(), t: 0 });
        coinArc(x + 30, 100, 120, 4); return x + 460;
      }
      if (r < 0.66 && diff >= 5) {
        const gw = gapW(200); G.push({ x0: x + 60, x1: x + 60 + gw }); E.push({ type: 'gapm', x: x + 60 });
        popper(x + 60 + gw + 200); coinArc(x + 30, gw + 60, 130, 5); return x + 60 + gw + 360;
      }
      const gw = 110 + rng() * 60;
      G.push({ x0: x + 60, x1: x + 60 + gw }); E.push({ type: 'gapm', x: x + 60 });
      E.push({ type: 'bar', x: x + 60 + gw + 130, w: 56 });
      coinArc(x + 30, gw + 60, 130, 5); return x + 60 + gw + 260;
    }
    case 'gauntlet': {
      E.push({ type: 'spike', x: x + 60 });
      E.push({ type: 'bar', x: x + 260, w: 56 });
      const gw = 120 + rng() * 50; G.push({ x0: x + 430, x1: x + 430 + gw }); E.push({ type: 'gapm', x: x + 430 });
      E.push({ type: 'slime', x: x + 520 + gw + 160, sp: sp(), t: 0 });
      coinArc(x + 400, gw + 60, 130, 5); return x + 520 + gw + 300;
    }
    case 'heal': E.push({ type: 'heal', x: x + 100, y: GROUND - 120 }); coinLine(x + 40, GROUND - 40, 4); return x + 240;
  }
  return x + 200;
}
function buildStage(R) {
  const rng = rng32((Date.now() ^ (R.idx * 7919)) | 0);   // 도전할 때마다 코스가 달라짐
  const w = R.world, s = R.idx % 3, diff = 4 + w * 3 + s * 2;
  let x = 900;
  while (x < R.length - 500) x = genChunk(R, x, diff, rng) + 30 + rng() * 70 * Math.max(0.25, 1 - w * 0.15);
  if (!R.isBoss) R.ents.push({ type: 'goal', x: R.length });
}
function rollMods(R) {
  const th = STAGE_THEME[R.idx], mods = th.mods.slice();
  const pool = ['wind', 'meteor', 'thunder', 'fast', 'swarm'].filter(m => !mods.includes(m) && !(m === 'meteor' && mods.includes('pots')));
  let extra = R.idx < 3 ? (Math.random() < 0.5 ? 1 : 0) : R.idx < 9 ? 1 : (Math.random() < 0.5 ? 2 : 1);
  if (R.isBoss) extra = Math.min(extra, R.world >= 2 ? 1 : 0);
  for (let i = 0; i < extra && pool.length; i++) mods.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  R.mods = mods; R.lowg = mods.includes('lowg'); R.themePats = th.pats;
  R.modText = th.tag + (mods.length ? '  |  ' + mods.map(m => MODS[m]).join(' · ') : '');
}
function startStage(i) {
  run = newRun('stage', i); rollMods(run); buildStage(run);
  scene = 'play'; paused = false; sceneT = 0;
  const L = STAGE_LINES[i]; run.banner = { sp: L[0], text: L[1], t: 3.2 };
  run.banner2 = { sp: '별이', text: '이번 코스: ' + run.modText.replace('  |  ', ' — '), t: 2.6 };
}
function startEndless() {
  run = newRun('endless'); run.rng = rng32(Date.now() | 0); run.genX = 900; run.nextBoss = 6000; run.modNext = 2500;
  run.themePats = worldPats(0); run.modText = '무한 모드';
  scene = 'play'; paused = false; sceneT = 0;
  run.banner = { sp: '별이', text: '우주 달리기! 챌린저까지 가 보자!', t: 3 };
}
function makeBoss(wi, hp) { return { type: BOSS_TYPES[wi], wi, hp, maxHp: hp, sx: W + 140, tx: 760, y: 240, t: 0, atkT: 2.4, hurt: 0, dead: false, deadT: 0, q: [], hist: [] }; }
function curWorld(R) { return R.mode === 'stage' ? R.world : Math.floor(R.cam / 5000) % 5; }
function puff(x, y, col, n = 8, sp = 180, kind = 'dot') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random() * 0.8);
    run.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5 + Math.random() * 0.4, max: 0.9, col, kind, size: 3 + Math.random() * 4 });
  }
}
function floatText(x, y, text, col = '#fff') { run.parts.push({ x, y, vx: 0, vy: -70, life: 0.9, max: 0.9, kind: 'text', text, col }); }
function hurt(force) {
  const R = run, P = R.player;
  if (R.failT >= 0 || R.clearT >= 0) return false;
  if (!force && (P.inv > 0 || P.shield > 0 || P.dash > 0)) return false;
  P.hp--; P.inv = 1.0; P.hurtT = 0.5; R.shake = 0.3; SFX.hit(); puff(PX, P.y - 30, '#ff8fab', 10);
  if (P.hp <= 0) { R.failT = 0; P.vy = -520; SFX.fail(); }
  return true;
}
function damageBoss(d) {
  const R = run, B = R.boss; if (!B || B.dead) return;
  B.hp -= d; B.hurt = 0.15;
  floatText(B.sx - 30 + Math.random() * 40, B.y - 70, '-' + (Math.round(d * 10) / 10), '#ffe066');
  if (B.hp <= 0) { B.hp = 0; B.dead = true; B.deadT = 0; B.q.length = 0; R.shake = 0.7; R.bshots.length = 0; SFX.clear(); }
}
function enemyY(e) {
  switch (e.type) {
    case 'slime': return GROUND - 18;
    case 'popper': case 'hopper': return GROUND - e.jy - 18;
    case 'flyer': return e.y + Math.sin(e.t * 5) * 8;
    case 'turret': return GROUND - 22;
    case 'roller': return GROUND - 26;
  }
  return GROUND - 20;
}
function killEnemy(R, e, sx) {
  e.dead = true; puff(sx, enemyY(e), e.type === 'turret' ? '#c9c2d6' : e.type === 'roller' ? '#b9a48f' : WORLDS[curWorld(R)].slime, 10);
  R.coins += coinMul(); SFX.stomp();
}
function useSkill(k) {
  const R = run; if (!R || paused || R.failT >= 0 || R.clearT >= 0) return;
  const P = R.player, S = SKILLS[k];
  if (!S.unlock() || R.cd[k] > 0) return;
  R.cd[k] = S.cd * cdMul();
  if (k === 'q') { R.shots.push({ x: R.cam + PX + 24, y: P.y - (P.slide ? 18 : 34), vx: R.speed + 720, t: 0 }); SFX.shot(); }
  if (k === 'w') { P.shield = 3.5; SFX.skill(); puff(PX, P.y - 30, '#a9c8ff', 14); }
  if (k === 'e') { P.dash = 0.75; P.vy = 0; if (P.y > GROUND) P.y = GROUND; SFX.skill(); }
  if (k === 'r') {
    SFX.skill(); R.shake = 0.45;
    for (let i = 0; i < 18; i++) R.parts.push({ x: Math.random() * W + 200, y: -Math.random() * 250, vx: -520, vy: 760, life: 1.2, max: 1.2, kind: 'star', col: '#ffe066', size: 12 + Math.random() * 8 });
    for (const e of R.ents) if (ENEMY.has(e.type) && !e.dead && e.x - R.cam < W + 40 && e.x > R.cam - 40) killEnemy(R, e, e.x - R.cam);
    R.bshots.length = 0;
    if (R.boss) damageBoss(atkPow() * 10);
  }
}
// 낙하물/번개를 놓을 자리 (다른 장애물과 겹치면 불공평하므로 피함)
function clearSpot(R, x, pad) {
  for (const g of R.gaps) if (x > g.x0 - pad && x < g.x1 + pad) return false;
  for (const e of R.ents) if ((e.type === 'bar' || e.type === 'gate' || e.type === 'spike' || e.type === 'plat' || e.type === 'popper' || e.type === 'turret') && x > e.x - pad && x < e.x + (e.w || 40) + pad) return false;
  return true;
}
function tipOnce(R, key, text) { if (save.seen['tip_' + key]) return; save.seen['tip_' + key] = true; persist(); R.banner = { sp: '별이', text, t: 3 }; }
function spawnDrop(R, ahead) {
  const warn = 0.55, base = R.cam + PX + R.speed * R.spMul * (warn + 0.75);
  for (let i = 0; i < 4; i++) {
    const x = base + ahead + i * 90;
    if (!clearSpot(R, x, 110)) continue;
    R.bshots.push({ k: 'drop', x, y: -60, vy: 0, r: 18, vx: 0, warn, rot: 0, pot: R.mods.includes('pots') && !R.boss });
    tipOnce(R, 'drop', '바닥에 빨간 표시! 뭔가 떨어져요. 떨어진 건 점프로 넘어요!');
    return true;
  }
  return false;
}
function spawnBolt(R) {
  const warn = 0.85, x = R.cam + PX + R.speed * R.spMul * warn + (Math.random() - 0.5) * 50;
  if (!clearSpot(R, x, 120)) return false;
  R.bshots.push({ k: 'bolt', x, y: GROUND, r: 0, vx: 0, warn, act: 0.22, rot: 0 });
  tipOnce(R, 'bolt', '번개는 공중에 떠 있어요! ↓ 슬라이드로 번개 밑을 기어서 지나가요!');
  return true;
}
/* ---------- 보스 공격: 보스마다 고유 패턴 + 2페이즈 + 최후의 발악 ---------- */
const BOSS_KIT = {
  robot: { p1: ['low', 'high', 'salvo2', 'shock'], p2: ['salvo3', 'minion', 'beam', 'popup', 'quake'] },
  ufo: { p1: ['high', 'beam', 'minion', 'bounce', 'drop'], p2: ['drop3', 'beam2', 'flyer', 'bolt', 'salvo2'] },
  octo: { p1: ['wave', 'bounce', 'split', 'low'], p2: ['rain', 'homing', 'wave2', 'beam', 'flyer'] },
  golem: { p1: ['roll', 'shock', 'drop', 'high'], p2: ['quake', 'drop3', 'rollhigh', 'popup', 'split'] },
  alien: { p1: ['homing', 'split', 'beam', 'wave', 'roll', 'salvo2'], p2: ['barrage', 'beam2', 'drop3', 'flyer', 'bolt', 'quake', 'rain'] },
};
const COMBO = {
  salvo2: [['low', 0], ['high', 0.5]],
  salvo3: [['low', 0], ['high', 0.45], ['low', 0.9]],
  beam2: [['beamL', 0], ['beamH', 1.1]],
  drop3: [['drop', 0], ['drop', 0.3], ['drop', 0.6]],
  rain: [['bounce', 0], ['bounce', 0.35], ['bounce', 0.7]],
  wave2: [['wave', 0], ['wave', 0.6]],
  quake: [['shock', 0], ['shock', 0.42], ['shock', 0.84]],
  rollhigh: [['roll', 0], ['high', 0.75]],
};
function bossShot(R, B, k, lvl) {
  const bx = R.cam + B.sx - 50, rel = (150 + lvl * 40) * (0.88 + Math.random() * 0.24);
  switch (k) {
    case 'low': R.bshots.push({ k, x: bx, y: GROUND - 17, r: 17, vx: -rel, rot: 0 }); break;
    case 'high': R.bshots.push({ k, x: bx, y: GROUND - 52, r: 14, vx: -rel * 1.1, rot: 0 }); break;
    case 'bounce': R.bshots.push({ k, x: bx, y: B.y, r: 16, vx: -rel * 0.8, vy: -200, rot: 0 }); break;
    case 'shock': R.bshots.push({ k, x: bx, y: GROUND - 12, r: 13, vx: -rel * 1.3, rot: 0 }); R.shake = Math.max(R.shake, 0.15); break;
    case 'roll': R.bshots.push({ k, x: bx, y: GROUND - 26, r: 26, vx: -rel * 0.75, rot: 0 }); break;
    case 'wave': R.bshots.push({ k, x: bx, y: GROUND - 70, by: GROUND - 70, ph: Math.random() * 6, r: 14, vx: -rel * 0.7, rot: 0 }); break;
    case 'homing': R.bshots.push({ k, x: bx, y: B.y, r: 15, vx: -rel * 0.65, rot: 0 }); break;
    case 'split': R.bshots.push({ k, x: bx, y: GROUND - 95, r: 22, vx: -rel * 0.85, rot: 0, lvl }); break;
    case 'beamL': case 'beamH': {
      const warn = Math.max(0.5, 0.9 - lvl * 0.06), act = 0.35;
      R.bshots.push({ k: 'beam', y: k === 'beamL' ? GROUND - 18 : GROUND - 48, warn, act, x: 0, vx: 0, r: 9, rot: 0 });
      B.rest = warn + act + 1.0;   // 레이저가 끝난 뒤 1초 동안은 아무 공격도 하지 않기
      break;
    }
    case 'drop': spawnDrop(R, 120 + Math.random() * 320); break;
    case 'bolt': spawnBolt(R); break;
    case 'minion': R.ents.push({ type: 'slime', x: R.cam + W + 30, sp: 60 + lvl * 10, t: 0 }); break;
    case 'flyer': R.ents.push({ type: 'flyer', x: R.cam + W + 40, y: Math.random() < 0.55 ? GROUND - 50 : GROUND - 125, sp: 100 + lvl * 15, t: 0 }); break;
    case 'popup': { const x = R.cam + PX + 430 + Math.random() * 200; if (clearSpot(R, x, 60)) R.ents.push({ type: 'popper', x, jy: 0, vy: 0, st: 0, trig: 150 + Math.random() * 200, cd: 0, t: 0 }); break; }
  }
}
function bossAttack(R, B, lvl) {
  const kit = BOSS_KIT[B.type] || BOSS_KIT.robot;
  const ph2 = B.hp < B.maxHp * 0.5, frenzy = B.hp < B.maxHp * 0.25 && lvl >= 3;
  const pool = ph2 || lvl >= 4.5 ? kit.p1.concat(kit.p2, kit.p2) : kit.p1;
  let k, tries = 0;
  do { k = pool[Math.floor(Math.random() * pool.length)]; } while (B.hist.includes(k) && ++tries < 8);
  B.hist.push(k); if (B.hist.length > 2) B.hist.shift();
  let seq;
  if (k === 'beam') seq = [[Math.random() < 0.5 ? 'beamL' : 'beamH', 0]];
  else if (k === 'barrage') { seq = []; for (let i = 0; i < 4; i++) seq.push([['low', 'high', 'bounce', 'homing'][Math.floor(Math.random() * 4)], i * 0.45]); }
  else seq = COMBO[k] || [[k, 0]];
  let extra = 0;
  for (const [kk, d] of seq) { B.q.push({ k: kk, d }); extra = Math.max(extra, d); }
  if (frenzy && Math.random() < 0.45) { B.q.push({ k: ['low', 'high', 'bounce', 'homing'][Math.floor(Math.random() * 4)], d: extra + 0.6 }); extra += 0.6; }
  B.tx = 710 + Math.random() * 90;
  return extra;
}
function playerBox(P) { return { x0: PX - 18, x1: PX + 18, y0: P.y - (P.slide ? 32 : 56), y1: P.y }; }
const overlap = (a, x0, y0, x1, y1) => a.x0 < x1 && a.x1 > x0 && a.y0 < y1 && a.y1 > y0;
function circleRect(cx, cy, r, b) {
  const nx = Math.max(b.x0, Math.min(cx, b.x1)), ny = Math.max(b.y0, Math.min(cy, b.y1));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}
function updateParts(R, dt) {
  for (const p of R.parts) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'dot') p.vy += 500 * dt; p.life -= dt; }
  R.parts = R.parts.filter(p => p.life > 0);
}
function updatePlay(dt) {
  const R = run, P = R.player;
  R.t += dt; R.shake = Math.max(0, R.shake - dt);
  if (R.banner) { R.banner.t -= dt; if (R.banner.t <= 0) { R.banner = R.banner2 || null; R.banner2 = null; } }
  if (R.failT >= 0) {
    R.failT += dt; P.vy += 1500 * dt; P.y += P.vy * dt; updateParts(R, dt);
    if (R.failT > 1.5) finishStage(false);
    return;
  }
  if (R.clearT >= 0) {
    R.clearT += dt; R.cam += R.speed * 0.6 * dt; updateParts(R, dt);
    if (Math.random() < 0.3) puff(Math.random() * W, Math.random() * 200, ['#ffe066', '#ff9ec4', '#a9c8ff'][Math.floor(Math.random() * 3)], 1, 80);
    if (R.clearT > 1.6) finishStage(true);
    return;
  }
  // 입력
  const jump = pressed('Space') || pressed('ArrowUp') || pressed('KeyZ') || R.touchJump; R.touchJump = false;
  const slideHeld = keys.ArrowDown || keys.KeyS || R.touchSlide;
  if (pressed('KeyQ') || pressed('KeyJ')) useSkill('q');
  if (pressed('KeyW') || pressed('KeyK')) useSkill('w');
  if (pressed('KeyE') || pressed('KeyL')) useSkill('e');
  if (pressed('KeyR') || pressed('Semicolon')) useSkill('r');
  for (const k in R.cd) R.cd[k] = Math.max(0, R.cd[k] - dt);
  P.inv = Math.max(0, P.inv - dt); P.shield = Math.max(0, P.shield - dt); P.hurtT = Math.max(0, P.hurtT - dt);
  // 속도/이동
  if (R.mode === 'endless') {
    R.speed = Math.min(720, 380 + R.cam / 110); R.world = curWorld(R);
    if (R.world !== R.lastW) { R.lastW = R.world; R.themePats = worldPats(R.world); }
    if (R.cam > R.modNext) {
      R.modNext += 2500;
      const pool = ['wind', 'meteor', 'thunder', 'fast', 'swarm', 'pots'];
      R.mods = [pool[Math.floor(Math.random() * pool.length)]];
      if (R.cam > 15000) { const m2 = pool[Math.floor(Math.random() * pool.length)]; if (!R.mods.includes(m2)) R.mods.push(m2); }
      R.modText = '무한 모드  |  ' + R.mods.map(m => MODS[m]).join(' · ');
      if (!R.boss) R.banner = { sp: '별이', text: '코스가 바뀌었어! ' + R.mods.map(m => MODS[m]).join(' · '), t: 2.4 };
    }
  }
  R.spMul = (R.mods.includes('fast') ? 1.12 : 1) * (R.mods.includes('wind') ? 1 + 0.2 * Math.sin(R.t * 1.1) : 1);
  const sp = R.speed * R.spMul * (P.dash > 0 ? 1.8 : 1);
  const GRV = R.lowg ? 1500 : 2300, J1 = R.lowg ? -700 : -820, J2 = R.lowg ? -600 : -720;
  R.cam += sp * dt;
  const wx = R.cam + PX;
  const inGap = R.gaps.some(g => wx > g.x0 + 8 && wx < g.x1 - 8);
  // 움직이는 발판
  for (const e of R.ents) if (e.type === 'plat' && e.amp) e.y = e.by + Math.sin(R.t * 2 + e.ph) * e.amp;
  if (P.plat && P.vy >= 0 && !jump && Math.abs(P.y - P.plat.y) < 14 && wx > P.plat.x - 12 && wx < P.plat.x + P.plat.w + 12) { P.y = P.plat.y; P.vy = 0; P.onGround = true; P.jumps = 0; }
  if (jump) {
    if (P.onGround) { P.vy = J1; P.jumps = 1; P.onGround = false; SFX.jump(); }
    else if (P.jumps < 2) { P.vy = J2; P.jumps = 2; SFX.jump(); puff(PX, P.y, '#fff', 6, 120); }
  }
  P.slide = slideHeld && P.onGround;
  if (slideHeld && !P.onGround && P.dash <= 0) P.vy += 2600 * dt;
  if (P.dash > 0) { P.dash -= dt; P.vy = 0; if (Math.random() < 0.6) R.parts.push({ x: PX - 20, y: P.y - 30 + Math.random() * 30, vx: -300, vy: 0, life: 0.4, max: 0.4, kind: 'rainbow', col: `hsl(${(R.t * 600) % 360},90%,75%)`, size: 8 }); }
  else P.vy += GRV * dt;
  const prevY = P.y; P.y += P.vy * dt;
  P.onGround = false; P.plat = null;
  if (!inGap && P.y >= GROUND && prevY <= GROUND + 30) { P.y = GROUND; P.vy = 0; P.onGround = true; P.jumps = 0; }
  for (const e of R.ents) if (e.type === 'plat' && P.vy >= 0 && wx > e.x - 12 && wx < e.x + e.w + 12 && prevY <= e.y + 4 && P.y >= e.y) { P.y = e.y; P.vy = 0; P.onGround = true; P.jumps = 0; P.plat = e; }
  if (P.slide && !P.onGround) P.slide = false;
  R.hist.unshift({ y: P.y, s: P.slide, g: P.onGround }); if (R.hist.length > 30) R.hist.pop();
  // 구멍에 빠짐
  if (P.y > H + 60) {
    hurt(true);
    if (R.failT < 0) {
      const g = R.gaps.find(g => wx >= g.x0 - 60 && wx <= g.x1 + 60);
      if (g) R.cam = g.x1 + 30 - PX;
      P.y = GROUND; P.vy = 0; P.inv = 1.6; P.onGround = true; P.jumps = 0;
    }
  }
  // 무한 모드 생성
  if (R.mode === 'endless') {
    const diff = Math.min(20, 4 + Math.floor(R.cam / 2200));
    if (!R.boss) while (R.genX < R.cam + W + 600) R.genX = genChunk(R, R.genX, diff, R.rng) + 50 + R.rng() * 70;
    if (!R.boss && R.cam >= R.nextBoss) {
      const wi = R.bossCount % 5;
      R.boss = makeBoss(wi, 70 + R.bossCount * 50); R.boss.endlessLvl = Math.min(5.5, 1 + R.bossCount * 0.8);
      R.banner = { sp: '별이', text: WORLDS[wi].bossName + ' 등장! Q로 공격해!', t: 3 }; SFX.boss();
    }
    R.ents = R.ents.filter(e => e.x > R.cam - 400);
    R.gaps = R.gaps.filter(g => g.x1 > R.cam - 400);
  }
  // 보스 등장 (스테이지)
  if (R.mode === 'stage' && R.isBoss && !R.boss && wx > R.length - 200) {
    R.boss = makeBoss(R.world, WORLDS[R.world].bossHp);
    R.banner = { sp: '별이', text: WORLDS[R.world].bossName + ' 등장! 패턴을 보고 피하면서 Q!', t: 3 }; SFX.boss();
  }
  // 코스 이벤트 (운석·화분·번개)
  if (!R.boss && (R.mode === 'endless' || wx < R.length - 900)) {
    R.modT -= dt;
    if (R.modT <= 0) {
      const ev = R.mods.filter(m => m === 'meteor' || m === 'pots' || m === 'thunder');
      let ok = true;
      if (ev.length) { const m = ev[Math.floor(Math.random() * ev.length)]; ok = m === 'thunder' ? spawnBolt(R) : spawnDrop(R, 100 + Math.random() * 350); }
      R.modT = ok ? 2.0 + Math.random() * 2.2 - Math.min(0.8, R.world * 0.15) : 0.4;
    }
  }
  // 엔티티
  const pb = playerBox(P), mr = magnetR();
  const enemyTouch = (e, sx, top, bot, stomp, already) => {
    if (!already && !overlap(pb, sx - 18, top, sx + 18, bot)) return;
    if (P.dash > 0 || P.shield > 0) { killEnemy(R, e, sx); return; }
    if (stomp && P.vy > 0 && prevY <= top + 18) { killEnemy(R, e, sx); P.vy = -620; P.jumps = 1; floatText(sx, top - 20, '+1'); return; }
    hurt();
  };
  for (const e of R.ents) {
    if (e.dead) continue;
    const sx = e.x - R.cam;
    if (sx > W + 200) continue;
    if (TIPS[e.type] && !save.seen['tip_' + e.type] && sx < 720 && sx > PX) {
      save.seen['tip_' + e.type] = true; persist();
      R.banner = { sp: e.type === 'slime' || e.type === 'gapm' || e.type === 'popper' ? '별이' : '블루', text: TIPS[e.type], t: 3.2 };
    }
    switch (e.type) {
      case 'coin': {
        const dx = PX - sx, dy = (P.y - 30) - e.y, d = Math.hypot(dx, dy);
        if (d < mr && d > 1) { e.x += dx / d * 650 * dt; e.y += dy / d * 650 * dt; }
        if (d < 30) {
          e.dead = true; R.coins += coinMul();
          if (R.coinSfx <= 0) { SFX.coin(); R.coinSfx = 0.05; }
          puff(sx, e.y, '#ffe066', 4, 100);
        }
        break;
      }
      case 'spike': if (overlap(pb, sx + 8, GROUND - 26, sx + 32, GROUND)) hurt(); break;
      case 'bar': if (overlap(pb, sx + 4, -40, sx + e.w - 4, GROUND - 46)) hurt(); break;
      case 'slime': e.x -= e.sp * dt; e.t += dt; enemyTouch(e, sx, GROUND - 34, GROUND, true); break;
      case 'popper': {
        const dist = sx - PX; e.t += dt;
        if (e.st === 0) { if (dist < e.trig && dist > -30) { e.st = 1; e.vy = R.lowg ? 700 : 820; puff(sx, GROUND - 4, '#b9a48f', 8, 160); } }
        else if (e.st === 1) { e.jy += e.vy * dt; e.vy -= GRV * dt; if (e.jy <= 0) { e.jy = 0; e.st = 2; e.cd = 0.5; } }
        else { e.cd -= dt; if (e.cd <= 0) e.st = 0; }
        if (e.st === 1) enemyTouch(e, sx, GROUND - e.jy - 36, GROUND - e.jy, true);
        break;
      }
      case 'hopper': {
        e.x -= e.sp * dt; e.t += dt;
        if (e.jy <= 0 && e.vy <= 0) { e.jy = 0; e.wait -= dt; if (e.wait <= 0) { e.vy = R.lowg ? 560 : 680; e.wait = 0.3 + Math.random() * 0.25; } }
        else { e.jy += e.vy * dt; e.vy -= GRV * dt; if (e.jy < 0) { e.jy = 0; e.vy = 0; } }
        enemyTouch(e, sx, GROUND - e.jy - 34, GROUND - e.jy, true);
        break;
      }
      case 'flyer': {
        e.x -= e.sp * dt; e.t += dt;
        if (circleRect(sx, enemyY(e), 15, pb)) enemyTouch(e, sx, 0, 0, false, true);
        break;
      }
      case 'turret': {
        e.t -= dt;
        if (sx < W - 30 && sx > PX + 150 && e.t <= 0) {
          e.t = 1.6 - Math.min(0.6, R.world * 0.12);
          const hi = Math.random() < 0.5;
          R.bshots.push({ k: hi ? 'high' : 'low', x: e.x - 10, y: hi ? GROUND - 52 : GROUND - 17, r: hi ? 14 : 15, vx: -(120 + R.world * 20), rot: 0 });
          SFX.shot();
        }
        enemyTouch(e, sx, GROUND - 44, GROUND, true);
        break;
      }
      case 'roller': {
        if (sx < W + 40) e.go = true;
        if (e.go) { e.x -= e.sp * dt; e.rot -= dt * 6; }
        if (circleRect(sx, GROUND - 26, 23, pb)) enemyTouch(e, sx, 0, 0, false, true);
        break;
      }
      case 'gate': {
        e.t += dt;
        if (e.flip && sx < W && sx > PX + 230) { e.ft -= dt; if (e.ft <= 0) { e.low = !e.low; e.ft = 0.8 + Math.random() * 0.5; } }
        const y0 = e.low ? GROUND - 30 : GROUND - 64, y1 = e.low ? GROUND - 6 : GROUND - 38;
        if (overlap(pb, sx, y0, sx + 26, y1) && P.shield <= 0 && P.dash <= 0) hurt();
        break;
      }
      case 'heal':
        if (Math.hypot(PX - sx, P.y - 30 - e.y) < 36) { e.dead = true; P.hp = Math.min(maxHp(), P.hp + 1); SFX.heal(); puff(sx, e.y, '#ff6b8b', 12); floatText(sx, e.y - 30, '♥ +1', '#ff6b8b'); }
        break;
      case 'goal':
        if (wx >= e.x) { R.clearT = 0; SFX.clear(); R.banner = { sp: '블루', text: '클리어! 엄마 아빠에게 한 걸음 더!', t: 2 }; R.banner2 = null; }
        break;
    }
  }
  R.coinSfx -= dt;
  R.ents = R.ents.filter(e => !e.dead && e.x > R.cam - 300);
  // 하트 발사체
  const B = R.boss;
  for (const s of R.shots) {
    s.x += s.vx * dt; s.t += dt;
    if (B && !B.dead && B.sx < W) s.y += (B.y - s.y) * Math.min(1, dt * 3);
    for (const e of R.ents) {
      if (!ENEMY.has(e.type) || e.dead || (e.type === 'popper' && e.st !== 1)) continue;
      if (Math.abs(e.x - s.x) < 28 && Math.abs(s.y - enemyY(e)) < 32) { killEnemy(R, e, e.x - R.cam); s.dead = true; break; }
    }
    if (!s.dead && B && !B.dead) {
      const bx = R.cam + B.sx;
      if (s.x > bx - 70 && Math.abs(s.y - B.y) < 100) { s.dead = true; damageBoss(atkPow()); puff(B.sx - 60, s.y, '#ff9ec4', 6); }
    }
    if (s.x > R.cam + W + 40) s.dead = true;
  }
  R.shots = R.shots.filter(s => !s.dead);
  // 보스
  if (B) {
    const ph2 = B.hp < B.maxHp * 0.5;
    B.t += dt; B.sx += (B.tx - B.sx) * Math.min(1, dt * 2);
    B.y = 240 + Math.sin(B.t * (ph2 ? 2.3 : 1.6)) * (ph2 ? 70 : 45); B.hurt = Math.max(0, B.hurt - dt);
    if (B.dead) {
      B.deadT += dt;
      if (Math.random() < 0.5) puff(B.sx + (Math.random() - 0.5) * 120, B.y + (Math.random() - 0.5) * 120, ['#ffe066', '#ff9ec4', '#fff'][Math.floor(Math.random() * 3)], 3, 200);
      if (B.deadT > 1.6) {
        if (R.mode === 'stage') { R.clearT = 0; R.banner = { sp: '모찌', text: '해냈다! ' + WORLDS[R.world].bossName + '을(를) 물리쳤어!', t: 2 }; }
        else {
          const bonus = 15 + R.bossCount * 5; R.coins += bonus; floatText(PX + 60, 200, '+' + bonus + ' 별사탕', '#ffe066');
          R.boss = null; R.bossCount++; R.nextBoss = R.cam + 6000; R.genX = Math.max(R.genX, R.cam + W + 100);
        }
      }
    } else {
      const lvl = R.mode === 'endless' ? B.endlessLvl : B.wi + 1;
      const frenzy = B.hp < B.maxHp * 0.25 && lvl >= 3;
      if (B.rest > 0) B.rest -= dt;   // 레이저 뒤 쉬는 시간
      else for (const q of B.q) { if (B.rest > 0) break; q.d -= dt; if (q.d <= 0) { q.done = true; bossShot(R, B, q.k, lvl); } }
      B.q = B.q.filter(q => !q.done);
      B.atkT -= dt;
      if (ph2 && !B.enragedSaid) { B.enragedSaid = true; R.shake = 0.5; SFX.boss(); R.banner = { sp: '별이', text: '2페이즈! 새로운 공격이 나와요!', t: 2.2 }; }
      if (frenzy && !B.frenzySaid) { B.frenzySaid = true; R.shake = 0.6; SFX.boss(); R.banner = { sp: '블루', text: '최후의 발악! 공격이 쉴 틈 없이 와요!', t: 2.2 }; }
      if (B.atkT <= 0 && B.sx < 800 && B.q.length === 0 && !(B.rest > 0)) {
        const extra = bossAttack(R, B, lvl);
        B.atkT = Math.max(0.7, 2.0 - lvl * 0.2) * (ph2 ? 0.75 : 1) * (frenzy ? 0.8 : 1) * (0.75 + Math.random() * 0.5) + extra * 0.8;
      }
      R.bossCoinT -= dt;
      if (R.bossCoinT <= 0) { R.bossCoinT = 2.5; for (let i = 0; i < 4; i++) R.ents.push({ type: 'coin', x: R.cam + W + 40 + i * 42, y: GROUND - 40 - (Math.random() < 0.5 ? 0 : 90) }); }
    }
  }
  for (const b of R.bshots) {
    if (b.k === 'beam') {
      if (b.warn > 0) { b.warn -= dt; continue; }
      b.act -= dt; if (b.act <= 0) { b.dead = true; continue; }
      if (pb.y0 < b.y + 9 && pb.y1 > b.y - 9) { if (P.shield <= 0 && P.dash <= 0) hurt(); }
      continue;
    }
    if (b.k === 'bolt') {
      if (b.warn > 0) { b.warn -= dt; continue; }
      if (!b.hit) { b.hit = true; R.shake = Math.max(R.shake, 0.25); SFX.hit(); puff(b.x - R.cam, GROUND - 10, '#fff6a8', 12, 260); }
      b.act -= dt; if (b.act <= 0) { b.dead = true; continue; }
      // 번개는 땅에서 40px 위에 떠 있어요 → 슬라이드(키 32px)로 링과 번개 사이를 기어서 지나가요
      if (Math.abs(b.x - wx) < 30 && pb.y0 < GROUND - 40 && P.shield <= 0 && P.dash <= 0) hurt();
      continue;
    }
    if (b.k === 'drop') {
      if (b.warn > 0) { b.warn -= dt; continue; }
      b.vy += 1800 * dt; b.y += b.vy * dt; b.rot -= dt * 6;
      if (b.y >= GROUND - 16) {
        b.dead = true;
        if (!R.gaps.some(g => b.x > g.x0 && b.x < g.x1)) R.ents.push({ type: 'spike', x: b.x - 20, rock: true, pot: b.pot });
        puff(b.x - R.cam, GROUND - 10, b.pot ? '#d98a6a' : '#c9b8a0', 10, 220); R.shake = Math.max(R.shake, 0.18);
        continue;
      }
    } else {
      b.rot -= dt * 8;
      b.x += b.vx * dt;
      if (b.k === 'bounce') { b.vy += 1500 * dt; b.y += b.vy * dt; if (b.y > GROUND - b.r) { b.y = GROUND - b.r; b.vy = -640; } }
      if (b.k === 'wave') { b.ph += dt * 5.5; b.y = b.by + Math.sin(b.ph) * 48; }
      if (b.k === 'homing') { const dy = (P.y - 30) - b.y; b.y += Math.max(-110 * dt, Math.min(110 * dt, dy)); }
      if (b.k === 'split' && b.x - R.cam < 600) {
        b.dead = true; const rel = 150 + (b.lvl || 2) * 40;
        R.bshots.push({ k: 'low', x: b.x, y: GROUND - 17, r: 15, vx: -rel, rot: 0 });
        R.bshots.push({ k: 'high', x: b.x + 140, y: GROUND - 52, r: 13, vx: -rel, rot: 0 });
        R.bshots.push({ k: 'bounce', x: b.x + 60, y: b.y, r: 14, vx: -rel * 0.8, vy: -300, rot: 0 });
        puff(b.x - R.cam, b.y, '#ffffff', 10, 200);
        continue;
      }
    }
    const sx = b.x - R.cam;
    if (sx < -60) b.dead = true;
    if (circleRect(sx, b.y, b.r * 0.85, pb)) {
      if (P.shield > 0) { b.dead = true; puff(sx, b.y, '#a9c8ff', 8); }
      else if (P.dash > 0) { b.dead = true; puff(sx, b.y, '#fff', 6); }
      else if (hurt()) b.dead = true;
    }
  }
  R.bshots = R.bshots.filter(b => !b.dead);
  updateParts(R, dt);
}
function finishStage(win) {
  const R = run;
  const earned = Math.floor(R.coins);
  let bonus = 0;
  if (R.mode === 'stage' && win) bonus = 20 + R.idx * 6;
  if (R.mode === 'endless') bonus = Math.floor(R.cam / 10 / 20);
  save.coins += earned + bonus;
  const xp = Math.floor(earned * 0.6 + bonus + (win ? 15 + R.idx * 3 : 5));
  const lv0 = save.level; addXp(xp);
  let newBest = false, dist = 0;
  if (R.mode === 'endless') { dist = Math.floor(R.cam / 10); if (dist > save.endlessBest) { save.endlessBest = dist; newBest = true; } }
  let firstClear = false;
  if (R.mode === 'stage' && win && R.idx === save.cleared) { save.cleared = Math.min(15, save.cleared + 1); firstClear = true; }
  persist();
  result = { win, earned, bonus, xp, levelUp: save.level > lv0, newBest, dist, firstClear, mode: R.mode, idx: R.idx };
  const go = () => { scene = 'result'; sceneT = 0; };
  if (R.mode === 'stage' && win && R.isBoss && !save.seen['clear' + R.world]) playStory('clear' + R.world, go); else go();
}
function resultPrimary() {
  if (!result) return goMap();
  if (result.mode === 'endless') return startEndless();
  if (result.win && result.idx < 14) return goStage(result.idx + 1);
  if (result.win) return goMap(result.idx);
  startStage(result.idx);
}

/* ---------------- 장면별 업데이트 ---------------- */
function sceneClick(p) {
  if (scene === 'story') storyAdvance();
  else if (scene === 'play' && !paused && run) run.touchJump = true;
}
function update(dt) {
  sceneT += dt; bgmUpdate(dt);
  if (pressed('KeyM')) { save.mute = !save.mute; persist(); }
  if (helpOpen) { if (pressed('Escape') || pressed('KeyH') || pressed('Enter')) helpOpen = false; else if (pressed('ArrowRight')) helpPage = (helpPage + 1) % HELP.length; else if (pressed('ArrowLeft')) helpPage = (helpPage + HELP.length - 1) % HELP.length; return; }
  if (pressed('KeyH') && scene !== 'story') { openHelp(); return; }
  if (resetArm > 0) resetArm -= dt;
  switch (scene) {
    case 'title': if (pressed('Enter') || pressed('Space')) startGame(); break;
    case 'story':
      if (story) {
        story.typed = Math.min(tr(story.lines[story.i][1]).length, story.typed + dt * 38);
        if (pressed('Enter') || pressed('Space') || pressed('KeyZ')) storyAdvance();
        else if (pressed('Escape') && story) storyEnd();
      }
      break;
    case 'map': {
      const maxSel = Math.min(save.cleared, 14);
      if (pressed('ArrowRight')) { mapSel = Math.min(maxSel, mapSel + 1); mapWorld = Math.floor(mapSel / 3); SFX.click(); }
      if (pressed('ArrowLeft')) { mapSel = Math.max(0, mapSel - 1); mapWorld = Math.floor(mapSel / 3); SFX.click(); }
      if (pressed('Enter') || pressed('Space')) goStage(mapSel);
      if (pressed('KeyU')) { upgSlot = mapWorld; scene = 'shop'; }
      break;
    }
    case 'play':
      if (pressed('Escape') || pressed('KeyP')) paused = !paused;
      if (!paused) updatePlay(dt);
      break;
    case 'shop': if (pressed('Escape')) goMap(mapSel); break;
    case 'result':
      if (sceneT > 0.4 && (pressed('Enter') || pressed('Space'))) resultPrimary();
      if (pressed('Escape')) goMap(result && result.mode === 'stage' ? (result.firstClear ? Math.min(save.cleared, 14) : result.idx) : undefined);
      break;
  }
}

/* ---------------- 설명서 ---------------- */
let helpOpen = false, helpPage = 0;
const HELP = [
  { tab: '조작 · 스킬', rows: [
    ['Space', '#9fd3ff', '점프  (↑ / Z)', '공중에서 한 번 더 누르면 2단 점프! 구멍과 높은 장애물을 넘어요.'],
    ['↓', '#9fd3ff', '슬라이드  (S)', '누르고 있으면 낮게 미끄러져요. 공중에서 누르면 빠르게 착지!'],
    ['Q', '#ff9ec4', 'Q · 하트 발사  (J)', '앞으로 하트를 쏴서 적과 보스를 공격해요. 쿨타임 0.4초. 보스 쪽으로 따라가요.'],
    ['W', '#a9c8ff', 'W · 블루의 리본 보호막  (K)', '3.5초 동안 모든 공격·레이저를 막고, 부딪힌 적은 물리쳐요. 쿨타임 14초.'],
    ['E', '#b8f0c8', 'E · 무지개 대시  (L)', '0.75초 동안 1.8배 속도로 무적 돌진! 공중에서 쓰면 수평으로 날아 구멍도 건너요. 쿨타임 10초.'],
    ['R', '#ffe066', 'R · 별이의 별똥별  (;)', '화면의 적·총알을 모두 지우고 보스에게 큰 피해(공격력×10). 쿨타임 22초. 1월드 클리어 후 해금.'],
    ['Esc', '#c9b8ff', '일시정지 (P) · 소리 (M) · 설명서 (H)', '상점에서 체력·공격력·쿨타임 감소·자석·별사탕 보너스를 업그레이드할 수 있어요.'],
  ] },
  { tab: '적 · 장애물', rows: [
    ['슬', '#ff9ec4', '슬라임', '밟거나 Q로 물리쳐요.'],
    ['쏙', '#ffb36b', '땅속 기습 (1-1, 5-1)', '땅이 들썩이면 아래서 튀어나와요! 높이 떴을 땐 밑으로 지나가요.'],
    ['통', '#b8f06a', '통통 슬라임 (3-1)', '계속 뛰어요. 뛰는 틈에 지나가거나 밟아요.'],
    ['박', '#c9b8ff', '박쥐별 (2-2, 4-1)', '낮게 오면 슬라이드, 높게 오면 점프 금지!'],
    ['포', '#c9c2d6', '포탑 (5-2)', '높고 낮은 총알을 쏴요. 밟거나 Q로 부숴요.'],
    ['돌', '#b9a48f', '굴러오는 바위 (3-2, 4-2)', '마주 굴러와요. 점프로 넘거나 Q!'],
    ['▲', '#ff7a8a', '가시 · 떨어진 돌', '점프로 넘어요. 낙하물은 땅에 박혀 가시가 돼요.'],
    ['막', '#ff9ec4', '막대 사탕', '위에서 내려와요. 슬라이드로 통과!'],
    ['레', '#3a9bff', '레이저 문 (4-1, 5-2)', '파란 줄 높이가 바뀌어요. 아래면 점프, 위면 슬라이드.'],
    ['판', '#a9c8ff', '움직이는 발판 (2-1)', '위아래로 움직여요. 밑은 구멍이니 타이밍 맞춰 착지!'],
  ] },
  { tab: '코스 이벤트', rows: [
    ['?', '#ffe066', '랜덤 코스', '도전할 때마다 코스 배치가 새로 바뀌어요. 외워서 깰 수 없어요!'],
    ['풍', '#9fd3ff', '돌풍', '달리는 속도가 빨라졌다 느려졌다 해요. 점프 타이밍 주의!'],
    ['운', '#c9b8a0', '운석우 · 화분 낙하', '바닥의 빨간 표시에 뭔가 떨어져 가시가 돼요. 점프로 넘어가요.'],
    ['번', '#f0d860', '번개', '번개는 링 위 공중에 떠요. 슬라이드로 링과 번개 사이를 기어가요!'],
    ['쾌', '#ff9ec4', '쾌속', '평소보다 12% 빨라요.'],
    ['적', '#9cdc5a', '적 대행진', '적이 두 배로 나와요.'],
    ['중', '#c9b8ff', '저중력 (3-1)', '점프가 높고 오래 떠 있어요. 착지 위치를 잘 봐요.'],
  ] },
  { tab: '보스', rows: [
    ['1', '#ffb3d1', '패턴은 매번 랜덤', '같은 공격을 연속으로 쓰지 않아요. 보스마다 고유한 기술이 있어요.'],
    ['2', '#ff6b8b', '2페이즈 (체력 50%)', '새로운 공격이 추가되고 공격이 더 빨라져요.'],
    ['3', '#ff4f7a', '최후의 발악 (25%, 3월드~)', '공격이 이어서 몰아쳐요. R 별똥별을 아껴 두세요!'],
    ['삐', '#b8c4dc', '정찰 로봇 삐삐', '낮은탄·높은탄 연사, 충격파, 땅속 기습.'],
    ['뿅', '#ffb3d1', '꼬마 UFO 뿅뿅', '레이저, 폭탄 투하, 박쥐별 소환, 번개.'],
    ['몽', '#c9b4ff', '우주 해파리 몽실', '물결탄, 세 갈래로 나뉘는 분열탄, 따라오는 유도탄.'],
    ['쿵', '#a59bc7', '운석 골렘 쿵쿵 · 외계 대왕 주르', '쿵쿵: 바위 굴리기·지진파·운석.  주르: 모든 기술을 섞어 써요!'],
  ] },
];
function openHelp() { helpOpen = true; helpPage = 0; SFX.click(); if (scene === 'play') paused = true; }
function drawHelp() {
  buttons = [];
  ctx.fillStyle = 'rgba(40,30,50,.6)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = '#fffaf3'; rr(40, 16, 880, 508, 28); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  txt('설명서', 480, 46, 28, '#fff', 'center', OL);
  HELP.forEach((p, i) => btn(70 + i * 208, 68, 196, 38, p.tab, () => { helpPage = i; SFX.click(); }, { size: 17, color: i === helpPage ? '#ff9ec4' : '#d9cfe8' }));
  const rows = HELP[helpPage].rows, two = rows.length > 7;
  rows.forEach((r, i) => {
    const col = two ? Math.floor(i / 5) : 0, row = two ? i % 5 : i;
    const x = 66 + col * 422, y = 120 + row * (two ? 68 : 48), w = two ? 406 : 828, h = two ? 62 : 43;
    ctx.fillStyle = i % 2 ? '#fff0f6' : '#f6f0ff'; rr(x, y, w, h, 14); ctx.fill();
    ctx.save(); ctx.fillStyle = r[1]; rr(x + 8, y + (h - 34) / 2, 56, 34, 10); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
    txt(r[0], x + 36, y + h / 2 + 1, r[0].length > 2 ? 14 : 18, '#fff', 'center', OL);
    if (two) {
      txt(r[2], x + 74, y + 17, 16, OL, 'left');
      font(13); const ln = wrapText(r[3], w - 84);
      ln.slice(0, 2).forEach((l, k) => txt(l, x + 74, y + 37 + k * 15, 13, '#8a6f66', 'left'));
    } else {
      txt(r[2], x + 74, y + h / 2 - 9, 16, OL, 'left');
      txt(r[3], x + 74, y + h / 2 + 11, 13, '#8a6f66', 'left');
    }
  });
  btn(400, 472, 160, 42, '닫기', () => { helpOpen = false; }, { size: 20, color: '#c9b8ff' });
}

/* ---------------- 장면별 그리기 ---------------- */
function muteBtn(x, y) { btn(x, y, 46, 46, save.mute ? '♪×' : '♪', () => { save.mute = !save.mute; persist(); }, { size: 20, color: '#c9b8ff' }); }
function coinBadge(x, y, n) {
  ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(x, y, 150, 40, 20); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
  drawStar(x + 22, y + 20, 13, '#ffe066', OL, 2.5);
  txt(String(Math.floor(n)), x + 92, y + 21, 22, OL);
}
function drawTitle() {
  const t = sceneT;
  drawBG(0, t * 40, t);
  drawGround(t * 140, [], 0);
  const bob = Math.sin(t * 3) * 6;
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.75)'; rr(230, 40 + bob, 500, 170, 40); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  txt('모찌의', 480, 82 + bob, 38, '#fff', 'center', OL);
  txt('우주 대모험', 480, 148 + bob, 70, '#ffe066', 'center', OL);
  drawHeart(258, 70 + bob, 14, '#ff9ec4'); drawStar(704, 70 + bob, 16, '#ffe066'); drawStar(726, 186 + bob, 10, '#a9c8ff');
  drawBoss('alien', 830, 330 + Math.sin(t * 1.5) * 10, 0.42, t);
  groundShadow(110, GROUND, 30); groundShadow(230, GROUND, 32); groundShadow(360, GROUND, 34);
  drawCat(110, GROUND, 1.2, { running: true, phase: t * 14 + 2 });
  drawPuppy(230, GROUND, 1.25, Object.assign({ running: true, phase: t * 14 + 1, face: 'happy' }, BLUE));
  drawPuppy(360, GROUND, 1.35, Object.assign({ running: true, phase: t * 14 }, MOCHI));
  drawForeground(0, t * 140); vignette(0.3);
  btn(380, 250, 200, 64, save.cleared > 0 || save.seen.prologue ? '이어하기' : '시작하기', startGame, { size: 30 });
  txt('스페이스 / Enter', 480, 336, 16, OL);
  btn(400, 360, 160, 46, '설명서', openHelp, { size: 20, color: '#c9b8ff' });
  muteBtn(900, 14);
  if (window.I18N) btn(14, 488, 150, 38, '🌐 ' + I18N.NAMES[I18N.lang], () => { save.lang = I18N.next(); I18N.set(save.lang); persist(); SFX.click(); }, { size: 17, color: '#9fd3ff' });
  btn(800, 488, 146, 38, resetArm > 0 ? '한 번 더 누르면 초기화' : '데이터 초기화', () => {
    if (resetArm > 0) { save = defSave(); persist(); resetArm = 0; } else resetArm = 3;
  }, { size: resetArm > 0 ? 12 : 15, color: resetArm > 0 ? '#ff7a8a' : '#cbbfd2' });
}
function drawStory() {
  const S = story; if (!S) return;
  const L = S.lines[S.i], sp = L[0], wi = STORY_BG[S.id] || 0;
  drawBG(wi, sceneT * 30, sceneT); drawGround(sceneT * 30, [], wi);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, 0, W, H);
  const face = /♡|좋아|고마워|좋아!|하하|우와|꿈만/.test(L[1]) ? 'happy' : (/…|\(눈물/.test(L[1]) && sp === '모찌' ? 'sad' : 'normal');
  const bob = Math.sin(sceneT * 3) * 4;
  if (VILLAINS[sp]) { ctx.save(); ctx.fillStyle = 'rgba(30,10,40,.25)'; ctx.fillRect(0, 0, W, H); ctx.restore(); drawBoss(VILLAINS[sp], 720, 220 + bob, 1.15, sceneT); }
  else if (sp) drawSpeaker(sp, 220, 378 + bob, 2.5, face);
  else if (S.id === 'prologue' && S.i < 4) {
    drawPuppy(330, 378, 1.75, Object.assign({ face: 'happy' }, MOM));
    drawPuppy(480, 378, 1.45, Object.assign({ face: 'happy' }, MOCHI));
    drawPuppy(630, 378, 1.8, Object.assign({ flip: true, face: 'happy' }, DAD));
  } else if (S.id === 'prologue') {
    drawBoss('alien', 700, 150 + bob, 0.7, sceneT);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + 0.15 * Math.sin(sceneT * 5);
    ctx.fillStyle = '#e6c8ff'; ctx.beginPath(); ctx.moveTo(660, 210); ctx.lineTo(740, 210); ctx.lineTo(860, 380); ctx.lineTo(540, 380); ctx.closePath(); ctx.fill(); ctx.restore();
    drawPuppy(300, 378, 1.5, Object.assign({ face: 'sad' }, MOCHI));
  } else if (S.id === 'clear4') {
    drawPuppy(250, 378, 1.4, Object.assign({ face: 'happy' }, MOM));
    drawPuppy(370, 378, 1.25, Object.assign({ face: 'happy' }, MOCHI));
    drawPuppy(490, 378, 1.45, Object.assign({ flip: true, face: 'happy' }, DAD));
    drawPuppy(610, 378, 1.2, Object.assign({ flip: true, face: 'happy' }, BLUE));
    drawCat(720, 378, 1.15, { flip: true, face: 'happy' });
    for (let i = 0; i < 6; i++) drawStar(150 + i * 140, 80 + Math.sin(sceneT * 2 + i) * 20, 12, '#ffe066');
  } else {
    drawPuppy(370, 378, 1.5, Object.assign({}, MOCHI));
    drawPuppy(500, 378, 1.4, Object.assign({ flip: true }, BLUE));
    drawCat(610, 378, 1.3, { flip: true });
  }
  vignette(0.45);
  // 대화창
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(50, 380, 860, 140, 26); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
  if (sp) {
    font(22); const nw = ctx.measureText(tr(sp)).width + 40;
    ctx.fillStyle = VILLAINS[sp] ? '#b9a8ff' : '#ff9ec4'; rr(80, 360, nw, 40, 20); ctx.fill(); ctx.stroke();
    txt(sp, 80 + nw / 2, 381, 22, '#fff', 'center', OL);
  }
  font(24);
  const lines = wrapText(L[1], 790);
  let left = Math.floor(S.typed);
  lines.forEach((ln, i) => {
    const show = ln.slice(0, Math.max(0, left)); left -= ln.length;
    txt(show, 85, 428 + i * 34, 24, OL, 'left');
  });
  if (S.typed >= tr(L[1]).length && Math.floor(sceneT * 3) % 2) tri(870, 492, 890, 492, 880, 504, OL, false);
  ctx.restore();
  txt(`${S.i + 1} / ${S.lines.length}`, 860, 400, 14, '#a08f88');
  btn(820, 16, 124, 40, '건너뛰기 ▶▶', storyEnd, { size: 16, color: '#c9b8ff' });
}
function wrapText(str, maxW) {
  str = tr(str);
  const out = []; let line = '';
  for (const ch of str) {
    const t = line + ch;
    if (ctx.measureText(t).width > maxW && line) {
      const sp = line.lastIndexOf(' ');
      if (sp > 0) { out.push(line.slice(0, sp + 1)); line = line.slice(sp + 1) + ch; }
      else { out.push(line); line = ch; }
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}
const NODE_POS = [[210, 350], [480, 285], [750, 350]];
function drawMap() {
  const t = sceneT, wi = mapWorld;
  drawBG(wi, t * 25, t);
  // 길
  ctx.save(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 380); ctx.quadraticCurveTo(100, 380, NODE_POS[0][0], NODE_POS[0][1]);
  ctx.quadraticCurveTo(330, 270, NODE_POS[1][0], NODE_POS[1][1]); ctx.quadraticCurveTo(630, 270, NODE_POS[2][0], NODE_POS[2][1]);
  ctx.quadraticCurveTo(860, 380, 990, 380);
  ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(90,64,51,.25)'; ctx.stroke();
  ctx.lineWidth = 18; ctx.strokeStyle = '#fff8ee'; ctx.stroke();
  ctx.setLineDash([3, 22]); ctx.lineWidth = 8; ctx.strokeStyle = WORLDS[wi].tile; ctx.stroke();
  ctx.restore();
  // 노드
  for (let s = 0; s < 3; s++) {
    const i = wi * 3 + s, [nx, ny] = NODE_POS[s];
    const unlocked = i <= save.cleared && i < 15, cleared = i < save.cleared, boss = s === 2, sel = i === mapSel;
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = OL;
    if (sel) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 5); ell(nx, ny, 50, 50, '#fff', false); ctx.globalAlpha = 1; }
    ell(nx, ny + 6, 38, 38, 'rgba(90,64,51,.3)', false);
    ell(nx, ny, 38, 38, !unlocked ? '#d8d0dc' : boss ? '#ff8fa8' : cleared ? '#ffe066' : '#ffb3d1');
    ell(nx - 12, ny - 14, 10, 6, 'rgba(255,255,255,.6)', false, -0.5);
    if (!unlocked) { ctx.fillStyle = '#9a8f99'; rr(nx - 11, ny - 4, 22, 18, 4); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#9a8f99'; ctx.beginPath(); ctx.arc(nx, ny - 5, 7, Math.PI, 0); ctx.stroke(); }
    else txt(`${wi + 1}-${s + 1}`, nx, ny + 2, 22, '#fff', 'center', OL);
    if (boss && unlocked) drawBoss(BOSS_TYPES[wi], nx, ny - 62, 0.32, t);
    if (cleared) drawStar(nx + 30, ny - 28, 12, '#ffe066');
    ctx.restore();
    if (unlocked) hitArea(nx - 40, ny - 40, 80, 80, () => { if (mapSel === i) goStage(i); else mapSel = i; });
  }
  // 모찌 (현재 선택)
  if (Math.floor(mapSel / 3) === wi) {
    const [nx, ny] = NODE_POS[mapSel % 3];
    const by = Math.abs(Math.sin(t * 4)) * -8;
    drawCat(nx - 50, ny - 34 + by * 0.6, 0.62, {}); drawPuppy(nx + 48, ny - 34 + by * 0.8, 0.72, Object.assign({ flip: true }, BLUE));
    drawPuppy(nx, ny - 36 + by, 0.85, Object.assign({ face: 'happy' }, MOCHI));
    if (save.ending) { drawPuppy(nx - 100, ny - 30, 0.8, MOM); drawPuppy(nx + 100, ny - 30, 0.85, Object.assign({ flip: true }, DAD)); }
  }
  // 상단
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(250, 16, 460, 56, 28); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  txt(`WORLD ${wi + 1}  ·  ${WORLDS[wi].name}`, 480, 45, 28, OL);
  coinBadge(16, 16, save.coins);
  ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(16, 64, 150, 30, 15); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
  txt(`Lv.${save.level}`, 50, 80, 17, OL);
  ctx.fillStyle = '#eee3ea'; rr(80, 74, 76, 11, 5); ctx.fill();
  ctx.fillStyle = '#9fd3ff'; rr(80, 74, 76 * Math.min(1, save.xp / needXp(save.level)), 11, 5); ctx.fill();
  muteBtn(900, 16);
  btn(846, 16, 46, 46, '⌂', () => { scene = 'title'; sceneT = 0; }, { size: 22, color: '#c9b8ff' });
  // 월드 이동
  if (wi > 0) btn(14, 210, 54, 70, '◀', () => { mapWorld--; mapSel = Math.min(save.cleared, mapWorld * 3 + 2, 14); }, { size: 26, color: '#c9b8ff' });
  if (wi < 4) btn(892, 210, 54, 70, '▶', () => { mapWorld++; mapSel = Math.min(save.cleared, mapWorld * 3 + 2, 14); if (mapSel < mapWorld * 3) mapSel = mapWorld * 3; }, { size: 26, color: '#c9b8ff', disabled: save.cleared < (wi + 1) * 3 });
  // 하단
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(14, 454, 932, 74, 26); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  btn(30, 466, 150, 50, '상점', () => { upgSlot = mapWorld; scene = 'shop'; sceneT = 0; }, { size: 22, color: '#ffc66b' });
  btn(194, 466, 190, 50, save.cleared >= 3 ? '무한 모드' : '무한 모드 🔒', startEndless, { size: 22, color: '#9fd3ff', disabled: save.cleared < 3 });
  btn(398, 466, 130, 50, '설명서', openHelp, { size: 20, color: '#c9b8ff' });
  const selInWorld = Math.floor(mapSel / 3) === wi;
  if (selInWorld) {
    txt(`${wi + 1}-${mapSel % 3 + 1}${mapSel % 3 === 2 ? '  보스: ' + WORLDS[wi].bossName : ''}`, 642, 480, 17, OL);
    txt(save.cleared > mapSel ? '클리어! 다시 하며 별사탕 모으기' : '아직 깨지 않은 스테이지', 642, 504, 13, '#a08f88');
  }
  if (save.endlessBest > 0) txt(`최고 ${save.endlessBest}m · ${rankOf(save.endlessBest)[1]}`, 289, 444, 14, '#fff', 'center', OL);
  btn(756, 466, 176, 50, '출발! ▶', () => goStage(mapSel), { size: 24, disabled: !selInWorld });
}
/* ---------------- 유료 상점 (Microsoft Store 인앱 결제) ----------------
   - Microsoft Store 정책상 게임은 Microsoft Store 결제만 써야 해요.
   - 이 결제는 Store에서 설치한 앱에서만 열려요. (웹/GitHub 주소에서는 '스토어 앱 전용'으로 보여요)
   - id 는 Partner Center 에서 만든 추가 기능(Add-on)의 '제품 ID'와 똑같아야 해요. */
const IAP_ITEMS = [
  { id: 'starcandy_500', amount: 500, label: '별사탕 한 줌', tag: '' },
  { id: 'starcandy_1500', amount: 1500, label: '별사탕 한 봉지', tag: '+20% 보너스' },
  { id: 'starcandy_4000', amount: 4000, label: '별사탕 한 상자', tag: '+60% 보너스' },
];
const IAP_METHOD = 'https://store.microsoft.com/billing';
const iap = { svc: null, ready: false, details: {}, busy: false, err: '', loading: false, lastTry: 0 };
let shopTab = 0, toast = null;
function showToast(text) { toast = { text, until: performance.now() + 3200 }; }
function drawToast() {
  if (!toast) return; if (performance.now() > toast.until) { toast = null; return; }
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(260, 486, 440, 40, 20); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  txt(toast.text, 480, 507, 17, OL);
}
// 왜 결제를 못 여는지 iap.err 에 남겨요 (충전 탭 아래에 작게 보여줘요)
async function iapInit() {
  if (iap.ready || iap.loading) return;
  iap.loading = true; iap.lastTry = performance.now();
  try {
    if (!('getDigitalGoodsService' in window)) {
      const ua = navigator.userAgent, m = ua.match(/Edg\/(\d+)/);
      const standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches;
      iap.err = !standalone ? 'no-app' : (m && +m[1] < 134 ? 'old-edge:' + m[1] : 'no-api' + (m ? ':' + m[1] : ''));
      return;
    }
    let svc = null;
    try { svc = await window.getDigitalGoodsService(IAP_METHOD); }
    catch (e) { iap.err = 'svc-fail:' + ((e && (e.name || e.message)) || '?'); return; }
    if (!svc) { iap.err = 'svc-null'; return; }
    iap.svc = svc;
    let det = [];
    try { det = await svc.getDetails(IAP_ITEMS.map(i => i.id)); }
    catch (e) { iap.err = 'details-fail:' + ((e && (e.name || e.message)) || '?'); return; }
    for (const d of det || []) iap.details[d.itemId] = d;
    if (!det || !det.length) { iap.err = 'no-items'; return; }
    iap.ready = true; iap.err = '';
    // 결제는 됐는데 지급 전에 앱이 꺼진 경우 → 다음 실행 때 지급
    try { const owned = await svc.listPurchases(); for (const p of owned) await iapGrant(p.itemId, p.purchaseToken); } catch (e) {}
  } catch (e) { iap.err = 'error:' + ((e && (e.name || e.message)) || '?'); }
  finally { iap.loading = false; }
}
function iapReason() {
  const e = iap.err || '';
  if (e === 'no-app') return '브라우저에서는 살 수 없어요. Microsoft Store에서 설치한 앱으로 열어 주세요.';
  if (e.startsWith('old-edge')) return 'Microsoft Edge가 오래됐어요 (버전 ' + e.split(':')[1] + '). Edge를 업데이트한 뒤 다시 켜 주세요.';
  if (e.startsWith('no-api')) return 'Store 결제 기능을 찾지 못했어요. Edge를 최신으로 업데이트하고 다시 켜 주세요.';
  if (e === 'no-items') return '상품 정보를 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.';
  if (e) return 'Store 결제 연결에 실패했어요. 잠시 뒤 다시 열어 주세요.';
  return 'Microsoft Store에서 설치한 앱에서만 구매할 수 있어요.';
}
async function iapGrant(itemId, token) {
  const it = IAP_ITEMS.find(i => i.id === itemId); if (!it || !token) return;
  save.iapTokens = save.iapTokens || [];
  if (!save.iapTokens.includes(token)) {
    save.coins += it.amount; save.iapTokens.push(token); save.iapTokens = save.iapTokens.slice(-100); persist();
    SFX.heal(); showToast('별사탕 ' + it.amount + '개가 들어왔어요! 고마워요 ♥');
  }
  try { await iap.svc.consume(token); } catch (e) {}   // 소모형: 다시 살 수 있게 '사용 완료' 처리
}
async function iapBuy(it) {
  if (!iap.ready || iap.busy) return;
  iap.busy = true;
  try {
    const req = new PaymentRequest([{ supportedMethods: IAP_METHOD, data: { sku: it.id } }]);
    const res = await req.show();
    const token = res.details && (res.details.purchaseToken || res.details.token);
    try { await res.complete('success'); } catch (e) {}
    if (token) await iapGrant(it.id, token);
    else { const owned = await iap.svc.listPurchases(); for (const p of owned) if (p.itemId === it.id) await iapGrant(p.itemId, p.purchaseToken); }
  } catch (e) { showToast('결제가 취소되었어요'); }
  iap.busy = false;
}
function iapPrice(it) {
  const d = iap.details[it.id]; if (!d || !d.price) return null;
  try { return new Intl.NumberFormat('ko-KR', { style: 'currency', currency: d.price.currency }).format(d.price.value); } catch (e) { return d.price.value + ' ' + d.price.currency; }
}
function drawChargeTab() {
  IAP_ITEMS.forEach((it, i) => {
    const x = 106 + i * 252, y = 146;
    ctx.save(); ctx.fillStyle = '#fff0f6'; rr(x, y, 236, 252, 22); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#e8c8d6'; ctx.stroke(); ctx.restore();
    for (let k = 0; k <= i; k++) drawStar(x + 118 + (k - i / 2) * 34, y + 62 - (k % 2) * 10, 24 + i * 2, '#ffe066', OL, 3, sceneT + k);
    if (it.tag) { ctx.save(); ctx.fillStyle = '#ff6b8b'; rr(x + 60, y + 104, 116, 24, 12); ctx.fill(); ctx.restore(); txt(it.tag, x + 118, y + 117, 14, '#fff'); }
    txt(it.label, x + 118, y + 146, 20, OL);
    txt('별사탕 ' + it.amount.toLocaleString() + '개', x + 118, y + 172, 17, '#8a6f66');
    const price = iapPrice(it);
    btn(x + 28, y + 192, 180, 46, iap.ready ? (iap.busy ? '결제 중…' : (price || '구매')) : '스토어 앱 전용', () => iapBuy(it),
      { size: iap.ready ? 20 : 16, color: '#ffc66b', disabled: !iap.ready || iap.busy });
  });
  if (!iap.ready && !iap.loading && performance.now() - iap.lastTry > 5000) iapInit();   // 충전 탭에 있으면 5초마다 다시 시도
  txt(iap.ready ? '결제는 Microsoft 계정으로 안전하게 진행돼요. 산 별사탕은 바로 들어와요.' : (iap.loading ? 'Store에 연결하는 중…' : iapReason()), 480, 420, 14, '#8a6f66');
  if (!iap.ready && iap.err) txt('(' + iap.err + ')', 860, 470, 11, '#b8a8a0');
  txt('뽑기(랜덤 아이템)는 없어요 · 별사탕은 게임 안에서만 쓸 수 있어요 · 보호자의 허락을 받고 구매하세요', 480, 442, 13, '#a08f88');
}
function drawShop() {
  drawBG(mapWorld, sceneT * 20, sceneT);
  ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = '#fffaf3'; rr(70, 24, 820, 492, 28); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  txt('업그레이드 상점', 480, 62, 34, '#fff', 'center', OL);
  coinBadge(710, 40, save.coins);
  drawPuppy(130, 120, 0.8, Object.assign({ face: 'happy' }, MOCHI));
  txt(`Lv.${save.level}  공격력 ${atkPow().toFixed(2)}`, 160, 98, 17, OL, 'left');
  ctx.fillStyle = '#eee3ea'; rr(160, 112, 200, 12, 6); ctx.fill();
  ctx.fillStyle = '#9fd3ff'; rr(160, 112, 200 * Math.min(1, save.xp / needXp(save.level)), 12, 6); ctx.fill();
  txt(`경험치 ${save.xp}/${needXp(save.level)}`, 370, 118, 13, '#a08f88', 'left');
  btn(560, 90, 140, 38, '업그레이드', () => { shopTab = 0; SFX.click(); }, { size: 17, color: shopTab === 0 ? '#ff9ec4' : '#d9cfe8' });
  btn(712, 90, 150, 38, '별사탕 충전', () => { shopTab = 1; SFX.click(); }, { size: 17, color: shopTab === 1 ? '#ffc66b' : '#d9cfe8' });
  if (shopTab === 1) { drawChargeTab(); btn(380, 462, 200, 44, '돌아가기', () => goMap(mapSel), { size: 22, color: '#c9b8ff' }); return; }
  txt(`${upgSlotName(upgSlot)} 전용 업그레이드 · 다른 세계에서는 따로 사야 해요`, 480, 141, 13, '#e0679a');
  UPG.forEach((u, i) => {
    const y = 150 + i * 62, l = curUpg()[u.k], c = upgCost(u, l), maxed = l >= u.max;
    ctx.fillStyle = '#fff0f6'; rr(100, y, 760, 56, 18); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#e8c8d6'; ctx.stroke();
    if (u.icon === 'heart') drawHeart(134, y + 28, 13, '#ff6b8b');
    else if (u.icon === 'atk') drawHeart(134, y + 28, 13, '#ff9ec4');
    else if (u.icon === 'cd') { ell(134, y + 28, 15, 15, '#a9c8ff'); ctx.beginPath(); ctx.moveTo(134, y + 28); ctx.lineTo(134, y + 18); ctx.moveTo(134, y + 28); ctx.lineTo(142, y + 30); ctx.stroke(); }
    else if (u.icon === 'magnet') { ctx.lineWidth = 8; ctx.strokeStyle = '#ff7a8a'; ctx.beginPath(); ctx.arc(134, y + 26, 11, Math.PI, 0, true); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = OL; }
    else drawStar(134, y + 28, 15, '#ffe066');
    txt(u.name, 162, y + 19, 21, OL, 'left');
    txt(u.desc(l) + (maxed ? '  (최대)' : '   →   ' + u.desc(l + 1)), 162, y + 41, 15, '#8a6f66', 'left');
    for (let k = 0; k < u.max; k++) { ctx.fillStyle = k < l ? '#ff9ec4' : '#eadde4'; rr(480 + k * 18, y + 22, 13, 13, 4); ctx.fill(); }
    btn(700, y + 8, 146, 40, maxed ? 'MAX' : '★ ' + c, () => {
      if (save.coins >= c && !maxed) { save.coins -= c; curUpg()[u.k]++; persist(); SFX.heal(); }
    }, { size: 19, disabled: maxed || save.coins < c, color: '#ffc66b' });
  });
  btn(380, 462, 200, 44, '돌아가기', () => goMap(mapSel), { size: 22, color: '#c9b8ff' });
}
function drawSkillHUD(R) {
  const order = ['q', 'w', 'e', 'r'];
  order.forEach((k, i) => {
    const S = SKILLS[k], cx = 664 + i * 76, cy = 486, r = 31, un = S.unlock();
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = OL;
    ell(cx, cy + 4, r, r, 'rgba(90,64,51,.3)', false);
    ell(cx, cy, r, r, un ? S.col : '#d8d0dc');
    if (un) {
      if (k === 'q') drawHeart(cx, cy - 2, 12, '#ff6b8b');
      if (k === 'w') { ctx.lineWidth = 2; tri(cx, cy - 2, cx - 14, cy - 10, cx - 14, cy + 6, '#7aa6f0'); tri(cx, cy - 2, cx + 14, cy - 10, cx + 14, cy + 6, '#7aa6f0'); }
      if (k === 'e') { ctx.lineWidth = 5; ['#ff8fab', '#ffe066', '#8fe0a8', '#8fc4ff'].forEach((c, j) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy + 8, 18 - j * 5, Math.PI, 0); ctx.stroke(); }); }
      if (k === 'r') drawStar(cx, cy - 2, 15, '#fff6c2');
      const frac = R.cd[k] / (S.cd * cdMul());
      if (frac > 0) {
        ctx.fillStyle = 'rgba(60,40,60,.55)'; ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.closePath(); ctx.fill();
        if (S.cd > 1) txt(Math.ceil(R.cd[k]) + '', cx, cy, 20, '#fff', 'center', OL);
      }
    } else { ctx.fillStyle = '#9a8f99'; rr(cx - 9, cy - 3, 18, 15, 3); ctx.fill(); ctx.strokeStyle = '#9a8f99'; ctx.beginPath(); ctx.arc(cx, cy - 4, 6, Math.PI, 0); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5; rr(cx - 13, cy - r - 10, 26, 20, 8); ctx.fill(); ctx.stroke();
    txt(k.toUpperCase(), cx, cy - r, 14, OL);
    ctx.restore();
    hitArea(cx - r, cy - r - 10, r * 2, r * 2 + 10, () => useSkill(k), { quiet: true });
  });
}
function drawPlay() {
  const R = run; if (!R) return;
  const P = R.player, wi = curWorld(R), Wd = WORLDS[wi];
  ctx.save();
  const B = R.boss;
  if (!W3D) {
  if (R.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * R.shake, (Math.random() - 0.5) * 14 * R.shake);
  drawBG(wi, R.cam, R.t);
  // 막대 사탕 (뒤)
  for (const e of R.ents) {
    const sx = e.x - R.cam; if (sx < -120 || sx > W + 120) continue;
    if (e.type === 'bar') {
      ctx.save(); rr(sx, -20, e.w, GROUND - 46 + 20, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
      ctx.fillStyle = Wd.spike; for (let y = -40; y < GROUND; y += 34) { ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + e.w, y - 22); ctx.lineTo(sx + e.w, y - 6); ctx.lineTo(sx, y + 16); ctx.closePath(); ctx.fill(); }
      ctx.restore(); rr(sx, -20, e.w, GROUND - 46 + 20, 18); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = '#fff'; rr(sx + e.w / 2 - 16, GROUND - 84, 32, 26, 8); ctx.fill(); ctx.stroke();
      txt('↓', sx + e.w / 2, GROUND - 71, 20, Wd.spike);
    }
  }
  drawGround(R.cam, R.gaps, wi);
  for (const e of R.ents) {
    const sx = e.x - R.cam; if (sx < -120 || sx > W + 120) continue;
    switch (e.type) {
      case 'plat': {
        ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = OL;
        ctx.fillStyle = Wd.near; rr(sx, e.y, e.w, 24, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = Wd.top; rr(sx + 6, e.y + 3, e.w - 12, 8, 4); ctx.fill();
        ctx.restore(); break;
      }
      case 'coin': {
        const sp = Math.cos(R.t * 5 + e.x * 0.05);
        ctx.save(); ctx.translate(sx, e.y + Math.sin(R.t * 4 + e.x) * 3); ctx.scale(Math.max(0.25, Math.abs(sp)), 1);
        drawStar(0, 0, 12, '#ffe066', OL, 2.5); ctx.restore(); break;
      }
      case 'spike': {
        ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.lineJoin = 'round';
        tri(sx, GROUND + 2, sx + 20, GROUND - 34, sx + 40, GROUND + 2, Wd.spike);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx + 12, GROUND - 10); ctx.lineTo(sx + 26, GROUND - 18); ctx.stroke();
        ctx.restore(); break;
      }
      case 'slime': groundShadow(sx, GROUND, 22); drawSlime(sx, GROUND, Wd.slime, e.t); break;
      case 'popper': case 'hopper': case 'flyer': case 'turret': case 'roller': if (e.type !== 'popper' || e.st === 1) ell(sx, enemyY(e), 18, 18, Wd.slime); break;
      case 'gate': ctx.fillStyle = '#3a9bff'; ctx.fillRect(sx, e.low ? GROUND - 30 : GROUND - 64, 26, 24); break;
      case 'heal': drawHeart(sx, e.y + Math.sin(R.t * 4) * 5, 16, '#ff6b8b'); break;
      case 'goal': {
        ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = OL;
        ctx.fillStyle = '#fff'; rr(sx - 5, GROUND - 210, 10, 210, 5); ctx.fill(); ctx.stroke();
        const wv = Math.sin(R.t * 6) * 6;
        ctx.beginPath(); ctx.moveTo(sx + 5, GROUND - 205); ctx.quadraticCurveTo(sx + 45, GROUND - 200 + wv, sx + 85, GROUND - 185); ctx.quadraticCurveTo(sx + 45, GROUND - 165 - wv, sx + 5, GROUND - 160); ctx.closePath();
        ctx.fillStyle = '#a9c8ff'; ctx.fill(); ctx.stroke();
        drawHeart(sx + 38, GROUND - 184, 9, '#ff9ec4', OL, 2);
        drawStar(sx, GROUND - 218, 14, '#ffe066');
        txt('GOAL', sx, GROUND - 240, 20, '#fff', 'center', OL);
        ctx.restore(); break;
      }
    }
  }
  // 보스
  if (B) {
    groundShadow(B.sx, B.y + 120, 85);
    if (!B.dead && B.hp < B.maxHp * 0.5) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(B.t * 8); const rg = ctx.createRadialGradient(B.sx, B.y, 20, B.sx, B.y, 150); rg.addColorStop(0, '#ff4f7a'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(B.sx - 150, B.y - 150, 300, 300); ctx.restore(); }
    if (B.dead) { ctx.save(); ctx.globalAlpha = Math.max(0, 1 - B.deadT / 1.4); ctx.translate(B.sx, B.y); ctx.rotate(B.deadT * 2); drawBoss(B.type, 0, 0, 1, B.t, 0); ctx.restore(); }
    else drawBoss(B.type, B.sx, B.y, 1, B.t, B.hurt);
  }
  for (const b of R.bshots) {
    const sx = b.x - R.cam, col = WORLDS[B ? B.wi : wi].shot;
    if (b.k === 'beam') {
      const x1 = B ? B.sx - 60 : W;
      ctx.save();
      if (b.warn > 0) {
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(R.t * 30); ctx.setLineDash([14, 10]); ctx.lineWidth = 3; ctx.strokeStyle = '#3a9bff';
        ctx.beginPath(); ctx.moveTo(0, b.y); ctx.lineTo(x1, b.y); ctx.stroke(); ctx.setLineDash([]);
        txt('!', PX + 80, b.y - 22, 26, '#3a9bff', 'center', '#fff');
      } else {
        ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = '#3a9bff'; ctx.shadowBlur = 30;
        const lg2 = ctx.createLinearGradient(0, b.y - 14, 0, b.y + 14); lg2.addColorStop(0, 'rgba(0,0,0,0)'); lg2.addColorStop(0.5, '#ffffff'); lg2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = '#3a9bff'; ctx.fillRect(0, b.y - 12, x1, 24); ctx.fillStyle = lg2; ctx.fillRect(0, b.y - 14, x1, 28);
      }
      ctx.restore(); continue;
    }
    ctx.save(); ctx.translate(sx, b.y); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.shadowColor = col; ctx.shadowBlur = 18;
    if (b.k === 'high') { ctx.fillStyle = col; rr(-26, -b.r, 46, b.r * 2, b.r); ctx.fill(); ctx.stroke(); drawStar(-18, 0, 7, '#fff', null); ell(10, -2, 4, 4, OL, false); }
    else { ctx.rotate(b.rot); ell(0, 0, b.r, b.r, col); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.55, 0, 4); ctx.stroke(); }
    ctx.restore();
  }
  // 플레이어 발사체
  ctx.save(); ctx.shadowColor = '#ff6b8b'; ctx.shadowBlur = 16;
  for (const s of R.shots) drawHeart(s.x - R.cam, s.y, 10, '#ff6b8b', OL, 2);
  ctx.restore();
  // 동료 블루 & 별이 (모찌를 따라 달리기)
  const hb = R.hist[8] || { y: P.y, s: false, g: true }, hc = R.hist[16] || hb;
  groundShadow(PX - 112, hc.y, 22); groundShadow(PX - 58, hb.y, 22);
  drawCat(PX - 112, hc.y, 0.66, { running: hc.g && R.failT < 0, phase: R.t * 14 + 2, slide: hc.s });
  drawPuppy(PX - 58, hb.y, 0.7, Object.assign({ running: hb.g && R.failT < 0, phase: R.t * 14 + 1, slide: hb.s, face: R.failT >= 0 ? 'sad' : 'normal' }, BLUE));
  groundShadow(PX, P.y, 26);
  // 모찌
  if (P.dash > 0) for (let i = 1; i <= 3; i++) { ctx.save(); ctx.globalAlpha = 0.25; drawPuppy(PX - i * 22, P.y, 0.78, Object.assign({}, MOCHI)); ctx.restore(); }
  ctx.save();
  if (P.inv > 0 && Math.floor(P.inv * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  const face = R.failT >= 0 ? 'sad' : P.hurtT > 0 ? 'hurt' : (!P.onGround || R.clearT >= 0) ? 'happy' : 'normal';
  drawPuppy(PX, P.y, 0.78, Object.assign({ running: P.onGround && R.failT < 0, phase: R.t * 14, slide: P.slide, face }, MOCHI));
  ctx.restore();
  if (P.shield > 0) {
    ctx.save(); ctx.globalAlpha = 0.4 + 0.3 * Math.sin(R.t * 10); ctx.lineWidth = 5; ctx.strokeStyle = '#8fb8ff';
    ctx.beginPath(); ctx.arc(PX, P.y - 30, 46, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(169,200,255,.2)'; ctx.fill(); ctx.restore();
  }
  } // !W3D
  // 파티클
  for (const p0 of R.parts) {
    let p = p0; if (W3D) { const q = W3D.proj(p0.x, p0.y, R.cam); p = Object.assign({}, p0, { x: q[0], y: q[1] }); }
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.5));
    if (p.kind === 'text') txt(p.text, p.x, p.y, 20, p.col, 'center', OL);
    else if (p.kind === 'star') drawStar(p.x, p.y, p.size, p.col, OL, 2, p.life * 5);
    else if (p.kind === 'rainbow') { ctx.fillStyle = p.col; rr(p.x - 12, p.y - 4, 24, 8, 4); ctx.fill(); }
    else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  drawForeground(wi, R.cam);
  vignette(B && !B.dead ? 0.5 : 0.36);
  ctx.restore();
  // HUD
  for (let i = 0; i < maxHp(); i++) drawHeart(30 + i * 34, 32, 13, i < P.hp ? '#ff6b8b' : '#e9dde3');
  coinBadge(14, 56, R.coins);
  if (R.mode === 'stage') {
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(320, 12, 320, 30, 15); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
    txt(`${R.world + 1}-${R.idx % 3 + 1} ${Wd.name}`, 480, 28, 17, OL);
    if (R.modText) txt(R.modText, 480, B ? 90 : 80, 13, '#fff', 'center', OL);
    if (B) {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(280, 48, 400, 26, 13); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = '#ff6b8b'; rr(284, 52, 392 * (B.hp / B.maxHp), 18, 9); ctx.fill(); ctx.restore();
      txt(Wd.bossName, 480, 62, 14, '#fff', 'center', OL);
    } else {
      const frac = Math.min(1, R.cam / (R.length - PX));
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(330, 50, 300, 14, 7); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = '#ff9ec4'; rr(332, 52, 296 * frac, 10, 5); ctx.fill(); ctx.restore();
      if (R.isBoss) drawBoss(BOSS_TYPES[R.world], 640, 56, 0.17, R.t); else drawStar(640, 56, 10, '#ffe066');
      drawPuppy(332 + 296 * frac, 66, 0.3, Object.assign({}, MOCHI));
    }
  } else {
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(340, 12, 280, 34, 17); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
    const dm = Math.floor(R.cam / 10), rk = rankOf(dm);
    txt(`${dm} m  ·`, 440, 30, 18, OL); txt(rk[1], 530, 30, 18, rk[2], 'center', OL);
    if (B) {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.88)'; rr(280, 52, 400, 24, 12); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = '#ff6b8b'; rr(284, 56, 392 * (B.hp / B.maxHp), 16, 8); ctx.fill(); ctx.restore();
    }
  }
  if (R.banner) {
    const a = Math.min(1, R.banner.t * 3);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(230, 92, 500, 56, 22); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    if (R.banner.sp === '별이') drawCat(266, 146, 0.5, {}); else if (R.banner.sp === '블루') drawPuppy(266, 146, 0.5, Object.assign({ face: 'happy' }, BLUE)); else drawPuppy(266, 146, 0.5, Object.assign({ face: 'happy' }, MOCHI));
    font(18); const ln = wrapText(R.banner.text, 410);
    ln.forEach((l, i) => txt(l, 300, 120 + (i - (ln.length - 1) / 2) * 22, 18, OL, 'left'));
    ctx.restore();
  }
  if (R.clearT >= 0) txt('CLEAR!', 480, 230, 72 + Math.sin(R.clearT * 10) * 3, '#ffe066', 'center', OL);
  if (R.failT >= 0) txt('앗…!', 480, 230, 64, '#fff', 'center', OL);
  if (scene === 'play' && !paused) {
    drawSkillHUD(R);
    btn(900, 12, 46, 46, 'II', () => { paused = true; }, { size: 20, color: '#c9b8ff' });
    if (touchUI) {
      btn(20, 462, 118, 60, '슬라이드', null, { size: 20, color: '#9fd3ff', hold: v => { if (run) run.touchSlide = v; } });
      btn(150, 462, 100, 60, '점프', () => { if (run) run.touchJump = true; }, { size: 20, quiet: true });
    } else if (R.t < 6 && R.idx === 0 && R.mode === 'stage') {
      txt('스페이스/↑ 점프   ↓ 슬라이드   Q 하트   H 설명서', 300, 500, 15, '#fff', 'center', OL);
    }
  }
}
function drawPause() {
  ctx.fillStyle = 'rgba(40,30,50,.5)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = '#fffaf3'; rr(330, 100, 300, 380, 28); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore();
  txt('일시정지', 480, 146, 32, OL);
  btn(380, 394, 200, 52, '설명서', openHelp, { size: 22, color: '#9fd3ff' });
  btn(380, 196, 200, 52, '계속하기', () => { paused = false; }, { size: 22 });
  btn(380, 262, 200, 52, '다시하기', () => { if (run.mode === 'endless') startEndless(); else startStage(run.idx); }, { size: 22, color: '#ffc66b' });
  btn(380, 328, 200, 52, '지도로', () => goMap(run.mode === 'stage' ? run.idx : undefined), { size: 22, color: '#c9b8ff' });
  txt('M: 소리 켜기/끄기 · H: 설명서', 480, 462, 14, '#a08f88');
}
function drawResult() {
  const r = result; if (!r) return;
  ctx.fillStyle = 'rgba(40,30,50,.45)'; ctx.fillRect(0, 0, W, H);
  const k = Math.min(1, sceneT * 4);
  ctx.save(); ctx.translate(480, 270); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.translate(-480, -270);
  ctx.fillStyle = '#fffaf3'; rr(240, 70, 480, 400, 32); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
  let title;
  if (r.mode === 'endless') title = r.newBest ? '최고 기록!' : '별빛 달리기 끝!';
  else if (r.win && r.idx === 14 && r.firstClear) title = '엄마 아빠를 구했어요!';
  else title = r.win ? '스테이지 클리어!' : '아쉬워요…';
  txt(title, 480, 116, 38, r.win || r.newBest ? '#ffe066' : '#fff', 'center', OL);
  drawPuppy(r.win || r.newBest ? 420 : 480, 236, 1.2, Object.assign({ face: r.win || r.newBest ? 'happy' : 'sad' }, MOCHI));
  if (r.win || r.newBest) { drawPuppy(540, 236, 1.1, Object.assign({ flip: true, face: 'happy' }, BLUE)); drawCat(330, 236, 1.0, { face: 'happy' }); }
  let y = 276;
  if (r.mode === 'endless') { const rk = rankOf(r.dist); txt(`달린 거리  ${r.dist} m`, 420, y, 22, OL); txt(rk[1], 580, y, 24, rk[2], 'center', OL); y += 32; }
  txt(`별사탕 +${r.earned}${r.bonus ? `  (보너스 +${r.bonus})` : ''}`, 480, y, 21, OL); y += 30;
  txt(`경험치 +${r.xp}${r.levelUp ? `   레벨 업! Lv.${save.level}` : ''}`, 480, y, 19, r.levelUp ? '#ff6b8b' : '#8a6f66'); y += 28;
  if (!r.win && r.mode === 'stage') txt('상점에서 하트와 공격력을 강화해 보세요!', 480, y, 16, '#a08f88');
  ctx.restore();
  if (sceneT < 0.3) return;
  const toMap = () => goMap(r.mode === 'stage' ? (r.firstClear ? Math.min(save.cleared, 14) : r.idx) : undefined);
  btn(266, 396, 130, 52, '지도', toMap, { size: 22, color: '#c9b8ff' });
  btn(410, 396, 130, 52, '상점', () => { if (r.mode === 'stage') mapSel = r.firstClear ? Math.min(save.cleared, 14) : r.idx; mapWorld = Math.floor(mapSel / 3); upgSlot = r.mode === 'endless' ? 5 : mapWorld; scene = 'shop'; }, { size: 22, color: '#ffc66b' });
  const primary = r.mode === 'endless' ? '다시 달리기' : (r.win && r.idx < 14 ? '다음 ▶' : (r.win ? '완료' : '다시하기'));
  btn(554, 396, 140, 52, primary, resultPrimary, { size: 22 });
}

/* ---------------- 메인 루프 ---------------- */
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.033, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts;
  buttons = [];
  try { update(dt); } catch (e) { console.error(e); }
  if (W3D) {
    try {
      const v = (scene === 'play' || scene === 'result') && run ? { run, wi: curWorld(run), cam: run.cam } : { run: null, wi: backdrop.wi, cam: backdrop.cam };
      W3D.render(v);
    } catch (e) { console.error(e); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (W3D) ctx.clearRect(0, 0, cv.width, cv.height);
  else { ctx.fillStyle = '#2b2233'; ctx.fillRect(0, 0, cv.width, cv.height); }
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  try {
    switch (scene) {
      case 'title': drawTitle(); break;
      case 'story': drawStory(); break;
      case 'map': drawMap(); break;
      case 'play': drawPlay(); if (paused) drawPause(); break;
      case 'shop': drawShop(); break;
      case 'result': drawPlay(); drawResult(); break;
    }
    drawToast();
    if (helpOpen) drawHelp();
  } catch (e) { console.error(e); }
  ctx.restore();
  lastButtons = buttons; justPressed.clear();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
iapInit();
