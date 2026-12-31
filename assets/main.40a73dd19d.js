// Shared behaviour for every page.

// Header state and floating WhatsApp button
const header = document.querySelector('.header');
const waFloat = document.querySelector('.wa-float');
const hero = document.querySelector('.hero');
function onScroll() {
  header.classList.toggle('is-scrolled', window.scrollY > 10);
  if (waFloat) {
    const threshold = hero ? hero.offsetHeight * 0.6 : 120;
    waFloat.classList.toggle('is-visible', window.scrollY > threshold);
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu and services menu
const toggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
const navItem = nav.querySelector('[data-nav-item]');
const caret = nav.querySelector('.nav__caret');

function setServices(open) {
  navItem.classList.toggle('is-open', open);
  caret.setAttribute('aria-expanded', String(open));
}
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (!open) setServices(false);
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
caret.addEventListener('click', () => setServices(!navItem.classList.contains('is-open')));
nav.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.header__pill')) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenu(false);
});

// Reveal on scroll, with a soft stagger between neighbours
const items = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, i) => {
          const el = entry.target;
          el.style.transitionDelay = `${Math.min(i, 4) * 90}ms`;
          el.classList.add('is-visible');
          io.unobserve(el);
          // Hand back to each component's own hover transition once revealed.
          window.setTimeout(() => {
            el.classList.add('is-done');
            el.style.transitionDelay = '';
          }, 1400);
        });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  items.forEach((el) => io.observe(el));
} else {
  items.forEach((el) => el.classList.add('is-visible'));
}

// Home slideshow: photos 2 to 5 load only after the page has finished loading,
// so on slow connections the first screen gets the full connection.
const deferredImages = document.querySelectorAll('img[data-src]');
if (deferredImages.length) {
  const loadDeferred = () =>
    deferredImages.forEach((image) => {
      if (image.dataset.srcset) image.srcset = image.dataset.srcset;
      image.src = image.dataset.src;
    });
  if (document.readyState === 'complete') setTimeout(loadDeferred, 300);
  else window.addEventListener('load', () => setTimeout(loadDeferred, 300), { once: true });
}

