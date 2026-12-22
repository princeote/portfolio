// Three small things: a molecule you can scrub, a résumé that answers the question you came with, and a menu that knows where you are.
(() => {
 const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches

 // ───────── The toy molecule. 24 beads on springs, jostled by heat. Some beads like each other, so left alone the chain folds up.
 // Three times, something takes hold of its two ends and pulls.
 const N = 24, FRAMES = 600, LO = 1.25, HI = 7.2, sticky = i => i % 4 < 2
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
 const box = $('#chain'), plot = $('#graph'), bar = $('#scrub'), when = $('#when')
 if (box && box.getContext) {
  const { frames, size, step } = world(111), c = box.getContext('2d'), g = plot.getContext('2d'); step(); step()
  let at = 0, spin = .4, held = false, touched = false, seen = true, last = 0
  bar.max = FRAMES - 1
  const fit = (el, x) => { const r = el.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); el.width = Math.max(2, r.width * k); el.height = Math.max(2, r.height * k); x.setTransform(k, 0, 0, k, 0, 0); return [r.width, r.height] }
  let [W, H] = [1, 1], [w, h] = [1, 1]
  // Far enough back to see the whole chain, however far it's stretched. Averaged over a few moments, so it glides.
  const far = []
  function zoom() {
   for (let i = far.length; i < frames.length; i++) { let r = 0, y = 0; for (let k = 0; k < N; k++) { r = Math.max(r, Math.hypot(frames[i][k * 3], frames[i][k * 3 + 2])); y = Math.max(y, Math.abs(frames[i][k * 3 + 1])) } far.push([r, y]) }
   let r = 0, y = 0, n = 0; for (let i = Math.max(0, Math.round(at) - 9); i <= Math.min(far.length - 1, Math.round(at) + 9); i++) { r = Math.max(r, far[i][0]); y = Math.max(y, far[i][1]); n++ }
   const back = 1.12; return [Math.min(W / (2 * r * back + 1.6), H / (2 * y * 1.38 + 1.7), W / 11, H / 7), 4 * Math.max(4.5, r)]
  }
  function molecule() {
   const a = Math.min(frames.length - 1, Math.floor(at)), t = at - Math.floor(at), A = frames[a], B = frames[Math.min(frames.length - 1, a + 1)], s = Math.sin(spin), q = Math.cos(spin), [z, eye] = zoom(), pts = []
   for (let i = 0; i < N; i++) { const [px, py, pz] = [0, 1, 2].map(k => A[i * 3 + k] + (B[i * 3 + k] - A[i * 3 + k]) * t), X = px * q + pz * s, D = pz * q - px * s, k = eye / (eye - D); pts.push({ i, x: W / 2 + X * z * k, y: H / 2 - py * z * k, d: D, r: z * .56 * k }) }
   c.clearRect(0, 0, W, H)
   const things = [...pts.map(p => ({ d: p.d, p })), ...pts.slice(1).map((p, i) => ({ d: (p.d + pts[i].d) / 2 - .3, a: pts[i], b: p }))].sort((a, b) => a.d - b.d)
   for (const o of things) {
    if (o.a) { c.strokeStyle = '#0b1533'; c.lineWidth = o.a.r * .42; c.lineCap = 'round'; c.beginPath(); c.moveTo(o.a.x, o.a.y); c.lineTo(o.b.x, o.b.y); c.stroke(); continue }
    const { x, y, r, i } = o.p, near = Math.max(0, Math.min(1, (o.d + 5) / 10)), G = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r)
    const [l, m, e] = sticky(i) ? ['#ffe9bf', '#f2a43a', '#96570a'] : ['#c9d7ff', '#456cd6', '#15296a']
    G.addColorStop(0, l); G.addColorStop(.5, m); G.addColorStop(1, e); c.fillStyle = '#f5f7fc'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); c.globalAlpha = .6 + .4 * near; c.fillStyle = G; c.fill(); c.globalAlpha = 1
   }
  }
  const X = i => i / (FRAMES - 1) * w, Y = v => h - 16 - Math.max(0, Math.min(1, (v - LO) / (HI - LO))) * (h - 40), value = i => { const k = Math.max(1, Math.min(size.length - 2, Math.round(i))); return size.length < 3 ? size[0] : (size[k - 1] + size[k] + size[k + 1]) / 3 }
  function graph() {
   g.clearRect(0, 0, w, h); g.fillStyle = '#4b5876'; g.font = '600 13px Manrope, Arial, sans-serif'; g.fillText('Stretched out', 0, 13); g.fillText('Folded up', 0, h + 0 - 1); g.lineJoin = 'round'; g.lineWidth = 2.25
   const n = size.length - 1; for (const [from, to, col] of [[at, n, '#1d3f9f59'], [0, at, '#1d3f9f']]) { g.strokeStyle = col; g.beginPath(); for (let i = Math.floor(from); i <= Math.min(n, Math.ceil(to)); i++) i === Math.floor(from) ? g.moveTo(X(i), Y(value(i))) : g.lineTo(X(i), Y(value(i))); g.stroke() }
   const x = X(at), y = Y(value(at)); g.lineWidth = 2; g.strokeStyle = '#c56a00'; g.beginPath(); g.moveTo(x, 20); g.lineTo(x, h - 14); g.stroke(); g.fillStyle = '#c56a00'; g.beginPath(); g.arc(x, y, 7, 0, 6.2832); g.fill(); g.strokeStyle = '#f5f7fc'; g.stroke()
  }
  const draw = () => { molecule(); graph() }, refit = () => { [W, H] = fit(box, c); [w, h] = fit(plot, g); draw() }
  const say = () => { const v = (value(at) - LO) / (HI - LO), s = v < .22 ? 'Folded up tight.' : v < .55 ? 'Partway there.' : 'Stretched right out.'; when.textContent = s; bar.setAttribute('aria-valuetext', `Moment ${Math.round(at) + 1} of ${FRAMES}. ${s}`) }
  const work = ms => { const t = performance.now(); while (frames.length < FRAMES && performance.now() - t < ms) step() }
  bar.addEventListener('input', () => { held = touched = true; while (frames.length < FRAMES && frames.length <= +bar.value + 1) step(); at = +bar.value; say(); draw() })
  bar.addEventListener('change', () => { setTimeout(() => { held = false }, 1600) })
  new IntersectionObserver(l => { seen = l[0].isIntersecting }).observe(box)
  // While there's still something to work out, stay at the newest moment and let the line draw itself. After that, play it back.
  const loop = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (seen && !document.hidden) { if (frames.length < FRAMES) { work(5); if (!held) at = frames.length - 2 } else if (!held) at = (at + dt * 30) % (FRAMES - 1); if (!held) bar.value = Math.round(at); if (touched && !held) say(); spin += dt * .22; draw() } requestAnimationFrame(loop) }
  addEventListener('resize', refit); document.fonts?.ready.then(refit); refit()
  if (still) { const finish = () => { work(12); if (frames.length < FRAMES) return setTimeout(finish, 0); at = 300; bar.value = 300; say(); draw() }; finish() } else requestAnimationFrame(loop)
  window.molecule = { get at() { return at }, get ready() { return frames.length === FRAMES }, frames: FRAMES }
 }

 // ───────── The ALS study. Every number comes from the public result tables, by way of als.js.
 const A = window.ALS, NS = 'http://www.w3.org/2000/svg'
 const make = (tag, to, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; to.append(e); return e }
 const tipFor = box => { const t = document.createElement('div'); t.className = 'tip'; t.setAttribute('role', 'status'); box.append(t); return { hide: () => t.classList.remove('show'), show: (x, y, head, ...lines) => { t.replaceChildren(Object.assign(document.createElement('b'), { textContent: head }), ...lines.filter(Boolean).map(s => Object.assign(document.createElement('span'), { textContent: s }))); const w = Math.min(264, t.offsetWidth), W = box.clientWidth; t.style.transform = `translate(${Math.max(0, Math.min(W - w, x + 16 + w > W ? x - 16 - w : x + 16))}px,${Math.max(0, y - t.offsetHeight - 10)}px)`; t.classList.add('show') } } }
 const place = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th')
 for (const g of document.querySelectorAll('.folk [data-n]')) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<i></i>'.repeat(+g.dataset.n); g.append(r) }
 if (A) {
  const all = A.all.map(([name, d, p, short, rank, rho, q]) => ({ name, d, p, up: -Math.log10(p), short, rank, rho, q })), found = all.filter(o => o.rank).sort((a, b) => a.rank - b.rank), ODDS = [2, 5, 10, 20, 50, 100]
  // The big plot
  const at = $('#volcano'), svg = make('svg', at, { tabindex: 0, role: 'application', 'aria-label': 'Every protein as a dot. Use the arrow keys to go through the ones that make it.' }), tip = tipFor(at), dBar = $('#dBar'), pBar = $('#pBar'), M = { l: 62, r: 10, t: 14, b: 54 }
  let W2 = 0, H2 = 0, x = v => v, y = v => v, on = null, pass = []
  const dots = [], back = make('g', svg), limits = make('g', svg), marks = make('g', svg), names = make('g', svg)
  for (const o of [...all].sort((a, b) => (a.rank ? 1 : 0) - (b.rank ? 1 : 0))) { o.el = make('circle', marks, { class: 'dot' }); dots.push(o) }
  function frame() {
   W2 = at.clientWidth; H2 = W2 < 520 ? 380 : 470; svg.setAttribute('viewBox', `0 0 ${W2} ${H2}`); svg.setAttribute('height', H2)
   x = v => M.l + (v + 1.2) / 2.4 * (W2 - M.l - M.r); y = v => H2 - M.b - v / 2.25 * (H2 - M.t - M.b); back.replaceChildren()
   for (const n of [1, 10, 100]) { const Y = y(Math.log10(n)); make('line', back, { class: 'grid', x1: M.l, x2: W2 - M.r, y1: Y, y2: Y }); make('text', back, { x: M.l - 10, y: Y + 4.5, 'text-anchor': 'end' }, n === 1 ? 'Always' : `1 in ${n}`) }
   for (const v of [-1, -.5, 0, .5, 1]) make('text', back, { x: x(v), y: H2 - M.b + 21, 'text-anchor': 'middle' }, v > 0 ? '+' + v : String(v).replace('-', '−'))
   make('text', back, { x: (M.l + W2 - M.r) / 2, y: H2 - 9, 'text-anchor': 'middle' }, W2 < 520 ? 'Difference, in standard deviations' : 'Difference between fast and slow, in standard deviations')
   for (const o of dots) { o.x = x(o.d); o.y = y(o.up); o.el.setAttribute('cx', o.x); o.el.setAttribute('cy', o.y) }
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
  svg.addEventListener('pointermove', e => { const o = nearest(e); if (o !== on) point(o) }); svg.addEventListener('pointerdown', e => point(nearest(e))); svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(null) }); svg.addEventListener('blur', () => point(null))
  svg.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (e.key === 'Escape') return point(null); if (!s || !pass.length) return; e.preventDefault(); const i = pass.indexOf(on); point(pass[i < 0 ? (s > 0 ? 0 : pass.length - 1) : (i + s + pass.length) % pass.length]) })
  dBar.addEventListener('input', judge); pBar.addEventListener('input', judge); $('#mine').addEventListener('click', () => { dBar.value = .8; pBar.value = 3; judge(); dBar.focus() })
  $('#found tbody').append(...found.map(o => { const r = document.createElement('tr'), first = document.createElement('td'); first.append(Object.assign(document.createElement('b'), { textContent: o.short }), Object.assign(document.createElement('span'), { textContent: o.name })); r.append(first, ...[o.d.toFixed(2).replace('-', '−'), o.p.toFixed(3), o.rho.toFixed(2).replace('-', '−') + (o.q < .05 ? ' *' : ''), o.rank <= 5 ? '5, 7 and 10' : o.rank <= 7 ? '7 and 10' : o.rank <= 10 ? '10' : 'None'].map(s => Object.assign(document.createElement('td'), { textContent: s }))); return r }))
  const star = document.createElement('p'); star.className = 'fine'; star.textContent = '* Holds up after correcting across the 22.'; $('#found').parentElement.after(star)
  // How each panel did, person by person and run by run
  const strip = $('#strip'), chart = make('svg', strip, { role: 'img' }), tip2 = tipFor(strip), sizes = [5, 7, 10]; let chosen = 5
  function panel() {
   const h = A.hits[chosen], G = $('#guess'); G.replaceChildren(...[['fast', 'fast', h.fast, 10], ['slow', 'slow', h.slow, 22]].map(([k, w, n, of]) => { const d = document.createElement('div'), p = document.createElement('p'), r = document.createElement('div'); d.className = k; p.append(Object.assign(document.createElement('b'), { textContent: `${n} of ${of}` }), ` ${w} progressors`); r.className = 'row'; r.innerHTML = '<i></i>'.repeat(n) + '<i class="miss"></i>'.repeat(of - n); d.append(p, r); return d })); G.setAttribute('aria-label', `With ${chosen} proteins the model got ${h.fast} of 10 fast progressors and ${h.slow} of 22 slow progressors right`)
   $('#inPanel').textContent = found.slice(0, chosen).map(o => o.short).join(', ') + '.'
   const W = strip.clientWidth, row = 62, H = row * 3 + 50, L = 92, R = 14, X = v => L + (v - .5) / .5 * (W - L - R); chart.setAttribute('viewBox', `0 0 ${W} ${H}`); chart.setAttribute('height', H); chart.replaceChildren(); chart.setAttribute('aria-label', sizes.map(k => `${k} proteins: average score ${A.hits[k].mean.toFixed(3)}, give or take ${A.hits[k].sd.toFixed(3)}`).join('. '))
   for (const v of [.5, .6, .7, .8, .9, 1]) { make('line', chart, { class: 'grid', x1: X(v), x2: X(v), y1: 4, y2: row * 3 + 8 }); make('text', chart, { x: X(v), y: row * 3 + 28, 'text-anchor': v === 1 ? 'end' : v === .5 ? 'start' : 'middle' }, v.toFixed(1)); if (v === .5 || v === 1) make('text', chart, { x: X(v), y: row * 3 + 46, 'text-anchor': v === 1 ? 'end' : 'start' }, v === 1 ? 'Perfect' : 'Coin flip') }
   sizes.forEach((k, i) => { const Y = i * row + 40, me = k === chosen, col = me ? 'var(--pine)' : 'var(--quiet)'; make('text', chart, { x: 0, y: Y + 5, class: me ? 'strong' : '' }, `${k} proteins`); let last = -99, side = 0
    for (const [v, n] of A.auc[k].map((v, n) => [v, n + 1]).sort((a, b) => a[0] - b[0])) { const cx = X(v); side = cx - last < 11 ? side >= 0 ? -1 : 1 : 0; last = cx; const c = make('circle', chart, { cx, cy: Y + side * 6, r: 5.5, fill: col, stroke: 'var(--paper)', 'stroke-width': 2 }), hit = make('circle', chart, { cx, cy: Y + side * 6, r: 12, fill: 'transparent' }); hit.addEventListener('pointerenter', () => tip2.show(cx, Y - 8, v.toFixed(3), `${k} proteins, run ${n}`)); hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip2.hide() }); void c }
    const m = X(A.hits[k].mean); make('line', chart, { x1: m, x2: m, y1: Y - 17, y2: Y + 17, stroke: me ? 'var(--ink)' : 'var(--quiet)', 'stroke-width': 2.5 }); make('text', chart, { x: m, y: Y - 22, 'text-anchor': 'middle', class: me ? 'strong' : '' }, A.hits[k].mean.toFixed(3)) })
  }
  for (const r of document.querySelectorAll('[name=panel]')) r.addEventListener('change', () => { chosen = +r.value; panel() })
  let wide = 0; const redo = () => { if (at.clientWidth === wide) return; wide = at.clientWidth; frame(); panel() }; new ResizeObserver(redo).observe(at); redo(); document.fonts?.ready.then(() => { frame(); panel() })
 }

 // ───────── One dot for every hour on the phone
 const dots = $('#dots'); if (dots) dots.innerHTML = '<i></i>'.repeat(150)

 // ───────── The email, once there is one
 if (window.EMAIL) { const w = $('#write'); w.href = 'mailto:' + window.EMAIL; w.hidden = false; $('[data-mail]').textContent = window.EMAIL + '  ·  github.com/princeote' }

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

 // ───────── The menu marks where you are
 const links = [...document.querySelectorAll('.bar nav a')], parts = links.map(a => document.querySelector(a.getAttribute('href')))
 const mark = () => { const y = innerHeight * .35; let k = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) k = i }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = parts.length - 1; links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }
 addEventListener('scroll', mark, { passive: true }); mark()
})()
