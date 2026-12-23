// The first screen, the ALS charts, a phone cord, a résumé that answers the question you came with, and a menu that knows where you are.
(() => {
 const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, between = (v, a, b) => Math.max(a, Math.min(b, v))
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
  bar.max = FRAMES - 1; step(); step(); step(); aim()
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
  let W2 = 0, H2 = 0, x = v => v, y = v => v, on = null, pass = []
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
  function point(o) { on?.el.classList.remove('on'); on = o; if (!o) return tip.hide(); o.el.classList.add('on'); const n = Math.abs(o.d).toFixed(2); tip.show(o.x, o.y, `${n} ${o.d > 0 ? 'higher' : 'lower'} in fast progressors`, o.short ? `${o.name} (${o.short})` : o.name, `p = ${o.p < .01 ? o.p.toFixed(3) : o.p.toFixed(2)}`, o.rank && `Ranked ${place(o.rank)} of 22 by the model`) }
  const nearest = e => { const r = svg.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; let best = null, bd = 28; for (const o of dots) { const d = Math.hypot(o.x - X, o.y - Y) * (o.ok ? .6 : 1); if (d < bd) { bd = d; best = o } } return best }
  if (lift < 1) new IntersectionObserver((l, me) => { if (l[0].isIntersecting) { me.disconnect(); requestAnimationFrame(rise) } }, { threshold: .3 }).observe(svg)
  svg.addEventListener('pointermove', e => { const o = nearest(e); if (o !== on) point(o) }); svg.addEventListener('pointerdown', e => point(nearest(e))); svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(null) }); svg.addEventListener('blur', () => point(null))
  svg.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (e.key === 'Escape') return point(null); if (!s || !pass.length) return; e.preventDefault(); const i = pass.indexOf(on); point(pass[i < 0 ? (s > 0 ? 0 : pass.length - 1) : (i + s + pass.length) % pass.length]) })
  dBar.addEventListener('input', judge); pBar.addEventListener('input', judge); $('#mine').addEventListener('click', () => { dBar.value = .8; pBar.value = 3; judge(); dBar.focus() })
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
  let w = 0; new ResizeObserver(() => { if (cord.clientWidth !== w) { w = cord.clientWidth; draw() } }).observe(cord)
 }

 // ───────── The email, once there is one
 if (window.EMAIL) { const w = $('#write'), a = $('#addr'); w.href = 'mailto:' + window.EMAIL; w.hidden = false; a.textContent = window.EMAIL; a.hidden = false; $('#reach')?.prepend(Object.assign(document.createElement('a'), { href: w.href, textContent: window.EMAIL })) }

 // ───────── The résumé
 const rows = [...document.querySelectorAll('#resume [data-k]')], count = $('#count')
 function pick(k) {
  let n = 0
  for (const r of rows) { const on = k === 'all' || r.dataset.k === 'all' || r.dataset.k.split(' ').includes(k); r.hidden = !on; if (on && r.tagName === 'DIV' && r.dataset.k !== 'all') n++ }
  // A heading only stays if something under it does.
  for (const h of document.querySelectorAll('#resume h3[data-k]')) { const l = h.nextElementSibling; h.hidden = l.hidden = ![...l.children].some(d => !d.hidden) }
  count.textContent = k === 'all' ? '' : `Showing ${n} ${n === 1 ? 'entry' : 'entries'}. Printing will only include these.`
 }
 document.querySelector('#resume .pick').addEventListener('change', e => pick(e.target.value))
 $('#print').addEventListener('click', () => print())
 // ───────── The menu marks where you are, and picks up the name once the big one has gone by
 const links = [...document.querySelectorAll('.bar nav a')], parts = [...document.querySelectorAll('main>section')]
 const mark = () => { const y = innerHeight * .35; let id = ''; for (const p of parts) if (p.getBoundingClientRect().top <= y) id = p.id; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) id = parts.at(-1).id; links.forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }
 addEventListener('scroll', mark, { passive: true }); requestAnimationFrame(mark)
 if ($('#name')) new IntersectionObserver(l => document.documentElement.classList.toggle('at-top', l[0].isIntersecting), { rootMargin: '-64px 0px 0px' }).observe($('#name'))
})()