// Patient review carousel
document.querySelectorAll('[data-reviews]').forEach((carousel) => {
  const track = carousel.querySelector('.testimonials');
  const arrows = carousel.querySelectorAll('.t-arrow');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    const max = track.scrollWidth - track.clientWidth - 2;
    carousel.classList.toggle('is-static', max <= 0);
    arrows.forEach((button) => {
      button.disabled = button.dataset.dir === '-1' ? track.scrollLeft <= 2 : track.scrollLeft >= max;
    });
  }

  arrows.forEach((button) => {
    button.addEventListener('click', () => {
      const card = track.querySelector('.testimonial');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({ left: (card.getBoundingClientRect().width + gap) * Number(button.dataset.dir), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// FAQ accordion
document.querySelectorAll('[data-accordion]').forEach((accordion) => {
  accordion.addEventListener('click', (e) => {
    const button = e.target.closest('.faq__button');
    if (!button) return;
    const willOpen = button.getAttribute('aria-expanded') !== 'true';
    accordion.querySelectorAll('.faq__button').forEach((other) => {
      other.setAttribute('aria-expanded', 'false');
      other.closest('.faq__item').classList.remove('is-open');
    });
    if (willOpen) {
      button.setAttribute('aria-expanded', 'true');
      button.closest('.faq__item').classList.add('is-open');
    }
  });
});

// Booking form to WhatsApp
const form = document.getElementById('bookingForm');
if (form) {
  const errorEl = document.getElementById('formError');
  const consentField = document.getElementById('consentField');
  const privacyField = document.getElementById('privacyField');
  const guardianField = document.getElementById('guardianField');
  const guardianInput = guardianField.querySelector('input');
  const ageInput = form.elements.age;
  const serviceSelect = form.elements.service;
  const keyTerms = form.querySelector('[data-key-terms]');
  const keyTermsToggle = keyTerms.querySelector('.key-terms__toggle');

  function setKeyTerms(open) {
    keyTerms.classList.toggle('is-open', open);
    keyTermsToggle.setAttribute('aria-expanded', String(open));
  }
  keyTermsToggle.addEventListener('click', () => setKeyTerms(!keyTerms.classList.contains('is-open')));

  const requested = new URLSearchParams(window.location.search).get('service');
  if (requested && [...serviceSelect.options].some((o) => o.value === requested)) {
    serviceSelect.value = requested;
  }

  function syncGuardian() {
    const age = Number(ageInput.value);
    const isMinor = ageInput.value !== '' && age > 0 && age < 18;
    guardianField.hidden = !isMinor;
    guardianInput.disabled = !isMinor;
  }
  ageInput.addEventListener('input', syncGuardian);
  syncGuardian();

  form.addEventListener('input', (e) => {
    const field = e.target.closest('.field, .consent');
    if (field) field.classList.remove('is-invalid');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    let firstInvalid = null;

    form.querySelectorAll('.field input, .field select, .field textarea').forEach((input) => {
      if (input.disabled) return;
      input.value = input.value.trim();
      let valid = input.checkValidity();
      if (input.name === 'phone' && input.value) {
        valid = valid && input.value.replace(/\D/g, '').length >= 10;
      }
      input.closest('.field').classList.toggle('is-invalid', !valid);
      if (!valid && !firstInvalid) firstInvalid = input;
    });

    const consent = form.elements.consent;
    const privacy = form.elements.privacy;
    consentField.classList.toggle('is-invalid', !consent.checked);
    privacyField.classList.toggle('is-invalid', !privacy.checked);
    if (!consent.checked && !firstInvalid) {
      firstInvalid = consent;
      setKeyTerms(true);
    }
    if (!privacy.checked && !firstInvalid) firstInvalid = privacy;

    if (firstInvalid) {
      errorEl.textContent =
        firstInvalid === consent || firstInvalid === privacy
          ? 'Please read and accept both agreements to continue.'
          : 'Please fill in all required fields correctly.';
      firstInvalid.focus();
      return;
    }

    const d = new FormData(form);
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const lines = [
      'Hello PreVitaZen, I would like to book a consultation.',
      '',
      `*Name:* ${d.get('name')}`,
      `*Service:* ${serviceSelect.selectedOptions[0].text}`,
      `*Age:* ${d.get('age')}`,
    ];
    if (d.get('guardian')) lines.push(`*Parent/Guardian:* ${d.get('guardian')}`);
    lines.push(`*Gender:* ${d.get('gender')}`, `*Contact:* ${d.get('phone')}`);
    if (d.get('email')) lines.push(`*Email:* ${d.get('email')}`);
    if (d.get('occupation')) lines.push(`*Occupation:* ${d.get('occupation')}`);
    if (d.get('marital')) lines.push(`*Marital Status:* ${d.get('marital')}`);
    lines.push(`*Location:* ${d.get('address')}`);
    if (d.get('reference')) lines.push(`*Reference:* ${d.get('reference')}`);
    lines.push(
      '',
      `*Terms & Health Disclaimer accepted:* Yes, version ${form.dataset.termsVersion}, on ${today}`,
      `*Privacy Policy and data consent:* Yes, version ${form.dataset.termsVersion}, on ${today}`,
    );

    const url = `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
  });
}

// Welcome centrepiece: Paper Pond (home page only, src/partials/welcome.html).
// The paper layers (the <template> elements) are rasterised, composed into one scene canvas,
// and a WebGL shader shows that scene above the waterline and its reflection below.
// The scene folds up out of the water when it scrolls into view, the paper sun turns once
// every 4 minutes, the cursor ripples the water and a click floats a paper lotus lamp.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const H = 0.6;              // waterline, from the top of the stage
  const EDGE = 0.915;         // radius of the round window, as a share of the half-width
  const MAXR = 16, MAXL = 6;  // ripples and lamps the shader knows about
  const DEG = Math.PI / 180;
  const SUN_SPIN = 240;        // seconds per turn of the paper sun: 4 minutes, 1.5 degrees a second

  const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const backOut = (t) => { const c1 = 1.3, c3 = c1 + 1; return t <= 0 ? 0 : 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };

  /* ---------- Paper ---------- */
  // Layers are rasterised at the canvas's own pixel size, so the paper stays as crisp as the vector pop-up.
  async function rasterise(tpl, S) {
    const svg = tpl.content.querySelector('svg').cloneNode(true);
    svg.setAttribute('width', S);
    svg.setAttribute('height', S);
    // A data: URL, because the Content Security Policy allows data: images but not blob: ones.
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    await img.decode();
    const c = canvasOf(S);
    c.getContext('2d').drawImage(img, 0, 0, S, S);
    return c;
  }

  // The layer's shadow (or glow) alone: draw it far off-canvas and keep only the offset shadow.
  function shadowOf(src, colour, blur) {
    const S = src.width, c = canvasOf(S), g = c.getContext('2d');
    g.shadowColor = colour;
    g.shadowBlur = blur;
    g.shadowOffsetX = S;
    g.drawImage(src, -S, 0);
    return c;
  }

  function paintSky(S) {
    const c = canvasOf(S), g = c.getContext('2d');
    g.scale(S / 400, S / 400);
    const sky = g.createRadialGradient(200, 140, 0, 200, 140, 270);
    sky.addColorStop(0, '#fff6da');
    sky.addColorStop(0.15, '#f6dfa3');
    sky.addColorStop(0.33, '#d6d898');
    sky.addColorStop(0.57, '#94b673');
    sky.addColorStop(1, '#3d7a48');
    g.fillStyle = sky;
    g.fillRect(0, 0, 400, 400);
    return c;
  }

  // Paper tooth: fine speckle, soft mottling and a few fibres, used with multiply.
  function paintGrain() {
    const n = 512, c = canvasOf(n), g = c.getContext('2d');
    let seed = 20231;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const img = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v = 255 - rnd() * 18;
      img.data[i * 4] = v; img.data[i * 4 + 1] = v * 0.988; img.data[i * 4 + 2] = v * 0.955; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const m = canvasOf(32), mg = m.getContext('2d'), mi = mg.createImageData(32, 32);
    for (let i = 0; i < 32 * 32; i++) { const v = 200 + rnd() * 55; mi.data[i * 4] = mi.data[i * 4 + 1] = mi.data[i * 4 + 2] = v; mi.data[i * 4 + 3] = 255; }
    mg.putImageData(mi, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.2;
    g.imageSmoothingQuality = 'high';
    g.drawImage(m, 0, 0, n, n);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.09;
    g.strokeStyle = '#6b5a3a';
    g.lineWidth = 0.7;
    for (let i = 0; i < 220; i++) {
      const x = rnd() * n, y = rnd() * n, a = rnd() * Math.PI, l = 5 + rnd() * 14;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 5, y + Math.sin(a) * l * 0.5 + (rnd() - 0.5) * 5, x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    return c;
  }

  /* ---------- Paper lotus lamps ---------- */
  const SQ = 0.3;                         // how flat the water plane looks from this angle
  const BACK = [270, 234, 306, 198, 342]; // far petals first
  const FRONT = [30, 150, 70, 110];

  function leaf(g, a, u) {
    const c = Math.cos(a * DEG), s = Math.sin(a * DEG), L = 1.2 * u, w = 0.34 * u;
    const tx = c * L, ty = s * L * SQ;
    g.fillStyle = '#3b8350';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(c * L * 0.5 - s * w, (s * L * 0.5 + c * w) * SQ, tx, ty); g.closePath(); g.fill();
    g.fillStyle = '#28673a';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(c * L * 0.5 + s * w, (s * L * 0.5 - c * w) * SQ, tx, ty); g.closePath(); g.fill();
  }

  // An upright folded petal: two halves either side of the crease, the left one catching the light.
  function petal(g, phi, height, half, u, light, shade) {
    if (u <= 0) return;
    const c = Math.cos(phi * DEG), s = Math.sin(phi * DEG);
    const bx = c * 0.4, by = s * 0.4 * SQ;
    const tx = bx + c * 0.55 * u, ty = by + (s * 0.55 * SQ - height) * u;
    let ax = tx - bx, ay = ty - by;
    const len = Math.hypot(ax, ay) || 1;
    ax /= len; ay /= len;
    const px = -ay * half * u * 1.6, py = ax * half * u * 1.6;
    const mx = bx + (tx - bx) * 0.45, my = by + (ty - by) * 0.45;
    g.fillStyle = light;
    g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(mx - px, my - py, tx, ty); g.closePath(); g.fill();
    g.fillStyle = shade;
    g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(mx + px, my + py, tx, ty); g.closePath(); g.fill();
  }

  function lampBody(g, age, withLeaves) {
    if (withLeaves) for (let k = 0; k < 6; k++) leaf(g, k * 60 + 30, backOut(clamp01(age / 0.5)));
    BACK.forEach((phi, i) => petal(g, phi, 0.95, 0.24, backOut(clamp01((age - 0.15 - i * 0.05) / 0.5)), '#fdf1ea', '#efc3cd'));
    const cup = clamp01((age - 0.1) / 0.3);
    if (cup > 0) {
      g.globalAlpha *= cup;
      const wax = g.createLinearGradient(-0.15, 0, 0.15, 0);
      wax.addColorStop(0, '#fff8e6'); wax.addColorStop(1, '#e3cfa8');
      g.fillStyle = wax;
      g.fillRect(-0.15, -0.42, 0.3, 0.36);
      g.fillStyle = '#fffaf0';
      g.beginPath(); g.ellipse(0, -0.42, 0.15, 0.045, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha /= cup;
    }
    FRONT.forEach((phi, i) => petal(g, phi, 0.62, 0.26, backOut(clamp01((age - 0.35 - i * 0.05) / 0.5)), '#f8e2e2', '#e5aebb'));
  }

  function drawLamp(g, L, t) {
    const age = t - L.born;
    const on = clamp01((age - 0.9) / 0.4) * L.fade;
    g.save();
    g.globalAlpha = L.fade;
    // Contact shadow on the water.
    const sh = g.createRadialGradient(0, 0.05, 0, 0, 0.05, 1.3);
    sh.addColorStop(0, 'rgba(0, 18, 8, .45)'); sh.addColorStop(1, 'rgba(0, 18, 8, 0)');
    g.save(); g.scale(1, 0.3); g.fillStyle = sh; g.beginPath(); g.arc(0, 0.15, 1.3, 0, Math.PI * 2); g.fill(); g.restore();
    // A faint mirrored body; the flame's own reflection is drawn by the shader.
    g.save(); g.translate(0, 0.22); g.scale(1, -0.7); g.globalAlpha = 0.2 * L.fade; lampBody(g, age, false); g.restore();
    lampBody(g, age, true);
    if (on > 0) {
      const f = 1 + Math.sin(t * 13 + L.ph) * 0.06 + Math.sin(t * 7.3 + L.ph * 2) * 0.05 + Math.sin(t * 23.1) * 0.02;
      const h = 0.5 * f * on, w = 0.11 * on, base = -0.47, sway = Math.sin(t * 3.1 + L.ph) * 0.035 * on;
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 0.025;
      g.beginPath(); g.moveTo(0, -0.42); g.lineTo(0.008, base + 0.02); g.stroke();
      const fl = g.createRadialGradient(0, base - h * 0.25, 0, 0, base - h * 0.35, h * 0.8);
      fl.addColorStop(0, '#fffdf0'); fl.addColorStop(0.35, '#ffe39a'); fl.addColorStop(0.75, '#ff9d3c'); fl.addColorStop(1, 'rgba(255, 120, 40, 0)');
      g.fillStyle = fl;
      g.beginPath();
      g.moveTo(0, base);
      g.bezierCurveTo(w, base - 0.04, w * 0.9 + sway * 0.4, base - h * 0.55, sway, base - h);
      g.bezierCurveTo(-w * 0.9 + sway * 0.4, base - h * 0.55, -w, base - 0.04, 0, base);
      g.fill();
      // Warm light on the paper and the water around it.
      g.globalCompositeOperation = 'lighter';
      const glow = g.createRadialGradient(0, base - h * 0.4, 0, 0, base - h * 0.4, 1.7);
      glow.addColorStop(0, `rgba(255, 196, 110, ${0.42 * on * f})`); glow.addColorStop(0.4, `rgba(255, 170, 80, ${0.14 * on})`); glow.addColorStop(1, 'rgba(255, 160, 70, 0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(0, base - h * 0.4, 1.7, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    return on;
  }

  /* ---------- Water ---------- */
  const VS = 'attribute vec2 a; varying vec2 v; void main(){ v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }';
  const FS = `
precision highp float;
varying vec2 v;
uniform sampler2D uScene;
uniform float uTime, uH, uPx;
uniform vec4 uRip[${MAXR}];
uniform vec4 uLamp[${MAXL}];
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 uv = v;
  float r = length(uv - 0.5) * 2.0;
  float alpha = 1.0 - smoothstep(${EDGE} - uPx * 2.0, ${EDGE}, r);
  vec3 col;
  if (uv.y >= uH) {
    col = texture2D(uScene, uv).rgb;
  } else {
    float depth = (uH - uv.y) / uH;            // 0 at the waterline, 1 at the bottom
    float persp = 0.12 + depth;
    vec2 n = vec2(0.0);
    n.y += sin(uv.y * 65.0 / persp - uTime * 1.2 + sin(uv.x * 9.0 + uTime * 0.4) * 1.5) * 0.003 * depth;
    n.x += sin(uv.x * 34.0 + uTime * 0.7 + uv.y * 40.0) * 0.0016 * depth;
    for (int i = 0; i < ${MAXR}; i++) {
      vec4 rp = uRip[i];
      float age = uTime - rp.z;
      if (rp.w <= 0.0 || age < 0.0 || age > 6.0) continue;
      vec2 d = (uv - rp.xy) * vec2(1.0, 2.8);
      float dist = length(d);
      float band = dist - age * 0.16;
      float wave = sin(band * 95.0) * exp(-band * band * 900.0) * exp(-age * 0.75) * rp.w;
      n += (d / max(dist, 1e-4)) * wave * 0.034;
    }
    vec2 ruv = vec2(uv.x, 2.0 * uH - uv.y) + n;
    ruv.y = clamp(ruv.y, uH + 0.002, 0.999);
    float b = 0.0012 + 0.0035 * depth;
    vec3 refl = (texture2D(uScene, ruv).rgb * 2.0
      + texture2D(uScene, ruv + vec2(b, 0.0)).rgb + texture2D(uScene, ruv - vec2(b, 0.0)).rgb
      + texture2D(uScene, clamp(ruv + vec2(0.0, b * 1.6), 0.0, 0.999)).rgb) / 5.0;
    vec3 deep = vec3(0.012, 0.09, 0.055);
    col = mix(deep, refl * vec3(0.84, 0.93, 0.86), mix(0.86, 0.5, depth));
    // Glitter under the paper sun.
    float path = exp(-pow((uv.x - 0.5 + n.x * 6.0) * mix(14.0, 4.0, depth), 2.0));
    vec2 cell = vec2(uv.x * 90.0, uv.y * 78.0 / persp);
    vec2 id = floor(cell), f = fract(cell) - 0.5;
    float h = hash(id);
    float streak = smoothstep(0.5, 0.0, abs(f.x) * 1.4) * smoothstep(0.5, 0.15, abs(f.y) * 3.0);
    float twinkle = pow(0.5 + 0.5 * sin(uTime * (1.5 + h * 3.0) + h * 40.0), 6.0) * step(0.6, h);
    col += vec3(1.0, 0.92, 0.66) * path * streak * twinkle * (0.35 + length(n) * 30.0) * (1.0 - depth * 0.5);
    // Lamp light: a broken column of light under each flame and a soft pool around it.
    for (int i = 0; i < ${MAXL}; i++) {
      vec4 L = uLamp[i];
      if (L.z <= 0.0) continue;
      float below = L.y - uv.y;
      float dx = uv.x - L.x + n.x * 5.0;
      float w = 0.009 * L.w;
      float column = exp(-dx * dx / (w * w)) * smoothstep(-0.006, 0.012, below) * exp(-max(below, 0.0) / (0.1 * L.w));
      float shimmer = 0.5 + 0.5 * sin(uv.y * 620.0 / persp + uTime * 2.6 + L.x * 40.0 + n.y * 500.0);
      vec2 hd = (uv - L.xy) * vec2(1.0, 2.6);
      float pool = exp(-dot(hd, hd) / (0.0018 * L.w * L.w));
      col += vec3(1.0, 0.66, 0.3) * L.z * (column * (0.2 + 0.8 * shimmer) * 0.75 + pool * 0.3);
    }
    col = mix(col, vec3(0.97, 0.88, 0.62), exp(-depth * 40.0) * 0.3);
  }
  col *= 1.0 - smoothstep(0.62, ${EDGE}, r) * 0.28;
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col * alpha, alpha);
}`;

  async function mount(stage) {
    const glCanvas = stage.querySelector('.pw__gl');
    const lampCanvas = stage.querySelector('.pw__lamps');
    const lg = lampCanvas.getContext('2d');
    const templates = [...stage.querySelectorAll('template[data-pw-layer]')];
    const grainTile = paintGrain();
    const scene = canvasOf(2), sg = scene.getContext('2d');
    // S: scene size in pixels, K: pixels per 400-unit box, HY: the waterline in pixels.
    let S = 0, K = 1, HY = 0, layers = [], sky, grain, texSize = 0;
    const sizeNow = () => Math.max(256, Math.round(stage.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    async function build(size) {
      const k = size / 400;
      const next = await Promise.all(templates.map(async (tpl) => {
        const img = await rasterise(tpl, size);
        const glow = tpl.hasAttribute('data-glow');
        return { img, glow, depth: +tpl.dataset.depth, shadow: glow ? shadowOf(img, 'rgba(255, 242, 196, .75)', 8 * k) : shadowOf(img, 'rgba(6, 34, 14, .42)', 4 * k) };
      }));
      S = size; K = k; HY = 400 * H * K;
      layers = next;
      sky = paintSky(S);
      scene.width = scene.height = S;
      grain = sg.createPattern(grainTile, 'repeat');
    }
    await build(sizeNow());

    // popT: seconds since the fold-up began (negative: not yet). cur: eased pointer, -1..1.
    // spin: the paper sun's turn, in radians, around its own centre (200, 140 in the 400 box).
    function compose(popT, cur, spin) {
      sg.save();
      sg.beginPath(); sg.rect(0, 0, S, HY + 8 * K); sg.clip();
      sg.drawImage(sky, 0, 0);
      layers.forEach((L, i) => {
        const u = popT < 0 ? 0 : clamp01((popT - i * 0.12) / 1.05);
        if (u <= 0) return;
        sg.save();
        sg.globalAlpha = clamp01(u * 4);
        // Every layer is hinged at the waterline, so the scene folds up out of the pond.
        sg.translate(cur.x * L.depth * 7 * K, HY + cur.y * L.depth * 1.6 * K);
        sg.scale(1, backOut(u));
        sg.translate(0, -HY);
        if (L.glow) { sg.translate(200 * K, 140 * K); sg.rotate(spin); sg.translate(-200 * K, -140 * K); sg.drawImage(L.shadow, 0, 0); }
        else sg.drawImage(L.shadow, 0.6 * K, 3 * K);
        sg.drawImage(L.img, 0, 0);
        sg.restore();
      });
      sg.globalCompositeOperation = 'multiply';
      sg.fillStyle = grain;
      sg.fillRect(0, 0, S, HY + 8 * K);
      sg.restore();
    }

    const gl = glCanvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    const state = { visible: false, popStart: reduced ? -100 : null, wantPop: false, clock: 0 };
    const cur = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
    const lamps = [];
    const ripples = new Float32Array(MAXR * 4);
    const lampU = new Float32Array(MAXL * 4);
    let next = 0;
    const addRipple = (x, y, strength) => { ripples.set([x, y, state.clock, strength], next * 4); next = (next + 1) % MAXR; };

    let draw;
    if (gl) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const u = Object.fromEntries(['uScene', 'uTime', 'uH', 'uPx', 'uRip', 'uLamp'].map((n) => [n, gl.getUniformLocation(prog, n)]));
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(u.uScene, 0);
      gl.uniform1f(u.uH, 1 - H);
      draw = (sceneChanged) => {
        if (sceneChanged) {
          if (texSize !== S) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene); texSize = S; }
          else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, scene);
        }
        gl.uniform1f(u.uPx, 2 / glCanvas.width);
        gl.uniform1f(u.uTime, state.clock);
        gl.uniform4fv(u.uRip, ripples);
        gl.uniform4fv(u.uLamp, lampU);
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
    } else {
      // No WebGL: the paper scene with a plain mirrored reflection.
      const g2 = glCanvas.getContext('2d');
      draw = () => {
        const w = glCanvas.width, hy = w * H;
        g2.clearRect(0, 0, w, w);
        g2.save();
        g2.beginPath(); g2.arc(w / 2, w / 2, (w / 2) * EDGE, 0, Math.PI * 2); g2.clip();
        g2.drawImage(scene, 0, 0, S, HY, 0, 0, w, hy);
        g2.translate(0, hy * 2); g2.scale(1, -1);
        g2.globalAlpha = 0.7;
        g2.drawImage(scene, 0, 0, S, HY, 0, 0, w, hy);
        g2.restore();
        g2.fillStyle = 'rgba(3, 26, 15, .35)';
        g2.fillRect(0, hy, w, w - hy);
      };
    }

    let rebuild = 0;
    const resize = () => {
      const size = sizeNow();
      if (glCanvas.width !== size) { glCanvas.width = glCanvas.height = size; lampCanvas.width = lampCanvas.height = size; }
      if (Math.abs(size - S) > 2) {
        clearTimeout(rebuild);
        rebuild = setTimeout(() => build(size).then(() => { composed = false; if (reduced) requestAnimationFrame(frame); }).catch((err) => console.error('[data-paperwater] resize', err)), 200);
      }
    };

    function release(x, y, born = state.clock) {
      lamps.push({ x, y: Math.max(0.68, Math.min(0.8, y)), born, ph: Math.random() * 6.28, vx: 0.0035 + Math.random() * 0.0025, wake: born + 2.5, fade: 1, dying: 0 });
      if (born === state.clock) addRipple(x, 1 - lamps[lamps.length - 1].y, 1.2);
      const alive = lamps.filter((l) => !l.dying);
      if (alive.length > 5) alive[0].dying = state.clock;
    }

    function drawLamps(dt) {
      const w = lampCanvas.width, t = state.clock;
      lg.clearRect(0, 0, w, w);
      lg.save();
      lg.beginPath(); lg.arc(w / 2, w / 2, (w / 2) * EDGE, 0, Math.PI * 2); lg.clip();
      lampU.fill(0);
      for (let i = lamps.length - 1; i >= 0; i--) {
        const L = lamps[i];
        L.x += L.vx * dt;
        if (L.dying) L.fade = clamp01(1 - (t - L.dying) / 2);
        if (L.x > 1.06 || L.fade <= 0) lamps.splice(i, 1);
        else if (!reduced && t > L.wake) { addRipple(L.x, 1 - L.y, 0.22); L.wake = t + 3 + Math.random(); }
      }
      [...lamps].sort((p, q) => p.y - q.y).forEach((L, i) => {
        const d = (L.y - H) / (1 - H);
        const R = w * (0.024 + 0.03 * d);
        lg.save();
        lg.translate(L.x * w, L.y * w + Math.sin(t * 1.3 + L.ph) * R * 0.04);
        lg.rotate(Math.sin(t * 0.8 + L.ph) * 0.04);
        lg.scale(R, R);
        const on = drawLamp(lg, L, t);
        lg.restore();
        if (i < MAXL) lampU.set([L.x, 1 - L.y, on * (0.9 + Math.sin(t * 13 + L.ph) * 0.08), 0.6 + 0.8 * d], i * 4);
      });
      lg.restore();
    }

    const stageUV = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    };
    const inWater = (x, y) => y > H + 0.012 && Math.hypot(x - 0.5, y - 0.5) * 2 < EDGE - 0.02;
    let last = { x: -1, y: -1, t: -10 }, lastTouch = -10;
    if (!reduced) {
      stage.addEventListener('pointermove', (e) => {
        const [x, y] = stageUV(e);
        aim.x = x * 2 - 1; aim.y = y * 2 - 1;
        if (inWater(x, y) && (Math.hypot(x - last.x, y - last.y) > 0.05 || state.clock - last.t > 0.35)) {
          addRipple(x, 1 - y, 0.8);
          last = { x, y, t: state.clock };
        }
        lastTouch = state.clock;
      });
      stage.addEventListener('pointerleave', () => { aim.x = 0; aim.y = 0; });
      stage.addEventListener('pointerdown', (e) => {
        const [x, y] = stageUV(e);
        if (inWater(x, y)) { release(x, y); lastTouch = state.clock; }
      });
    }

    let raf = 0, t0 = performance.now(), prev = t0, composed = false, lastFold = null, lastSpin = -1, nextDrop = 6, nextLamp = 0, autoLamps = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      state.clock = (now - t0) / 1000;
      const t = state.clock;
      // The fold-up starts on the first frame actually drawn on screen, not when the observer fired.
      if (state.wantPop && state.popStart === null) state.popStart = t;
      const popT = state.popStart === null ? -1 : t - state.popStart;
      cur.x += (aim.x - cur.x) * 0.07;
      cur.y += (aim.y - cur.y) * 0.07;
      const moving = Math.abs(aim.x - cur.x) + Math.abs(aim.y - cur.y) > 0.002;
      // Recompose whenever the fold has moved on since the last compose, even if frames were skipped.
      const fold = popT < 0 ? -1 : Math.min(popT, 1.9);
      // The sun turns so slowly that redrawing it about 30 times a second is plenty.
      const spin = reduced ? 0 : (t / SUN_SPIN) * Math.PI * 2;
      const turning = !reduced && t - lastSpin > 1 / 30;
      const changed = !composed || fold !== lastFold || moving || turning;
      if (changed) {
        compose(popT, cur, spin);
        composed = true;
        lastFold = fold;
        lastSpin = t;
        stage.style.setProperty('--cx', cur.x.toFixed(4));
        stage.style.setProperty('--cy', cur.y.toFixed(4));
      }
      if (!reduced && popT > 1.8) stage.classList.add('is-done');
      // Two lamps are set afloat once the scene stands; another drifts in when it is quiet.
      if (!reduced && popT > 1.5 && autoLamps < 2 && t > nextLamp) {
        release(autoLamps ? 0.62 : 0.34, autoLamps ? 0.75 : 0.71);
        autoLamps++;
        nextLamp = t + 0.9;
      } else if (!reduced && autoLamps >= 2 && t > nextLamp && t - lastTouch > 6 && lamps.filter((l) => !l.dying).length < 2) {
        release(0.14 + Math.random() * 0.14, 0.69 + Math.random() * 0.1);
        nextLamp = t + 10;
      }
      if (!reduced && t > nextDrop) {
        if (t - lastTouch > 4) addRipple(0.3 + Math.random() * 0.4, 0.1 + Math.random() * 0.22, 0.5);
        nextDrop = t + 8 + Math.random() * 6;
      }
      drawLamps(reduced ? 0 : dt);
      draw(changed);
      if (state.visible && !reduced) raf = requestAnimationFrame(frame);
    }

    new IntersectionObserver(([e]) => {
      state.visible = e.isIntersecting;
      if (e.intersectionRatio >= 0.45) state.wantPop = true;
      cancelAnimationFrame(raf);
      if (state.visible && !reduced) { prev = performance.now(); raf = requestAnimationFrame(frame); }
    }, { threshold: [0, 0.45] }).observe(stage);

    new ResizeObserver(() => { resize(); if (reduced) requestAnimationFrame(frame); }).observe(stage);
    resize();
    if (reduced) { release(0.34, 0.71, -100); release(0.62, 0.75, -100); }
    frame(performance.now());
  }

  document.querySelectorAll('[data-paperwater]').forEach((el) => mount(el).catch((err) => console.error('[data-paperwater]', err)));
})();
