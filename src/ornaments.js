/**
 * Vintage botanical SVG ornaments and gentle ambient snowfall canvas.
 */

export const SPRUCE_CREST_SVG = `
<svg viewBox="0 0 220 74" width="196" height="66" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <!-- Left spruce bough -->
  <path d="M106 42 C82 38, 52 38, 16 48" stroke="#2d543c" stroke-width="2" stroke-linecap="round"/>
  <g stroke="#396649" stroke-width="1.5" stroke-linecap="round">
    <path d="M92 40 L84 28"/><path d="M90 41 L82 52"/>
    <path d="M76 39 L67 25"/><path d="M75 40 L66 53"/>
    <path d="M60 40 L51 27"/><path d="M59 41 L50 55"/>
    <path d="M44 42 L36 31"/><path d="M43 43 L35 56"/>
    <path d="M29 45 L22 36"/><path d="M28 46 L21 57"/>
  </g>
  <!-- Right spruce bough -->
  <path d="M114 42 C138 38, 168 38, 204 48" stroke="#2d543c" stroke-width="2" stroke-linecap="round"/>
  <g stroke="#396649" stroke-width="1.5" stroke-linecap="round">
    <path d="M128 40 L136 28"/><path d="M130 41 L138 52"/>
    <path d="M144 39 L153 25"/><path d="M145 40 L154 53"/>
    <path d="M160 40 L169 27"/><path d="M161 41 L170 55"/>
    <path d="M176 42 L184 31"/><path d="M177 43 L185 56"/>
    <path d="M191 45 L198 36"/><path d="M192 46 L199 57"/>
  </g>
  <!-- Golden teacup emblem in center -->
  <circle cx="110" cy="40" r="22" fill="#f7f0e0" stroke="#c9a45c" stroke-width="1.8"/>
  <circle cx="110" cy="40" r="18" fill="none" stroke="#c9a45c" stroke-width="0.8" stroke-dasharray="2 2"/>
  <path d="M100 37 h16 v5 a8 8 0 0 1-16 0 z" fill="#c9a45c" fill-opacity="0.22" stroke="#9a7838" stroke-width="1.6"/>
  <path d="M116 39 h3 a2.5 2.5 0 0 1 0 5 h-3" stroke="#9a7838" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M97 50 h22" stroke="#9a7838" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M105 33 c0-3 2.5-3 2.5-6 M111 33 c0-3 2.5-3 2.5-6" stroke="#c9a45c" stroke-width="1.3" stroke-linecap="round"/>
  <!-- Crimson berries -->
  <circle cx="83" cy="36" r="2.6" fill="#8b2635"/>
  <circle cx="88" cy="46" r="2.2" fill="#a83344"/>
  <circle cx="137" cy="36" r="2.6" fill="#8b2635"/>
  <circle cx="132" cy="46" r="2.2" fill="#a83344"/>
  <!-- Top golden star -->
  <path d="M110 7 L112 13 L118 15 L112 17 L110 23 L108 17 L102 15 L108 13 Z" fill="#c9a45c"/>
</svg>
`;

export const DOOR_FILIGREE_SVG = `
<svg class="door-filigree" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="7" y="7" width="106" height="106" rx="9" stroke="currentColor" stroke-width="1" stroke-opacity="0.55"/>
  <rect x="12" y="12" width="96" height="96" rx="6" stroke="currentColor" stroke-width="0.6" stroke-opacity="0.35" stroke-dasharray="2 2"/>
  <circle cx="15" cy="15" r="2" fill="currentColor" fill-opacity="0.6"/>
  <circle cx="105" cy="15" r="2" fill="currentColor" fill-opacity="0.6"/>
  <circle cx="15" cy="105" r="2" fill="currentColor" fill-opacity="0.6"/>
  <circle cx="105" cy="105" r="2" fill="currentColor" fill-opacity="0.6"/>
</svg>
`;

export function initAmbientSnow(canvas) {
  if (!canvas) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let flakes = [];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    const count = Math.min(52, Math.max(22, Math.floor(width / 28)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      vy: 0.22 + Math.random() * 0.45,
      vx: -0.15 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.34,
    }));
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  function tick() {
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.phase += 0.008;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * 0.18;
      if (f.y > height + 6) {
        f.y = -6;
        f.x = Math.random() * width;
      }
      if (f.x < -6) f.x = width + 6;
      if (f.x > width + 6) f.x = -6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(247, 240, 224, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
