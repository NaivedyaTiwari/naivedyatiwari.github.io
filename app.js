const TECH = { python: 'Python', mongodb: 'MongoDB', posthog: 'PostHog', googleanalytics: 'GA4', tableau: 'Tableau', langchain: 'LangSmith', postman: 'Postman', selenium: 'Selenium', github: 'GitHub', notion: 'Notion', confluence: 'Confluence', jira: 'Jira', figma: 'Figma', salesforce: 'Salesforce', hubspot: 'HubSpot', zoho: 'Zoho', airtable: 'Airtable' };

document.documentElement.classList.add('js'); // without it, style.css lays the case studies out on the page
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => 1 - (1 - t) ** 3;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement, building = root.classList.contains('build'); // false with reduced motion: the page just shows

// ---------- Content that repeats ----------
const logo = ([file, name], alt) => `<img src="logos/${file}.svg" alt="${alt ? name : ''}" title="${name}" width="40" height="40"`;
$('.logos').innerHTML = Object.entries(TECH).map(t => `<li data-b="i">${logo(t, true)}></li>`).join('');
$('.bars').innerHTML = [38, 52, 44, 60, 35, 72, 58, 80, 66, 90, 74, 97].map(h => `<i style="height:${h}%"></i>`).join('');
$$('.evals td:last-child').forEach((td, i) => td.innerHTML = `<svg viewBox="0 0 60 8" preserveAspectRatio="none"><path d="M0 ${6 - i}L10 ${3 + i % 2} 20 5 30 ${2 + i} 40 4 50 ${1 + i % 3} 60 ${2 + i % 2}"/></svg>`);
const wire = $('#live').cloneNode(true); // the draft is the live screen with its words turned into bars
wire.removeAttribute('id'); wire.classList.add('wire'); $('#live').after(wire);

// ---------- Controls ----------
const tabs = $$('.tabs button'), find = $('.find input'), cards = $$('.cards li');
const filter = () => {
  const kind = tabs.find(b => b.ariaPressed === 'true').textContent, q = find.value.trim().toLowerCase();
  cards.forEach(c => c.classList.toggle('off', (kind !== 'All' && !c.dataset.kind.split(' ').includes(kind)) || !`${$('h3', c).textContent} ${c.dataset.kind}`.toLowerCase().includes(q)));
};
const pick = b => { tabs.forEach(t => t.ariaPressed = t === b); filter(); };
tabs.forEach(b => b.onclick = () => pick(b));
find.oninput = filter;

const range = $('.cmp input'), slide = v => $('.cmp').style.setProperty('--p', range.value = v);
range.oninput = () => slide(range.value);

const logos = $('.logos');
const step = d => logos.scrollTo({ left: d > 0 && logos.scrollLeft + logos.clientWidth > logos.scrollWidth - 8 ? 0 : logos.scrollLeft + d * logos.clientWidth / 4, behavior: 'smooth' });
$('#prev').onclick = () => step(-1); $('#nxt').onclick = () => step(1);
$('#pause').onclick = e => e.target.ariaPressed = e.target.ariaPressed !== 'true';
$('#all').onclick = e => e.currentTarget.ariaExpanded = logos.classList.toggle('all');
setInterval(() => { if (building && $('#pause').ariaPressed !== 'true' && !logos.matches(':hover, :focus') && !pending.some(el => logos.contains(el))) step(1); }, 2600);

