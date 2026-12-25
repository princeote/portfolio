// The first screen, the ALS charts, the trailer, a phone cord, photos you can open, a résumé that answers the question you came with, and a menu that knows where you are.
(() => {
 const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, between = (v, a, b) => Math.max(a, Math.min(b, v))
 // On a phone the whole line can be dragged, wherever a finger lands on it. Up and down still scrolls the page, and a tap jumps there.
 const slide = (bar, pad) => {
  const box = bar.parentElement; let x0 = null, going = false
  const set = e => { const r = box.getBoundingClientRect(), v = Math.round(+bar.min + between((e.clientX - r.left - pad) / (r.width - pad * 2), 0, 1) * (bar.max - bar.min)); if (v !== +bar.value) { bar.value = v; bar.dispatchEvent(new Event('input')) } }
  box.addEventListener('pointerdown', e => { if (e.target === bar) return; x0 = e.clientX; going = false; box.setPointerCapture(e.pointerId) })
  box.addEventListener('pointermove', e => { if (x0 === null) return; going ||= Math.abs(e.clientX - x0) > 3; if (going) set(e) })
  box.addEventListener('pointerup', e => { if (x0 !== null && !going) set(e); x0 = null }); box.addEventListener('pointercancel', () => { x0 = null })
 }
 // ───────── The toy molecule. 24 beads on springs, jostled by heat. Some beads like each other, so left alone the chain folds up.
 // Three times, something takes hold of its two ends and pulls.
 const N = 24, FRAMES = 600, LO = 1.2, HI = 8.1, sticky = i => i % 4 < 2
 function world(seed) {
  /*sim*/
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd())
  const p = new Float64Array(N * 3), v = new Float64Array(N * 3), F = new Float64Array(N * 3), dt = .015, frames = [], size = []
  for (let i = 0; i < N; i++) { p[i * 3] = (i - N / 2) * .5; p[i * 3 + 1] = Math.sin(i * .9) * .9; p[i * 3 + 2] = Math.cos(i * 1.1) * .9 }
  const pull = f => { const k = (f + 20) % 200; return k > 60 && k < 112 ? 13 : 0 }
  function step() {
   const f = frames.length, heat = .42, kick = Math.sqrt(2 * .9 * heat * dt), tug = pull(f)
   for (let s = 0; s < 24; s++) {
    F.fill(0)
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
     const a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2]; let r = Math.sqrt(x * x + y * y + z * z), m = 0
     if (j > i + 2 && r > 3.1) continue
     r = Math.max(.35, r)
     if (j === i + 1) m = 60 * (r - 1); else { if (r < 1.05) m -= 34 * (1.05 - r); else if (j > i + 3 && sticky(i) && sticky(j)) m += 2.2 * Math.exp(-((r - 1.25) ** 2) / .7); if (j === i + 2) m += 5 * (r - 1.72) }
     const q = m / r; F[a] += q * x; F[a + 1] += q * y; F[a + 2] += q * z; F[b] -= q * x; F[b + 1] -= q * y; F[b + 2] -= q * z
    }
    if (tug) { const e = (N - 1) * 3, x = p[e] - p[0], y = p[e + 1] - p[1], z = p[e + 2] - p[2], q = tug / (Math.sqrt(x * x + y * y + z * z) || 1); F[0] -= q * x; F[1] -= q * y; F[2] -= q * z; F[e] += q * x; F[e + 1] += q * y; F[e + 2] += q * z }
    for (let k = 0; k < N * 3; k++) { v[k] += F[k] * dt - .9 * v[k] * dt + kick * gauss(); v[k] = Math.max(-9, Math.min(9, v[k])); p[k] += v[k] * dt }
   }
   const c = [0, 0, 0], out = new Float32Array(N * 3); for (let k = 0; k < N * 3; k++) c[k % 3] += p[k] / N
   let g = 0; for (let k = 0; k < N * 3; k++) { out[k] = p[k] - c[k % 3]; g += out[k] ** 2 } frames.push(out); size.push(Math.sqrt(g / N))
  }
  /*end*/
  return { frames, size, step }
 }
 // One moment drives three things: the molecule, the point on the line, and how wide each letter of the name is.
 const stage = $('#chain'), bar = $('#scrub'), when = $('#when'), button = $('#play')
 if (stage && stage.getContext) {
  const { frames, size, step } = world(111), c = stage.getContext('2d'), REST = 492, SPEED = 52, deep = () => stage.parentElement.querySelector('.trace').offsetHeight
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  // Turn every moment so the two ends that get pulled lie along the line, first bead on the left.
  const aims = [], reach = []
  function aim() {
   for (let f = aims.length; f < frames.length; f++) {
    const A = frames[f], e = (N - 1) * 3, d = [A[e] - A[0], A[e + 1] - A[1], A[e + 2] - A[2]], long = Math.hypot(...d), t = unit(d); let [u, v] = aims[f - 1] || [t, [.3, 1, .2]]
    const k = .015 + .2 * between((long - 5) / 11, 0, 1), back = dot(t, u) < -.95; u = unit(u.map((x, i) => x + (t[i] + (back ? v[i] * .5 : 0) - x) * k)); const p = dot(u, v); v = unit(v.map((x, i) => x - u[i] * p)); const w = cross(u, v); aims.push([u, v, w])
    let x = 0, r = 0; for (let i = 0; i < N; i++) { const q = [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]]; x = Math.max(x, Math.abs(dot(q, u))); r = Math.max(r, Math.hypot(dot(q, v), dot(q, w))) } reach.push([x, r])
   }
  }
  // How far back to stand, averaged over a few moments so it glides.
  function room(at) { let x = 0, r = 0, n = 0; const f = Math.round(at); for (let i = Math.max(0, f - 9); i <= Math.min(reach.length - 1, f + 9); i++) { x += reach[i][0]; r = Math.max(r, reach[i][1]); n++ } return [x / n, r] }
  let at = 0, turn = 0, W = 1, H = 1, T = 100, all = false, playing = false, seen = true, last = 0, asked = 0, touched = false
  const now = () => { const a = Math.min(frames.length - 1, Math.floor(at)), t = at - Math.floor(at), A = frames[a], B = frames[Math.min(frames.length - 1, a + 1)], [u, v, w] = aims[a]; return Array.from({ length: N }, (_, i) => { const q = [0, 1, 2].map(k => A[i * 3 + k] + (B[i * 3 + k] - A[i * 3 + k]) * t); return [dot(q, u), dot(q, v), dot(q, w)] }) }
  const X = i => i / (FRAMES - 1) * W, value = i => { const k = between(Math.round(i), 1, Math.max(1, size.length - 2)); return size.length < 3 ? size[0] : (size[k - 1] + size[k] + size[k + 1]) / 3 }, Y = v => H - T + 24 + (1 - between((v - LO) / (HI - LO), 0, 1)) * (T - 48)
  // Colours come from the stylesheet, so they only live in one place.
  const tone = k => getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim(), FIELD = tone('field'), ON = tone('on'), PAINT = [[tone('pearl'), tone('pearl-low')], [tone('bead'), tone('bead-low'), tone('bead-high')]]
  function draw() {
   if (H < T + 40) return // not laid out yet
   const pts = now(), [rx, ry] = room(at), top = H - T, z = Math.min(W * .47 / (rx + .9), top * .5 / (ry * 1.06 + .62), Math.max(W / 25, top / 7)), wide = (rx + .9) * z, cx = between(X(at), Math.min(W / 2, wide), Math.max(W / 2, W - wide)), cy = top * .53, s = Math.sin(.5 + at * .012 + turn), q = Math.cos(.5 + at * .012 + turn)
   c.clearRect(0, 0, W, H)
   // The line, and where we are on it
   c.lineJoin = c.lineCap = 'round'; const n = size.length - 1, trail = (a, b) => { c.beginPath(); for (let i = Math.floor(a); i <= Math.min(n, Math.ceil(b)); i++) i === Math.floor(a) ? c.moveTo(X(i), Y(value(i))) : c.lineTo(X(i), Y(value(i))); c.stroke() }
   c.lineWidth = 3; c.strokeStyle = ON; if (all) { c.globalAlpha = .3; trail(at, n); c.globalAlpha = 1 } trail(0, at)
   const px = X(at), py = Y(value(at)); c.lineWidth = 2; c.setLineDash([.1, 7]); c.beginPath(); c.moveTo(px, py - 16); c.lineTo(px, cy); c.stroke(); c.setLineDash([])
   c.fillStyle = FIELD; c.beginPath(); c.arc(px, py, 14, 0, 6.2832); c.fill(); c.fillStyle = ON; c.beginPath(); c.arc(px, py, 9, 0, 6.2832); c.fill()
   // The molecule, back to front
   const balls = pts.map(([x, a, b], i) => { const d = a * s + b * q, k = 30 / (30 - d); return { i, d, x: cx + x * z * k, y: cy - (a * q - b * s) * z * k, r: z * .56 * k } })
   for (const o of [...balls.map(p => ({ d: p.d, p })), ...balls.slice(1).map((p, i) => ({ d: (p.d + balls[i].d) / 2 - .3, a: balls[i], b: p }))].sort((a, b) => a.d - b.d)) {
    if (o.a) { c.strokeStyle = ON; c.lineWidth = o.a.r * .4; c.beginPath(); c.moveTo(o.a.x, o.a.y); c.lineTo(o.b.x, o.b.y); c.stroke(); continue }
    const { x, y, r, i } = o.p, [body, shade, shine] = PAINT[+sticky(i)]
    c.fillStyle = shade; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill()
    c.fillStyle = body; c.beginPath(); c.ellipse(x - r * .1, y - r * .12, r * .87, r * .85, -.7, 0, 6.2832); c.fill()
    if (sticky(i)) { c.fillStyle = shine; c.beginPath(); c.ellipse(x - r * .38, y - r * .42, r * .24, r * .15, -.75, 0, 6.2832); c.fill() }
   }
   spell(pts)
  }
  // Each letter sits over its own stretch of the chain, and is as wide as that stretch is long.
  // Letters move with transforms once the typeface is here, so the page around them is never laid out again.
  const name = $('#name'), row = name.lastElementChild, letters = [], WIDE = [62, 75, 87, 100, 112, 125], room4 = {}, narrow = matchMedia('(max-width:700px)'); let em = 0, live = false, eased = 0
  name.querySelectorAll('b').forEach((b, line) => b.replaceChildren(...[...b.textContent].map(ch => { const el = Object.assign(document.createElement('i'), { textContent: ch }); letters.push({ el, ch, line, w: 125, x: 0 }); return el })))
  function measure() {
   const box = document.createElement('div'), all = ['\u00a0', ...new Set(letters.map(l => l.ch))]; box.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:200px'
   box.innerHTML = all.map(ch => WIDE.map(w => `<i style="display:inline-block;font-stretch:${w}%">${ch}</i>`).join('')).join(''); name.append(box); const got = [...box.children].map(e => e.getBoundingClientRect().width / 200); all.forEach((ch, i) => { room4[ch] = got.slice(i * WIDE.length, (i + 1) * WIDE.length) }); box.remove()
  }
  const advance = (ch, w) => { const k = Math.max(0, WIDE.findIndex(v => v >= w) - 1), t = (w - WIDE[k]) / (WIDE[k + 1] - WIDE[k]); return room4[ch][k] + (room4[ch][k + 1] - room4[ch][k]) * t }
  function spell(pts) {
   if (!live) return
   let x = 0, line = 0
   letters.forEach((l, i) => {
    const j = i / (letters.length - 1) * (N - 1), a = Math.max(0, Math.round(j) - 3), b = Math.min(N - 1, Math.round(j) + 3), long = Math.hypot(...[0, 1, 2].map(k => pts[b][k] - pts[a][k])) / (b - a), w = Math.round(125 + (62 + 63 * between((long - .3) / .5, 0, 1) - 125) * eased)
    if (l.line !== line) { line = l.line; x = narrow.matches ? 0 : x + advance('\u00a0', w) * em }
    if (l.w !== w) l.el.style.fontStretch = (l.w = w) + '%'
    const at = `translate(${x.toFixed(1)}px,${narrow.matches ? line * .93 * em : 0}px)`; if (l.at !== at) l.el.style.transform = l.at = at
    x += advance(l.ch, w) * em
   })
  }
  const fit = () => { const r = stage.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width) return; stage.width = r.width * k; stage.height = r.height * k; c.setTransform(k, 0, 0, k, 0, 0); W = r.width; H = r.height; T = deep(); em = parseFloat(getComputedStyle(name).fontSize); draw() }
  const say = () => { const v = (value(at) - LO) / (HI - LO), s = v < .22 ? 'Folded up tight.' : v < .55 ? 'Partway there.' : 'Stretched right out.'; if (touched) when.textContent = s; bar.setAttribute('aria-valuetext', `Moment ${Math.round(at) + 1} of ${FRAMES}. ${s}`) }
  const show = () => { bar.value = Math.round(at); say(); draw() }, work = ms => { const t = performance.now(); while (frames.length < FRAMES && performance.now() - t < ms) step(); aim() }
  const wake = () => { if (!asked) asked = requestAnimationFrame(tick) }, set = on => { playing = on; button.textContent = on ? 'Pause' : 'Play'; last = 0; if (on) wake() }
  // It plays through once, stops with everything stretched out, and waits for you.
  let end = REST
  const tick = t => { asked = 0; const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; if (frames.length < FRAMES) work(4); if (playing && seen && !document.hidden) { at = Math.min(end, frames.length - 2, at + dt * SPEED); eased = Math.min(1, eased + dt * 2.5); if (at >= end) { all = true; end = FRAMES - 2; set(false) } show() } if (frames.length < FRAMES || playing && seen) wake() }
  const finish = i => { while (frames.length < FRAMES && frames.length <= i + 1) step(); aim(); all = true }
  bar.max = FRAMES - 1; slide(bar, 0); step(); step(); step(); aim()
  bar.addEventListener('input', () => { touched = true; if (playing) set(false); finish(+bar.value); end = FRAMES - 2; eased = 1; at = +bar.value; say(); draw() })
  button.addEventListener('click', () => { if (playing) return set(false); if (at >= FRAMES - 2) at = 0; all = true; end = FRAMES - 2; set(true) })
  // Drag the molecule itself to turn it over.
  let grip = null; stage.addEventListener('pointerdown', e => { grip = e.clientY + e.clientX * .5; stage.setPointerCapture(e.pointerId) }); stage.addEventListener('pointermove', e => { if (grip === null) return; const g = e.clientY + e.clientX * .5; turn += (g - grip) * .012; grip = g; if (!playing) draw() }); for (const k of ['pointerup', 'pointercancel']) stage.addEventListener(k, () => { grip = null })
  new IntersectionObserver(l => { seen = l[0].isIntersecting; if (seen && playing) { last = 0; wake() } }).observe(stage)
  new ResizeObserver(fit).observe(stage); button.hidden = false
  const begin = () => { if (still) { eased = 1; const get = () => { work(14); if (frames.length < FRAMES) return setTimeout(get, 0); all = true; at = REST; end = FRAMES - 2; button.textContent = 'Play'; show() }; get() } else set(true) }
  // Wait for the typeface, but never for long.
  Promise.race([document.fonts.load('800 100px Archivo', 'P').then(f => { if (f.length) { measure(); em = parseFloat(getComputedStyle(name).fontSize); name.classList.add('live'); live = true; spell(now()) } }), new Promise(r => setTimeout(r, 3000))]).catch(() => {}).then(begin)
  window.molecule = { get at() { return at }, get ready() { return frames.length === FRAMES }, get playing() { return playing }, frames: FRAMES, rest: REST }
 }

 // ───────── The ALS study. Every number comes from the public result tables, by way of als.js.
 const A = window.ALS, NS = 'http://www.w3.org/2000/svg'
 const make = (tag, to, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; to.append(e); return e }
 const tipFor = box => { const t = document.createElement('div'); t.className = 'tip'; t.setAttribute('role', 'status'); box.append(t); return { hide: () => t.classList.remove('show'), show: (x, y, head, ...lines) => { t.replaceChildren(Object.assign(document.createElement('b'), { textContent: head }), ...lines.filter(Boolean).map(s => Object.assign(document.createElement('span'), { textContent: s }))); const w = Math.min(264, t.offsetWidth), W = box.clientWidth; t.style.transform = `translate(${Math.max(0, Math.min(W - w, x + 16 + w > W ? x - 16 - w : x + 16))}px,${Math.max(0, y - t.offsetHeight - 10)}px)`; t.classList.add('show') } } }
 const place = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th')
 for (const g of document.querySelectorAll('.folk [data-n]')) { const r = document.createElement('div'); r.className = 'row'; r.style.setProperty('--n', g.dataset.n); r.innerHTML = '<i></i>'.repeat(+g.dataset.n); g.append(r) }
 const charts = () => {
  const all = A.all.map(([name, d, p, short, rank, rho, q]) => ({ name, d, p, up: -Math.log10(p), short, rank, rho, q })), found = all.filter(o => o.rank).sort((a, b) => a.rank - b.rank), ODDS = [2, 5, 10, 20, 50, 100]
  // The big plot
  const at = $('#volcano'); at.replaceChildren(); const svg = make('svg', at, { tabindex: 0, role: 'application', 'aria-label': 'Every protein as a dot. Use the arrow keys to go through the ones that make it.' }), tip = tipFor(at), dBar = $('#dBar'), pBar = $('#pBar'), M = { l: 62, r: 10, t: 14, b: 54 }
  let W2 = 0, H2 = 0, x = v => v, y = v => v, on = null, pass = [], held = 0
  // The first time you reach it, all 793 start in one line and rise to where they belong.
  let lift = still ? 1 : 0, rising = 0
  const rise = t => { rising ||= t; const s = (t - rising) / 1100; lift = Math.min(1, s); for (const o of dots) { const k = between(s * 1.5 - Math.abs(o.d) * .4, 0, 1); o.el.setAttribute('cy', y(o.up * (1 - (1 - k) ** 3))) } if (s < 1.05) requestAnimationFrame(rise); else { lift = 1; place793() } }
  const place793 = () => { names.style.opacity = lift < 1 ? 0 : 1; for (const o of dots) o.el.setAttribute('cy', lift < 1 ? y(0) : o.y) }
  const dots = [], back = make('g', svg), limits = make('g', svg), marks = make('g', svg), names = make('g', svg)
  for (const o of [...all].sort((a, b) => (a.rank ? 1 : 0) - (b.rank ? 1 : 0))) { o.el = make('circle', marks, { class: 'dot' }); dots.push(o) }
  function frame() {
   W2 = at.clientWidth; H2 = W2 < 520 ? 400 : W2 < 1000 ? 500 : 680; svg.setAttribute('viewBox', `0 0 ${W2} ${H2}`); svg.setAttribute('height', H2)
   x = v => M.l + (v + 1.2) / 2.4 * (W2 - M.l - M.r); y = v => H2 - M.b - v / 2.25 * (H2 - M.t - M.b); back.replaceChildren()
   for (const n of [1, 10, 100]) { const Y = y(Math.log10(n)); make('line', back, { class: 'grid', x1: M.l, x2: W2 - M.r, y1: Y, y2: Y }); make('text', back, { x: M.l - 10, y: Y + 4.5, 'text-anchor': 'end' }, n === 1 ? 'Always' : `1 in ${n}`) }
   for (const v of [-1, -.5, 0, .5, 1]) make('text', back, { x: x(v), y: H2 - M.b + 21, 'text-anchor': 'middle' }, v > 0 ? '+' + v : String(v).replace('-', '−'))
   make('text', back, { x: (M.l + W2 - M.r) / 2, y: H2 - 9, 'text-anchor': 'middle' }, W2 < 520 ? 'Difference, in standard deviations' : 'Difference between fast and slow, in standard deviations')
   for (const o of dots) { o.x = x(o.d); o.y = y(o.up); o.el.setAttribute('cx', o.x) }
   place793()
   judge()
  }
  function judge() {
   const D = +dBar.value, n = ODDS[+pBar.value], P = 1 / n, mine = Math.abs(D - .8) < .001 && n === 20; pass = []
   for (const o of dots) { const ok = o.p < P && Math.abs(o.d) >= D; o.ok = ok; o.el.setAttribute('class', 'dot' + (ok ? o.d > 0 ? ' up' : ' down' : '')); o.el.setAttribute('r', ok ? 5.5 : 3); if (ok) pass.push(o) }
   pass.sort((a, b) => a.d - b.d); limits.replaceChildren()
   const Y = y(Math.log10(n)); make('line', limits, { class: 'limit', x1: M.l, x2: W2 - M.r, y1: Y, y2: Y }); if (D > 0) for (const s of [-1, 1]) make('line', limits, { class: 'limit', x1: x(s * D), x2: x(s * D), y1: M.t, y2: H2 - M.b })
   if (n !== 10 && n !== 100) make('text', limits, { class: 'strong', x: M.l - 10, y: Y + 4.5, 'text-anchor': 'end' }, `1 in ${n}`)
   $('#dOut').textContent = D.toFixed(2).replace(/0$/, ''); $('#pOut').textContent = `1 in ${n}`; dBar.setAttribute('aria-valuetext', D.toFixed(2) + ' standard deviations'); pBar.setAttribute('aria-valuetext', `1 in ${n}`)
   const s = $('#passed'), b = document.createElement('b'); b.textContent = `${pass.length} of 793`; s.replaceChildren(b, ` ${pass.length === 1 ? 'makes' : 'make'} it past both bars. ${mine ? 'These are the settings I used.' : 'I used 0.8 and 1 in 20, and got 22.'}`); $('#mine').hidden = mine
   names.replaceChildren(); const top = all[0]; if (top.ok) make('text', names, { class: 'strong', x: top.x - 11, y: top.y - 10, 'text-anchor': 'end' }, 'CHIT1'); point(null)
  }
  function point(o) { held = 0; on?.el.classList.remove('on'); on = o; if (!o) return tip.hide(); o.el.classList.add('on'); const n = Math.abs(o.d).toFixed(2); tip.show(o.x, o.y, `${n} ${o.d > 0 ? 'higher' : 'lower'} in fast progressors`, o.short ? `${o.name} (${o.short})` : o.name, `p = ${o.p < .01 ? o.p.toFixed(3) : o.p.toFixed(2)}`, o.rank && `Ranked ${place(o.rank)} of 22 by the model`) }
  const nearest = e => { const r = svg.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; let best = null, bd = 28; for (const o of dots) { const d = Math.hypot(o.x - X, o.y - Y) * (o.ok ? .6 : 1); if (d < bd) { bd = d; best = o } } return best }
  if (lift < 1) new IntersectionObserver((l, me) => { if (l[0].isIntersecting) { me.disconnect(); requestAnimationFrame(rise) } }, { threshold: .3 }).observe(svg)
  // One you looked up stays put while the mouse passes over (1). After you've left the chart and come back (2), the next dot you point at takes over.
  svg.addEventListener('pointermove', e => { const o = nearest(e); if (held === 1 || held && !o || o === on) return; point(o) }); svg.addEventListener('pointerdown', e => point(nearest(e))); svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !held) point(null) }); at.closest('.screen').addEventListener('pointerleave', () => { if (held) held = 2 }); svg.addEventListener('blur', () => { if (!held) point(null) })
  svg.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (e.key === 'Escape') return point(null); if (!s || !pass.length) return; e.preventDefault(); const i = pass.indexOf(on); point(pass[i < 0 ? (s > 0 ? 0 : pass.length - 1) : (i + s + pass.length) % pass.length]) })
  dBar.addEventListener('input', judge); pBar.addEventListener('input', judge); $('#mine').addEventListener('click', () => { dBar.value = .8; pBar.value = 3; judge(); dBar.focus() })
  // Look up any of the 793, by its long name, its gene, or what people call it. YKL40, ykl-40 and YKL 40 are all the same to it.
  const SAY = { YKL40: 'CHI3L1', OPN: 'SPP1', DJ1: 'PARK7', NSE: 'ENO2', TRANSFERRIN: 'TF', ABETA: 'APP', CATHEPSIND: 'CTSD' }, GREEK = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta' }
  // The ones people who know ALS try first, and they weren't among these. Saying so beats a blank.
  const NOT = [[/^(nfl|nefl|neurofil.*|nf l)$/, 'Neurofilament light'], [/^(p?nfh|nefh)$/, 'Neurofilament heavy'], [/^(p?tdp ?43|tardbp)$/, 'TDP-43'], [/^fus$/, 'FUS'], [/^c9 ?orf ?72$/, 'C9orf72'], [/^gfap$/, 'GFAP'], [/^(tau|mapt|p tau|ptau)$/, 'Tau']]
  const seek = $('#seek'), hits = $('#hits'), seekSaid = $('#seekSaid'), plain = t => t.toLowerCase().replace(/[α-ζ]/g, c => GREEK[c] ?? c).replace(/[^a-z0-9]+/g, ' ').trim(), tight = t => plain(t).replaceAll(' ', ''); let shown = [], at793 = -1
  for (const o of dots) { o.long = ' ' + plain(o.name); o.tags = o.short ? [o.short, o.short.replace(/^(SEMA7A|MARS1)-2$/, '$1'), ...Object.keys(SAY).filter(k => SAY[k] === o.short)].map(tight) : [] }
  // How well one fits what you typed. An exact short name wins, then the start of one, then a word in the long name.
  const fit = (o, q, t) => o.tags.includes(t) ? 0 : o.tags.some(k => k.startsWith(t)) ? 1 : o.long === ' ' + q ? 1 : o.long.includes(' ' + q) ? 2 : t.length > 3 && o.long.replaceAll(' ', '').includes(t) ? 3 : 9
  const close793 = () => { hits.hidden = true; at793 = -1; seek.setAttribute('aria-expanded', 'false'); seek.removeAttribute('aria-activedescendant') }
  const take = o => { const here = hits.matches(':hover') || at.closest('.screen').matches(':hover'); close793(); seek.value = o.short || o.name; point(o); held = here ? 1 : 2; seekSaid.textContent = ''; const y = svg.getBoundingClientRect(); if (y.top + o.y < 90 || y.top + o.y > innerHeight - 40) svg.scrollIntoView({ block: 'center' }) }
  const mark793 = i => { at793 = i; [...hits.children].forEach((li, k) => li.setAttribute('aria-selected', k === i)); if (i >= 0) { seek.setAttribute('aria-activedescendant', hits.children[i].id); hits.children[i].scrollIntoView({ block: 'nearest' }) } }
  seek.addEventListener('input', () => {
   const q = plain(seek.value), t = tight(seek.value); seekSaid.textContent = ''; point(null); if (!q) return close793()
   shown = dots.map(o => [fit(o, q, t), o]).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, 6).map(([, o]) => o); at793 = -1
   hits.replaceChildren(...shown.map((o, i) => { const li = document.createElement('li'), name = document.createElement('span'); li.id = 'hit' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); if (o.short) name.append(Object.assign(document.createElement('b'), { textContent: o.short }), ' '); name.append(o.name); li.append(name, Object.assign(document.createElement('small'), { textContent: `${Math.abs(o.d).toFixed(2)} ${o.d > 0 ? 'higher' : 'lower'}` })); li.addEventListener('click', () => take(o)); return li }))
   hits.hidden = !shown.length; seek.setAttribute('aria-expanded', !!shown.length); if (!shown.length) { const no = NOT.find(([r]) => r.test(q)); seekSaid.textContent = no ? `${no[1]} isn’t one of the 793.` : 'Nothing by that name. Try the long one, like Chromogranin-A.' }
  })
  seek.addEventListener('keydown', e => { if (e.key === 'Escape') { close793(); point(null) } if (hits.hidden) return; const s = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); mark793((at793 + s + shown.length) % shown.length) } if (e.key === 'Enter') { e.preventDefault(); take(shown[Math.max(0, at793)]) } })
  // Pressing the list keeps the cursor in the box, and only a real click or tap picks one, so a finger can scroll it.
  hits.addEventListener('mousedown', e => e.preventDefault()); seek.addEventListener('blur', () => { close793(); seekSaid.textContent = '' }); $('#find').hidden = false
  $('#found tbody').append(...found.map(o => { const r = document.createElement('tr'), first = document.createElement('td'); first.append(Object.assign(document.createElement('b'), { textContent: o.short }), Object.assign(document.createElement('span'), { textContent: o.name })); r.append(first, ...[o.d.toFixed(2).replace('-', '−'), o.p.toFixed(3), o.rho.toFixed(2).replace('-', '−') + (o.q < .05 ? ' *' : ''), o.rank <= 5 ? '5, 7 and 10' : o.rank <= 7 ? '7 and 10' : o.rank <= 10 ? '10' : 'None'].map(s => Object.assign(document.createElement('td'), { textContent: s }))); return r }))
  const star = document.createElement('p'); star.className = 'fine'; star.textContent = '* Holds up after correcting across the 22.'; $('#found').parentElement.after(star)
  // How each panel did, person by person and run by run
  const strip = $('#strip'), chart = make('svg', strip, { role: 'img' }), tip2 = tipFor(strip), sizes = [5, 7, 10]; let chosen = 5
  function panel() {
   const h = A.hits[chosen], G = $('#guess'); G.replaceChildren(...[['fast', 'fast', h.fast, 10], ['slow', 'slow', h.slow, 22]].map(([k, w, n, of]) => { const d = document.createElement('div'), p = document.createElement('p'), r = document.createElement('div'); d.className = k; p.append(Object.assign(document.createElement('b'), { textContent: `${n} of ${of}` }), ` ${w} progressors`); r.className = 'row'; r.style.setProperty('--n', of); r.innerHTML = '<i></i>'.repeat(n) + '<i class="miss"></i>'.repeat(of - n); d.append(p, r); return d })); G.setAttribute('aria-label', `With ${chosen} proteins the model got ${h.fast} of 10 fast progressors and ${h.slow} of 22 slow progressors right`)
   $('#inPanel').textContent = found.slice(0, chosen).map(o => o.short).join(', ') + '.'
   const W = strip.clientWidth, row = 62, H = row * 3 + 50, L = 92, R = 14, X = v => L + (v - .5) / .5 * (W - L - R); chart.setAttribute('viewBox', `0 0 ${W} ${H}`); chart.setAttribute('height', H); chart.replaceChildren(); chart.setAttribute('aria-label', sizes.map(k => `${k} proteins: average score ${A.hits[k].mean.toFixed(3)}, give or take ${A.hits[k].sd.toFixed(3)}`).join('. '))
   for (const v of [.5, .6, .7, .8, .9, 1]) { make('line', chart, { class: 'grid', x1: X(v), x2: X(v), y1: 4, y2: row * 3 + 8 }); make('text', chart, { x: X(v), y: row * 3 + 28, 'text-anchor': v === 1 ? 'end' : v === .5 ? 'start' : 'middle' }, v.toFixed(1)); if (v === .5 || v === 1) make('text', chart, { x: X(v), y: row * 3 + 46, 'text-anchor': v === 1 ? 'end' : 'start' }, v === 1 ? 'Perfect' : 'Coin flip') }
   sizes.forEach((k, i) => { const Y = i * row + 40, me = k === chosen, col = me ? 'var(--ink)' : 'var(--quiet)'; make('text', chart, { x: 0, y: Y + 5, class: me ? 'strong' : '' }, `${k} proteins`); let last = -99, side = 0
    for (const [v, n] of A.auc[k].map((v, n) => [v, n + 1]).sort((a, b) => a[0] - b[0])) { const cx = X(v); side = cx - last < 11 ? side >= 0 ? -1 : 1 : 0; last = cx; const c = make('circle', chart, { cx, cy: Y + side * 6, r: 5.5, fill: col, stroke: 'var(--paper)', 'stroke-width': 2 }), hit = make('circle', chart, { cx, cy: Y + side * 6, r: 12, fill: 'transparent' }); hit.addEventListener('pointerenter', () => tip2.show(cx, Y - 8, v.toFixed(3), `${k} proteins, run ${n}`)); hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip2.hide() }); void c }
    const m = X(A.hits[k].mean); make('line', chart, { x1: m, x2: m, y1: Y - 17, y2: Y + 17, stroke: me ? 'var(--ink)' : 'var(--quiet)', 'stroke-width': 2.5 }); make('text', chart, { x: m, y: Y - 22, 'text-anchor': 'middle', class: me ? 'strong' : '' }, A.hits[k].mean.toFixed(3)) })
  }
  for (const r of document.querySelectorAll('[name=panel]')) r.addEventListener('change', () => { chosen = +r.value; panel() })
  let wide = 0; const redo = () => { if (at.clientWidth === wide) return; wide = at.clientWidth; frame(); panel() }; new ResizeObserver(redo).observe(at); redo()
 }
 // Built when the browser has a moment, or as soon as you get near them.
 if (A) { let done = false; const go = () => { if (!done) { done = true; near.disconnect(); charts() } }, near = new IntersectionObserver(l => { if (l[0].isIntersecting) go() }, { rootMargin: '100%' }); near.observe($('#volcano')); (window.requestIdleCallback || setTimeout)(go, { timeout: 1500 }) }
 // ───────── The trailer. Each thing I built can play the part of it where you see that thing.
 const film = $('#film'), reel = $('#reelPlay')
 if (film && film.play) {
  film.controls = false; reel.hidden = false; let stopAt = 0, coming = false; const away = () => { const r = film.getBoundingClientRect(); return r.bottom <= 0 || r.top >= innerHeight }
  // Play is asked for right inside the press, because Safari doesn’t allow it any later.
  // On a phone the player’s own buttons would cover the words, so they wait until you touch the film, or until it stops or stalls.
  const phone = matchMedia('(hover: none)').matches, buttons = () => { if (reel.hidden) film.controls = true }; if (phone) { film.tabIndex = 0; for (const e of ['click', 'keydown', 'pause']) film.addEventListener(e, buttons); film.addEventListener('waiting', () => { if (film.currentTime > .5 && !film.seeking) buttons() }); film.addEventListener('playing', () => { reel.hidden = true }) }
  const begin = (from, to = 0) => { stopAt = to; film.controls = !phone; if (phone && !reel.hidden) reel.querySelector('span').textContent = 'Starting…'; else reel.hidden = true; const go = () => { if (Math.abs(film.currentTime - from) > .05) film.currentTime = from }; if (film.readyState) go(); else film.addEventListener('loadedmetadata', go, { once: true }); film.play().catch(() => { reel.hidden = film.controls = true }) }
  reel.addEventListener('click', () => { begin(0); film.focus({ preventScroll: true }) })
  film.addEventListener('timeupdate', () => { if (stopAt && film.currentTime >= stopAt) { film.pause(); stopAt = 0 } }); film.addEventListener('seeking', () => { if (stopAt && film.currentTime > stopAt + .5) stopAt = 0 }); film.addEventListener('ended', () => { film.controls = false; reel.hidden = false; reel.querySelector('span').textContent = 'Watch it again'; film.load() })
  for (const li of document.querySelectorAll('.did [data-from]')) { const b = document.createElement('button'), t = li.querySelector('b').textContent; b.type = 'button'; b.className = 'see'; b.textContent = 'See it'; b.setAttribute('aria-label', 'See it in the trailer: ' + t); b.addEventListener('click', () => { coming = away(); film.scrollIntoView({ block: 'center' }); begin(+li.dataset.from, +li.dataset.to) }); li.append(b) }
  // Off screen it pauses, unless it's on its way back because somebody pressed “See it”.
  new IntersectionObserver(() => { if (!away()) coming = false; else if (!coming && !film.paused) film.pause() }).observe(film)
 }
 // ───────── The real thing: Trp-cage, one nanosecond, 2,000 saved moments. Press a point on the line and the protein goes there.
 const lab = $('#lab'), real = $('#real')
 if (lab && real.getContext) {
  const c = real.getContext('2d'), bar = $('#moment'), roll = $('#roll'), jump = $('#jump'), JUMP = 389, F = 2000, R = 20, STEP = 10, M = (R - 1) * STEP, css = k => getComputedStyle(lab).getPropertyValue(k).trim(), DARK = [6, 8, 15], LINE = css('--glow')
  // The ribbon is wide where the protein coils up and thin where it doesn't, the way the software draws it.
  const WIDE = [0, 1, 1, 1, 1, 1, 1, .55, 0, 0, .8, 1, 1, .9, 0, 0, 0, 0, 0, 0]
  const turbo = x => [[.13572138, 4.6153926, -42.66032258, 132.13108234, -152.94239396, 59.28637943], [.09140261, 2.19418839, 4.84296658, -14.18503333, 4.27729857, 2.82956604], [.1066733, 12.64194608, -60.58204836, 110.36276771, -89.90310912, 27.34824973]].map(k => 255 * between(k.reduce((s, v, i) => s + v * x ** i, 0), 0, 1)), HUE = Array.from({ length: R }, (_, i) => turbo(.04 + i / (R - 1) * .93))
  let run = null, face = null, moved = null, W = 0, H = 0, T = 150, at = JUMP, soft = 0, goal = null, rolling = false, seen = false, asked = 0, last = 0, yaw = -.25, tilt = .12, grip = null, path = null
  const bytes = t => Uint8Array.from(atob(t), q => q.charCodeAt(0))
  const unpack = () => { const b = new Int8Array(bytes(TRP.run).buffer), n = R * 3; run = new Float32Array(F * n); face = new Float32Array(F * n); for (let k = 0; k < n; k++) { let v = TRP.first[k]; for (let f = 0; f < F; f++) { v += b[k * F + f]; run[f * n + k] = v / 40; face[f * n + k] = b[(n + k) * F + f] / 60 } } moved = new Uint16Array(bytes(TRP.moved).buffer) }
  // Standing still it's that one saved moment, untouched. While it plays, neighbours are averaged so it glides.
  const pose = src => { const o = new Float64Array(R * 3), n = R * 3; if (soft < .02 && Number.isInteger(at)) { for (let k = 0; k < n; k++) o[k] = src[at * n + k]; return o } const s = .35 + soft * 3.2, a = Math.max(0, Math.ceil(at - 3 * s)), z = Math.min(F - 1, Math.floor(at + 3 * s)); let all = 0; for (let f = a; f <= z; f++) { const w = Math.exp(-(((f - at) / s) ** 2) / 2); all += w; for (let k = 0; k < n; k++) o[k] += src[f * n + k] * w } for (let k = 0; k < n; k++) o[k] /= all; return o }
  // One smooth curve through all twenty, with no corners.
  const curve = P => { const o = new Float64Array((M + 1) * 3), d = new Float64Array(R), g = new Float64Array(R); for (let k = 0; k < 3; k++) { const p = i => P[i * 3 + k]; g[0] = .5; d[0] = 1.5 * (p(1) - p(0)); for (let i = 1; i < R; i++) { const e = i === R - 1, m = 1 / ((e ? 2 : 4) - g[i - 1]); g[i] = m; d[i] = ((e ? 3 * (p(i) - p(i - 1)) : 3 * (p(i + 1) - p(i - 1))) - d[i - 1]) * m } for (let i = R - 2; i >= 0; i--) d[i] -= g[i] * d[i + 1]; for (let j = 0; j <= M; j++) { const i = Math.min(R - 2, Math.floor(j / STEP)), t = j / STEP - i, a = t * t, b = a * t; o[j * 3 + k] = (2 * b - 3 * a + 1) * p(i) + (b - 2 * a + t) * d[i] + (3 * a - 2 * b) * p(i + 1) + (b - a) * d[i + 1] } } return o }
  const X = f => 14 + f / (F - 1) * (W - 28), Y = v => H - 20 - v / 2130 * (T - 38)
  const trace = () => { path = new Path2D; for (let f = 0; f < F; f++) f ? path.lineTo(X(f), Y(moved[f])) : path.moveTo(X(f), Y(moved[f])) }
  const paint = (q, l, fog) => `rgb(${q.map((v, i) => Math.round(between((v * l + Math.max(0, l - 1) * 150) * (1 - fog) + DARK[i] * fog, 0, 255))).join()})`
  function draw() {
   if (!run || !W) return
   c.clearRect(0, 0, W, H); const px = X(at), py = Y(moved[Math.round(at)]), top = H - T
   c.lineJoin = c.lineCap = 'round'; c.lineWidth = W < 700 ? 1.3 : 1.7; c.strokeStyle = LINE; c.globalAlpha = .38; c.stroke(path); c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(0, 0, px, H); c.clip(); c.stroke(path); c.restore()
   const P = curve(pose(run)), D = curve(pose(face)), cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), z = Math.min(top / 21.5, W / 25), cx = between(px, Math.min(W / 2, z * 13), Math.max(W / 2, W - z * 13)), mid = top * .5 + 8
   const see = (A, i) => { const x = A[i * 3], y = A[i * 3 + 1], w = A[i * 3 + 2], a = x * cy + w * sy, b = -x * sy + w * cy; return [a, y * ct - b * st, y * st + b * ct] }
   c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([.1, 7]); c.beginPath(); c.moveTo(px, py - 14); c.lineTo(px, mid + z * 8); c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1; c.setLineDash([])
   const pts = [], parts = []
   for (let i = 0; i <= M; i++) { const p = see(P, i), d = see(D, i), r = i / STEP, a = Math.floor(r), k = between(WIDE[a] + ((WIDE[a + 1] ?? 0) - WIDE[a]) * (r - a), 0, 1), w = k * k * (3 - 2 * k), g = 46 / (46 - p[2]); pts.push({ p, d, w, g, x: cx + p[0] * z * g, y: mid - p[1] * z * g }) }
   let rope = null
   for (let i = 0; i < M; i++) {
    const a = pts[i], b = pts[i + 1], one = Math.min(R - 1, Math.round((i + .5) / STEP)), q = HUE[one], t = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], d = a.d, n = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]], l = Math.hypot(...n) || 1, s = n[2] < 0 ? -1 : 1, lit = Math.max(0, (n[0] * -.38 + n[1] * .62 + n[2] * .68) * s / l), fog = between((7 - a.p[2]) / 34, 0, .46)
    const w = (a.w + b.w) / 2
    if (w > .1) parts.push({ d: (a.p[2] + b.p[2]) / 2, a, b, q, lit, fog })
    // Thin stretches are drawn an amino acid at a time, so the shine runs along them unbroken.
    if (w < .5) { if (!rope || rope.one !== one || rope.end !== i) parts.push(rope = { one, q, fog, line: [a], d: 0, k: 1 - w * 1.4 }); rope.line.push(b); rope.end = i + 1; rope.d = rope.line.reduce((s, o) => s + o.p[2], 0) / rope.line.length - (w > .1 ? .4 : 0) } else rope = null
   }
   parts.sort((a, b) => a.d - b.d)
   for (const { a, b, q, lit, fog, line, k } of parts) {
    if (line) { const r = z * .62 * k * line[0].g; for (const [wide, l, dy] of [[1, .6, 0], [.74, .92, -.06], [.3, 1.22, -.17]]) { c.lineWidth = r * wide; c.strokeStyle = paint(q, l, fog); c.beginPath(); line.forEach((o, i) => i ? c.lineTo(o.x, o.y + dy * r) : c.moveTo(o.x, o.y + dy * r)); c.stroke() } continue }
    const u = o => z * (.27 + o.w * .97) * o.g, ua = u(a), ub = u(b), ax = a.d[0] * ua, ay = -a.d[1] * ua, bx = b.d[0] * ub, by = -b.d[1] * ub
    c.beginPath(); c.moveTo(a.x - ax, a.y - ay); c.lineTo(b.x - bx, b.y - by); c.lineTo(b.x + bx, b.y + by); c.lineTo(a.x + ax, a.y + ay); c.closePath(); c.fillStyle = c.strokeStyle = paint(q, .42 + lit * .72, fog); c.lineWidth = 1; c.fill(); c.stroke()
    c.lineWidth = Math.max(1.4, z * .12); c.strokeStyle = paint(q, 1.12, fog); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(a.x + k * ax, a.y + k * ay); c.lineTo(b.x + k * bx, b.y + k * by); c.stroke() }
   }
   c.fillStyle = css('--dark'); c.beginPath(); c.arc(px, py, 12, 0, 6.2832); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, 7.5, 0, 6.2832); c.fill()
  }
  const tell = () => { if (!run) return; const f = Math.round(at), t = ((f + 1) / 2000).toFixed(3); $('#moment-said').textContent = `${t} nanoseconds in`; $('#moment-frame').textContent = `Frame ${f.toLocaleString('en-US')} of 2,000.`; bar.setAttribute('aria-valuetext', `${t} nanoseconds, frame ${f}. The shape has changed by ${(moved[f] / 1e4).toFixed(3)} nanometers.`) }
  const wake = () => { if (!asked) asked = requestAnimationFrame(tick) }, halt = () => { rolling = false; roll.textContent = 'Play'; at = Math.round(at) }
  const tick = t => { asked = 0; if (!run) return; const dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; if (rolling) { at = Math.min(F - 1, at + dt * 95); if (at >= F - 1) halt() } else if (goal !== null) { const d = goal - at; if (Math.abs(d) < .6) { at = goal; goal = null } else at += d * Math.min(1, dt * 7) } const want = rolling || goal !== null ? 1 : 0; soft += (want - soft) * Math.min(1, dt * 8); if (!want && soft < .03) soft = 0; bar.value = Math.round(at); tell(); draw(); if (seen && (rolling || goal !== null || soft)) wake(); else last = 0 }
  const to = f => { if (rolling) halt(); if (still) { at = f; goal = null; soft = 0 } else goal = f; wake() }
  bar.addEventListener('input', () => { if (rolling) halt(); goal = null; soft = 0; at = +bar.value; tell(); draw() })
  slide(bar, 14); jump.addEventListener('click', () => to(JUMP)); roll.addEventListener('click', () => { if (rolling) return halt(), wake(); if (at >= F - 2) at = 0; goal = null; rolling = true; roll.textContent = 'Pause'; wake() })
  real.addEventListener('pointerdown', e => { grip = [e.clientX, e.clientY]; real.setPointerCapture(e.pointerId) }); real.addEventListener('pointermove', e => { if (!grip) return; yaw += (e.clientX - grip[0]) * .009; tilt = between(tilt + (e.clientY - grip[1]) * .009, -1.4, 1.4); grip = [e.clientX, e.clientY]; if (!asked) draw() }); for (const k of ['pointerup', 'pointercancel']) real.addEventListener(k, () => { grip = null })
  const size = () => { const r = real.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width || !run) return; W = r.width; H = r.height; T = lab.querySelector('.trace').offsetHeight; real.width = W * k; real.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); trace(); tell(); draw() }
  // Anything pressed before the run has arrived is remembered, and happens as soon as it's here.
  const ready = () => { unpack(); new ResizeObserver(size).observe(real); size(); lab.dataset.ready = ''; wake() }
  // The run is only fetched once you're getting close to it.
  const near = new IntersectionObserver(l => { if (!l[0].isIntersecting) return; near.disconnect(); if (window.TRP) return ready(); const s = document.createElement('script'); s.src = 'trpcage.js'; s.onload = ready; s.onerror = () => { lab.hidden = true; for (const a of document.querySelectorAll('a[href="#lab"]')) a.hidden = true }; document.head.append(s) }, { rootMargin: '900px' }); near.observe(real)
  new IntersectionObserver(l => { seen = l[0].isIntersecting; if (seen) wake(); else if (rolling) halt() }).observe(real)
  window.realRun = { get at() { return at }, get ready() { return !!run }, get busy() { return rolling || goal !== null || soft > 0 }, jump: JUMP }
 }
 // ───────── One loop of phone cord for every hour. Rows run back and forth, and every row is full.
 const cord = $('#cord')
 if (cord) {
  const draw = () => {
   const W = cord.clientWidth, per = W > 1040 ? 50 : W > 700 ? 30 : W > 520 ? 25 : 15, rows = 150 / per, gap = Math.min(96, Math.max(47, W / 15)), edge = gap / 2 + (W > 700 ? W * .05 : 12), pitch = (W - edge * 2) / per, b = gap * .27, a = pitch * (per > 25 ? .98 : .8), H = gap * rows + 10, n = v => v.toFixed(1)
   let d = `M${n(-20)} ${n(5 + gap * .5 - b)}H${n(edge)}`
   for (let r = 0; r < rows; r++) {
    const way = r % 2 ? -1 : 1, x0 = way > 0 ? edge : W - edge, y0 = 5 + gap * (r + .5)
    for (let i = 1; i <= per * 22; i++) { const t = i / 22, o = t * 2 * Math.PI; d += `L${n(x0 + way * (pitch * t + a * Math.sin(o)))} ${n(y0 - b * Math.cos(o))}` }
    if (r < rows - 1) { const x = way > 0 ? W - edge : edge; d += `A${n(gap / 2)} ${n(gap / 2)} 0 0 ${way > 0 ? 1 : 0} ${n(x)} ${n(y0 + gap - b)}` } else d += `H${way > 0 ? W + 20 : -20}`
   }
   cord.innerHTML = `<svg viewBox="0 0 ${W} ${n(H)}" height="${n(H)}" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`
  }
  let w = 0, line = null, long = 0; const hour = $('#hour')
  // While the cord is being drawn, a small number rides on its end and counts the hours.
  const count = () => { const a = line?.getAnimations?.()[0], t = a?.effect?.getComputedTiming().progress; if (still || t == null || t <= 0 || t >= 1) return hour.hidden = true; const q = line.getPointAtLength(t * long), n = between(Math.round(t * 150), 1, 150), g = 34; hour.hidden = false; hour.textContent = n + (n === 1 ? ' hour' : ' hours'); hour.style.transform = `translate(${between(q.x - hour.offsetWidth / 2, 8, w - hour.offsetWidth - 8).toFixed(1)}px,${(cord.offsetTop + q.y - g - hour.offsetHeight / 2).toFixed(1)}px)` }
  new ResizeObserver(() => { if (cord.clientWidth !== w) { w = cord.clientWidth; draw(); line = cord.querySelector('path'); long = line.getTotalLength(); count() } }).observe(cord)
  let near = false; new IntersectionObserver(l => { near = l[0].isIntersecting; near ? count() : hour.hidden = true }).observe(cord); addEventListener('scroll', () => { if (near) requestAnimationFrame(count) }, { passive: true })
 }

 // ───────── The email, once there is one
 if (window.EMAIL) { const w = $('#write'), a = $('#addr'); w.href = 'mailto:' + window.EMAIL; w.hidden = false; $('#mail').textContent = window.EMAIL; a.hidden = false; const c = $('#copy'); c.addEventListener('click', async () => { let ok = false; try { await navigator.clipboard.writeText(window.EMAIL); ok = true } catch { const s = getSelection(), g = document.createRange(); g.selectNodeContents($('#mail')); s.removeAllRanges(); s.addRange(g); try { ok = document.execCommand('copy') } catch {} } c.textContent = ok ? 'Copied' : 'Press Ctrl+C'; setTimeout(() => { c.textContent = 'Copy' }, 2400) }); $('#reach')?.prepend(Object.assign(document.createElement('a'), { href: w.href, textContent: window.EMAIL })) }

 // ───────── The résumé
 const rows = [...document.querySelectorAll('#resume [data-k]')], count = $('#count')
 function pick(k) {
  let n = 0
  for (const r of rows) { const on = k === 'all' || r.dataset.k === 'all' || r.dataset.k.split(' ').includes(k); r.hidden = !on; if (on && r.tagName === 'DIV' && r.dataset.k !== 'all') n++ }
  // A heading only stays if something under it does.
  for (const h of document.querySelectorAll('#resume h3[data-k]')) { const l = h.nextElementSibling; h.hidden = l.hidden = ![...l.children].some(d => !d.hidden) }
  count.textContent = k === 'all' ? '' : `Showing ${n} ${n === 1 ? 'entry' : 'entries'}.`
 }
 document.querySelector('#resume .pick').addEventListener('change', e => pick(e.target.value))
 // The download is always the newest one. The date comes with it.
 if (window.RESUME) { const [y, m, d] = RESUME.updated.split('-').map(Number); $('#fresh').textContent = 'Updated ' + new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); for (const a of document.querySelectorAll('a[download][href^="resume/"]')) a.href = a.getAttribute('href').split('?')[0] + '?v=' + RESUME.id }

 // ───────── Any photo opens big. Scroll, pinch or double-tap to look closer, and drag to move around.
 const big = document.createElement('dialog'), pic = new Image; big.className = 'big-photo'; big.setAttribute('aria-label', 'Photo'); const shut = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Close' }); big.append(shut); document.body.append(big)
 let Z = 1, px = 0, py = 0, from = null, fingers = new Map, spread = 0, moved = 0, tapped = -1e4
 const lay = () => { const w = pic.offsetWidth * (Z - 1) / 2, h = pic.offsetHeight * (Z - 1) / 2; px = between(px, -w, w); py = between(py, -h, h); pic.style.transform = `translate(${px}px,${py}px) scale(${Z})`; big.classList.toggle('near', Z > 1) }
 const zoom = (z, x, y) => { const r = pic.getBoundingClientRect(), cx = x - r.left - r.width / 2, cy = y - r.top - r.height / 2, n = between(z, 1, 4), k = n / Z; px -= cx * (k - 1); py -= cy * (k - 1); Z = n; lay() }
 const leave = () => { if (!big.open) return; const back = from; big.close(); back?.focus({ preventScroll: true }) }
 const open = img => { if (!pic.isConnected) big.prepend(pic); from = img; Z = 1; px = py = 0; pic.src = img.currentSrc || img.src; pic.alt = img.alt; pic.width = img.naturalWidth || img.width; pic.height = img.naturalHeight || img.height; lay(); big.showModal(); if (still) return; const a = img.getBoundingClientRect(), b = pic.getBoundingClientRect(); pic.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width},${a.height / b.height})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); big.animate([{ backgroundColor: '#0b143000' }, {}], { duration: 260 }) }
 for (const img of document.querySelectorAll('.prizes img,.tool .pair img,.games img')) { img.tabIndex = 0; img.setAttribute('role', 'button'); img.setAttribute('aria-label', 'Open photo: ' + img.alt); img.addEventListener('click', () => open(img)); img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img) } }) }
 shut.addEventListener('click', leave); big.addEventListener('click', e => { if (e.target === big && moved < 6) leave() }); big.addEventListener('close', () => { fingers.clear() })
 big.addEventListener('wheel', e => { e.preventDefault(); zoom(Z * Math.exp(-e.deltaY * .0022), e.clientX, e.clientY) }, { passive: false }); pic.addEventListener('dblclick', e => { if (e.timeStamp - tapped > 700) zoom(Z > 1 ? 1 : 2.4, e.clientX, e.clientY) })
 big.addEventListener('pointerdown', e => { if (e.target === big) moved = 0 })
 big.addEventListener('keydown', e => { const m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key], r = pic.getBoundingClientRect(); if (e.key === '+' || e.key === '=') zoom(Z * 1.3, innerWidth / 2, innerHeight / 2); else if (e.key === '-') zoom(Z / 1.3, r.left + r.width / 2, r.top + r.height / 2); else if (m && Z > 1) { px += m[0]; py += m[1]; lay() } else return; e.preventDefault() })
 pic.addEventListener('pointerdown', e => { e.preventDefault(); pic.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; spread = 0; if (e.pointerType === 'touch' && fingers.size === 1) { if (e.timeStamp - tapped < 300) zoom(Z > 1 ? 1 : 2.4, e.clientX, e.clientY); tapped = e.timeStamp } })
 pic.addEventListener('pointermove', e => { const was = fingers.get(e.pointerId); if (!was) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom(Z * d / spread, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); spread = d } else { px += e.clientX - was[0]; py += e.clientY - was[1]; moved += Math.abs(e.clientX - was[0]) + Math.abs(e.clientY - was[1]); lay() } })
 for (const k of ['pointerup', 'pointercancel']) pic.addEventListener(k, e => { fingers.delete(e.pointerId); spread = 0 })
 // ───────── The menu marks where you are, and picks up the name once the big one has gone by
 const links = [...document.querySelectorAll('.bar nav a')], parts = [...document.querySelectorAll('main>section')]
 const mark = () => { const y = innerHeight * .35; let id = ''; for (const p of parts) if (p.getBoundingClientRect().top <= y) id = p.id; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) id = parts.at(-1).id; links.forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }
 addEventListener('scroll', mark, { passive: true }); requestAnimationFrame(mark)
 if ($('#name')) new IntersectionObserver(l => document.documentElement.classList.toggle('at-top', l[0].isIntersecting), { rootMargin: '-64px 0px 0px' }).observe($('#name'))
})()