const topOf = s => $(s).getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle($(s)).scrollMarginTop);
document.addEventListener('click', e => { // in-page links glide
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault(); stopTour(); $('dialog[open]')?.close();
  if ($(a.hash).matches('dialog')) return openCase(a.hash);
  glide(a.hash === '#top' ? 0 : topOf(a.hash));
});
const openCase = id => { const d = $(id); d.showModal(); d.scrollTop = 0; history.replaceState(null, '', id); };
$$('dialog').forEach(d => {
  d.onclose = () => $('dialog[open]') || history.replaceState(null, '', '#work'); // unless the next one is already open
  d.onclick = e => { if (e.target === d) d.close(); }; // a click outside closes it
});
if (/^#c\d$/.test(location.hash)) openCase(location.hash);
$('#copy').onclick = async e => { try { await navigator.clipboard.writeText('naivedya22@gmail.com'); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Select it'; } };
const nav = $$('.bar nav a'), marks = nav.map(a => $(a.dataset.from || a.hash));
const where = () => { const i = marks.findLastIndex(m => m.getBoundingClientRect().top < innerHeight * .45); nav.forEach((a, k) => a.classList.toggle('at', k === i)); };
addEventListener('scroll', where, { passive: true }); where();

let gliding = 0;
function glide(to, ms = 900) {
  const from = scrollY, t0 = performance.now(), id = ++gliding;
  to = Math.min(to, root.scrollHeight - innerHeight);
  if (!building) return scrollTo(0, to);
  return new Promise(done => (function go(t) {
    if (id !== gliding) return done();
    const k = clamp((t - t0) / ms, 0, 1); scrollTo(0, from + (to - from) * (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2));
    k < 1 ? requestAnimationFrame(go) : done();
  })(t0));
}

// ---------- The cursors ----------
// Each layer waits hidden. A free cursor drags out its box (with a size label), then types, pastes or copies the real thing into it.
const cv = $('#agents'), cx = cv.getContext('2d'), COLORS = ['#9ff0d0', '#f7a8d8', '#ffe08a', '#c3b4ff', '#9fd4ff', '#d9f27e', '#ffc09f'];
const layers = $$('[data-b]'), sections = $$('main > section'), CREW = [18, 22, 22, 24, 24, 26, 26, 28, 29]; // cursors at work, by section
const LOGO = new Path2D('M8 25V7h5l6 10V7h5v18h-5l-6-10v10z');
let W, H, small, pending = [], agents = [], ghosts = [], guides = [], mouse = { x: -999, y: -999 }, intro, born, doneAt, speed = 1, last = 0, scan = 0;

const size = () => { const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; small = W < 860; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
const show = el => { el.classList.add('on'); el.classList.remove('raw'); };
const spawn = (x, y) => agents.push({ x, y, c: COLORS[agents.length % 7], a: rnd(0, 6.3), tx: x, ty: y, wait: 0 });

function reset() {
  agents.forEach(a => a.job && finish(a));
  layers.forEach(el => el.classList.remove('on', 'raw'));
  pending = [...layers]; agents = []; ghosts = []; guides = []; intro = 1.1; doneAt = 0; born = performance.now();
  for (let i = 0, n = small ? 9 : 18; i < n; i++) { const a = i / n * 6.28, r = rnd(70, 130); spawn(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); }
}

// Typing: the text stays in the page; the part not typed yet is only hidden, so nothing reflows
function typist(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), parts = [];
  while (w.nextNode()) if (w.currentNode.data.trim()) parts.push({ n: w.currentNode, s: w.currentNode.data });
  let total = 0;
  parts.forEach(p => { p.at = total; total += p.s.length; p.r = document.createElement('span'); p.r.className = 'rest'; p.r.textContent = p.s; p.n.data = ''; p.n.after(p.r); });
  return {
    total,
    to(k) {
      let caret;
      parts.forEach(p => { const i = clamp(Math.round(k * total) - p.at, 0, p.s.length); p.n.data = p.s.slice(0, i); p.r.textContent = p.s.slice(i); if (i < p.s.length && !caret) caret = p.r.getClientRects()[0]; });
      return caret;
    },
    end() { parts.forEach(p => { p.n.data = p.s; p.r.remove(); }); }
  };
}

function start(a, el) {
  const kind = el.dataset.b, src = kind === 'c' && el.parentElement.firstElementChild;
  if (src && $('[data-b]:not(.on)', src)) return false; // the original isn't finished yet
  const r = el.getBoundingClientRect(), s = src && src.getBoundingClientRect();
  const gx = s ? s.left + s.width * .4 : r.left, gy = s ? s.top + s.height / 2 : r.top;
  a.job = { el, kind, src, ph: 'go', t: 0, x0: a.x, y0: a.y, d: clamp(Math.hypot(gx - a.x, gy - a.y) / 1900, .16, .42) };
  return true;
}
function finish(a) {
  const j = a.job; j.type?.end(); j.copy?.remove(); show(j.el); ghosts.push({ el: j.el, t: 1 });
  a.job = null; a.wait = rnd(.05, .3); a.tx = a.x + rnd(-120, 120); a.ty = a.y + rnd(-80, 80);
}

function work(a, dt) {
  const j = a.job, r = j.el.getBoundingClientRect(), s = j.src && j.src.getBoundingClientRect();
  if (r.bottom < -80 || !r.width) return finish(a); // scrolled past: no need to act it out
  j.t += dt;
  const k = clamp(j.t / j.d, 0, 1), e = ease(k), next = (ph, d) => { j.ph = ph; j.t = 0; j.d = d; };
  if (j.ph === 'go') {
    const gx = s ? s.left + s.width * .4 : r.left, gy = s ? s.top + s.height / 2 : r.top, bow = Math.sin(k * Math.PI) * 26;
    a.x = j.x0 + (gx - j.x0) * e + bow; a.y = j.y0 + (gy - j.y0) * e - bow;
    if (k < 1) return;
    if (!s) return next('draw', j.kind === 'l' ? .16 : clamp(Math.sqrt(r.width * r.height) / 1500, .16, .4));
    j.copy = j.src.cloneNode(true); j.copy.inert = true; j.copy.className += ' copy';
    j.copy.style.cssText = `left:${s.left}px;top:${s.top}px;width:${s.width}px;height:${s.height}px`;
    j.src.parentElement.append(j.copy); next('drag', .42);
  } else if (j.ph === 'drag') {
    const x = s.left + (r.left - s.left) * e, y = s.top + (r.top - s.top) * e;
    j.copy.style.left = x + 'px'; j.copy.style.top = y + 'px'; a.x = x + r.width * .4; a.y = y + r.height / 2;
    box(x, y, r.width, r.height, 1, 0, true);
    if (k === 1) finish(a);
  } else if (j.ph === 'draw') {
    a.x = r.left + r.width * e; a.y = r.top + r.height * e;
    box(r.left, r.top, r.width * e, r.height * e, 1, 0, true);
    if (k === 1) next('hold', j.kind === 'l' ? .05 : rnd(.08, .3));
  } else if (j.ph === 'hold') {
    box(r.left, r.top, r.width, r.height, 1, .13, true);
    if (k < 1) return;
    if (j.kind === 't') j.type = typist(j.el);
    j.el.classList.add('on'); j.el.classList.toggle('raw', j.kind === 'i'); // images land in grey first
    next('fill', j.type ? clamp(j.type.total / 85, .16, .95) : j.kind === 'i' && r.width > 200 ? .75 : .13);
  } else {
    box(r.left, r.top, r.width, r.height, 1, 0, false);
    const c = j.type?.to(k);
    if (c) { a.x = c.left; a.y = c.top + c.height / 2; cx.fillStyle = '#fff'; cx.fillRect(c.left, c.top, 1.5, c.height); }
    if (k === 1) { if (r.width > 280 && r.height > 150 && !small) guides.push({ el: j.el, t: 1 }); finish(a); }
  }
}

function box(x, y, w, h, alpha, fill, label) {
  cx.globalAlpha = alpha; cx.strokeStyle = '#59b0ff'; cx.lineWidth = 1;
  if (fill) { cx.fillStyle = `rgba(255,255,255,${fill})`; cx.fillRect(x, y, w, h); }
  cx.strokeRect(x + .5, y + .5, w, h);
  if (label) {
    cx.fillStyle = '#fff'; for (const p of [x, x + w]) for (const q of [y, y + h]) cx.fillRect(p - 2, q - 2, 5, 5);
    cx.font = '600 10px Manrope, sans-serif';
    const s = `${Math.round(w)} × ${Math.round(h)}`, tw = cx.measureText(s).width + 10, lx = x + w / 2 - tw / 2;
    cx.fillStyle = '#1c8bf0'; cx.beginPath(); cx.roundRect(lx, y + h + 6, tw, 16, 2); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(s, lx + 5, y + h + 18);
  }
  cx.globalAlpha = 1;
}
const line = (...pts) => { cx.beginPath(); for (let i = 0; i < pts.length; i += 4) { cx.moveTo(pts[i], pts[i + 1]); cx.lineTo(pts[i + 2], pts[i + 3]); } cx.stroke(); };
function pointer(a) {
  const j = a.job;
  cx.save(); cx.translate(a.x, a.y); cx.globalAlpha = a.fade ?? 1; cx.strokeStyle = '#fff'; cx.lineWidth = 1.5;
  if (j?.ph === 'draw') line(-6, 0, 6, 0, 0, -6, 0, 6);
  else if (j?.type) line(1, 2, 7, 2, 4, 2, 4, 14, 1, 14, 7, 14);
  else {
    cx.fillStyle = a.c; cx.strokeStyle = '#141213'; cx.lineWidth = 1.2; cx.lineJoin = 'round';
    cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(13, 5); cx.lineTo(7.2, 7.2); cx.lineTo(4.6, 13); cx.closePath(); cx.fill(); cx.stroke();
    if (j?.ph === 'drag') { cx.beginPath(); cx.roundRect(10, 12, 12, 12, 3); cx.fill(); line(13, 18, 19, 18, 16, 15, 16, 21); } // the "copying" badge
  }
  cx.restore();
}

function idle(a, i, dt, now) {
  if (doneAt) { // finished: one lap in single file, then home to the control bar
    const t = (now - doneAt) / 1000 - i * .07, u = clamp(t / 6.5, 0, 1), m = ease(clamp((u - .72) / .28, 0, 1)), home = $('.crew').getBoundingClientRect();
    const px = W * (.08 + .8 * u), py = H * (.34 + .2 * Math.sin(u * 9.5)), f = 1 - Math.exp(-dt * 9);
    a.x += (px + (home.left + home.width / 2 - px) * m - a.x) * f; a.y += (py + (home.top + 8 - py) * m - a.y) * f;
    a.fade = clamp((7.4 - t) / .6, 0, 1); return;
  }
  a.a += dt;
  if (Math.hypot(a.tx - a.x, a.ty - a.y) < 14) { a.tx = rnd(W * .04, W * .96); a.ty = rnd(90, H - 70); a.v = rnd(.35, .9); }
  const f = 1 - Math.exp(-dt * (a.v || .6)), dx = a.x - mouse.x, dy = a.y - mouse.y, m = Math.hypot(dx, dy) || 1;
  a.x += (a.tx - a.x) * f + Math.sin(a.a * 1.7 + i) * .35; a.y += (a.ty - a.y) * f + Math.cos(a.a * 1.3 + i) * .35;
  if (m < 90) { a.x += dx / m * (90 - m) * .08; a.y += dy / m * (90 - m) * .08; } // they step aside for the visitor's mouse
}

// Hand out work: layers on screen, in page order. Anything already scrolled past just appears.
function assign() {
  const free = agents.filter(a => !a.job && a.wait <= 0), far = (a, r) => Math.hypot(a.x - r.left, a.y - r.top);
  pending = pending.filter(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.left > W || el.classList.contains('on')) { show(el); return false; }
    if (r.top > H * .96 || !free.length) return true;
    const a = free.reduce((best, b) => far(b, r) < far(best, r) ? b : best);
    if (!start(a, el)) return true;
    free.splice(free.indexOf(a), 1); return false;
  });
  const at = sections.findLastIndex(s => s.getBoundingClientRect().top < H * .6);
  if (agents.length < Math.round(CREW[Math.max(at, 0)] * (small ? .5 : 1))) { const h = $('.crew').getBoundingClientRect(); spawn(h.left + 20, h.top); }
}

let said = '';
const say = s => { if (s !== said) $('#say').innerHTML = said = s; };
function frame(now) {
  const real = Math.min((now - last) / 1000, .05) || 0, dt = real * speed; last = now; cx.clearRect(0, 0, W, H);
  if (intro > 0) {
    intro -= dt;
    cx.save(); cx.globalAlpha = clamp(intro * 5, 0, 1); cx.translate(W / 2 - 27, H / 2 - 27); cx.scale(1.69, 1.69);
    cx.fillStyle = '#000'; cx.beginPath(); cx.roundRect(0, 0, 32, 32, 7); cx.fill(); cx.fillStyle = '#f1281f'; cx.fill(LOGO); cx.restore();
    agents.forEach((a, i) => { a.a += dt; a.x += Math.cos(a.a * 3 + i) * .7; a.y += Math.sin(a.a * 2.6 + i) * .7; });
    $('progress').value = 1 - intro / 1.1; say('Scanning the page…');
  } else {
    if ((scan -= real) < 0 && pending.length) { scan = .06; assign(); }
    const queue = pending.filter(el => el.getBoundingClientRect().top < H).length;
    const rate = dt * (1 + clamp(queue / 30, 0, 1.2)); // a long queue works faster, so nobody waits for the page
    agents.forEach((a, i) => { if (a.job) work(a, rate); else { a.wait -= dt; idle(a, i, dt, now); } });
    const busy = agents.filter(a => a.job).length, n = layers.length - pending.length - busy;
    if (n === layers.length && !doneAt) doneAt = now;
    $('.hud').classList.toggle('done', doneAt && now - doneAt > 9000); // phones only: stop covering the page
    $('progress').value = n / layers.length;
    say(doneAt ? `Built by <b>${agents.length} agents</b> in <b>${((doneAt - born) / 1000).toFixed(1)} s</b>` : `<b>${agents.length} agents</b>&ensp;<b>${n}</b> / ${layers.length} layers`);
  }
  ghosts = ghosts.filter(g => { if ((g.t -= dt * 4) <= 0) return false; const r = g.el.getBoundingClientRect(); box(r.left, r.top, r.width, r.height, g.t, 0, false); return true; });
  guides = guides.filter(g => { // pink alignment lines after a big piece lands
    if ((g.t -= dt * 1.8) <= 0) return false;
    const r = g.el.getBoundingClientRect(); cx.globalAlpha = Math.min(1, g.t * 2); cx.fillStyle = '#e8308c';
    cx.fillRect(r.left, r.top - 70, 1, r.height + 140); cx.fillRect(r.left - 90, r.top, r.width + 180, 1); cx.globalAlpha = 1; return true;
  });
  agents.forEach(pointer);
  requestAnimationFrame(frame);
}

// ---------- Tour: scrolls the page by itself, waiting for each part to be built ----------
let touring = 0;
const quiet = async id => { do await sleep(150); while (id === touring && (intro > 0 || agents.some(a => a.job) || pending.some(el => el.getBoundingClientRect().top < H * .96))); };
const stopTour = () => { if (!touring) return; touring = 0; gliding++; $('#tour').ariaPressed = false; $('#tour').textContent = 'Tour'; };
async function tour() {
  const id = touring = performance.now(), on = () => id === touring, hold = ms => sleep(ms / speed);
  $('#tour').ariaPressed = true; $('#tour').textContent = 'On tour';
  const filterDemo = async () => { for (const i of [1, 0]) { if (!on()) return; pick(tabs[i]); await hold(900); } };
  const slideDemo = async () => { const path = [42, 12, 84, 42]; for (let s = 1; s < 4; s++) for (let k = 0; k <= 1; k += .02) { if (!on()) return; slide(path[s - 1] + (path[s] - path[s - 1]) * k * k * (3 - 2 * k)); await hold(16); } };
  const stops = [[() => 0], [() => topOf('#work'), filterDemo], [() => topOf('#toolkit')], [() => topOf('#autonomous'), slideDemo], [() => topOf('.built')], [() => topOf('.caps') - H * .4], [() => topOf('#background') + (small ? 0 : 70)], [() => topOf('.trio') - 80], [() => topOf('#team')], [() => topOf('#experience')], [() => topOf('#contact')], [() => root.scrollHeight]];
  for (const [y, act] of stops) {
    if (!on()) return;
    await glide(y(), 1000 / speed); await quiet(id); await hold(700); if (on()) await act?.();
  }
  if (on()) stopTour();
}
$('#tour').onclick = () => touring ? stopTour() : tour();
['wheel', 'touchmove'].forEach(t => addEventListener(t, () => { stopTour(); gliding++; }, { passive: true })); // the visitor takes over
addEventListener('keydown', e => { if (!e.target.closest('.hud, dialog')) { stopTour(); gliding++; } });
$('#speed').onclick = e => e.target.textContent = `${speed = speed === 1 ? 2 : speed === 2 ? .5 : 1}×`;
$$('[data-restart]').forEach(b => b.onclick = () => { stopTour(); gliding++; scrollTo(0, 0); reset(); });

addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
addEventListener('focusin', e => { if (building) [...$$('[data-b]', e.target), e.target.closest('[data-b]')].forEach(el => el && show(el)); }); // keyboard users never land on something hidden

if (building) {
  size(); addEventListener('resize', size);
  Promise.race([document.fonts.ready, sleep(1500)]).then(() => { reset(); requestAnimationFrame(frame); });
}
