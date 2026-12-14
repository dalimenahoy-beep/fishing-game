// Painting fish. One procedural painter serves every species: body, belly,
// tail and fins from the species' colours, then its pattern on top. The same
// painter draws the underwater shadows (flattened to a silhouette), the fish
// leaping on the line, and the portrait on the catch card.

/**
 * Draw `species` centred at (x, y), `length` pixels nose-to-tail, facing
 * `dir` (1 right, -1 left). `wiggle` bends the tail; `silhouette` paints it
 * as a dark shape for underwater.
 */
export function drawFish(ctx, species, x, y, length, dir, wiggle = 0, silhouette = false) {
  const L = length;
  const H = L * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const tailSwing = Math.sin(wiggle) * L * 0.09;
  const body = silhouette ? 'rgba(24,32,52,0.55)' : species.body;
  const belly = silhouette ? 'rgba(24,32,52,0.55)' : species.belly;
  const fin = silhouette ? 'rgba(24,32,52,0.5)' : species.fin;

  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.quadraticCurveTo(-L * 0.52, -H * 0.72 + tailSwing, -L * 0.58, -H * 0.86 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.5, tailSwing * 0.6, -L * 0.58, H * 0.86 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.52, H * 0.72 + tailSwing, -L * 0.34, 0);
  ctx.fill();

  // Body: a tapered oval, deeper toward the head.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.18, -H * 0.78, L * 0.16, -H * 0.66);
  ctx.quadraticCurveTo(L * 0.44, -H * 0.42, L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.44, H * 0.42, L * 0.16, H * 0.66);
  ctx.quadraticCurveTo(-L * 0.18, H * 0.78, -L * 0.42, 0);
  ctx.fill();

  if (!silhouette) {
    // Pale belly.
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.moveTo(-L * 0.36, H * 0.1);
    ctx.quadraticCurveTo(0, H * 0.72, L * 0.42, H * 0.14);
    ctx.quadraticCurveTo(L * 0.2, H * 0.52, -L * 0.1, H * 0.5);
    ctx.quadraticCurveTo(-L * 0.3, H * 0.44, -L * 0.36, H * 0.1);
    ctx.fill();
    paintPattern(ctx, species, L, H);
    // Dorsal and pectoral fins.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-L * 0.12, -H * 0.62);
    ctx.quadraticCurveTo(L * 0.02, -H * 1.06, L * 0.18, -H * 0.6);
    ctx.quadraticCurveTo(L * 0.02, -H * 0.5, -L * 0.12, -H * 0.62);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L * 0.14, H * 0.3);
    ctx.quadraticCurveTo(L * 0.02, H * 0.78, -L * 0.1, H * 0.72);
    ctx.quadraticCurveTo(L * 0.02, H * 0.42, L * 0.14, H * 0.3);
    ctx.fill();
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = Math.max(1.4, L * 0.016);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.52, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(L * 0.36, -H * 0.2, L * 0.034, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c2430';
    ctx.beginPath();
    ctx.arc(L * 0.372, -H * 0.2, L * 0.019, 0, Math.PI * 2);
    ctx.fill();
    if (species.pattern === 'crown') drawCrown(ctx, L, H);
    // Mouth.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(1.4, L * 0.015);
    ctx.beginPath();
    ctx.arc(L * 0.47, H * 0.08, L * 0.05, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The Gilded King's crown, perched above its head — drawn outside the body clip. */
function drawCrown(ctx, L, H) {
  const cx = L * 0.3;
  const cy = -H * 0.62;
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeStyle = '#b97e0e';
  ctx.lineWidth = Math.max(1.4, L * 0.012);
  ctx.beginPath();
  ctx.moveTo(cx - L * 0.085, cy + H * 0.16);
  ctx.lineTo(cx - L * 0.085, cy - H * 0.14);
  ctx.lineTo(cx - L * 0.028, cy + H * 0.02);
  ctx.lineTo(cx, cy - H * 0.24);
  ctx.lineTo(cx + L * 0.028, cy + H * 0.02);
  ctx.lineTo(cx + L * 0.085, cy - H * 0.14);
  ctx.lineTo(cx + L * 0.085, cy + H * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d8433a';
  ctx.beginPath();
  ctx.arc(cx, cy + H * 0.05, L * 0.02, 0, Math.PI * 2);
  ctx.fill();
}

function paintPattern(ctx, species, L, H) {
  ctx.save();
  // Clip to the body so markings never spill outside the fish.
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.18, -H * 0.78, L * 0.16, -H * 0.66);
  ctx.quadraticCurveTo(L * 0.44, -H * 0.42, L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.44, H * 0.42, L * 0.16, H * 0.66);
  ctx.quadraticCurveTo(-L * 0.18, H * 0.78, -L * 0.42, 0);
  ctx.clip();
  switch (species.pattern) {
    case 'stripes':
      ctx.fillStyle = 'rgba(90,45,20,0.4)';
      for (let i = 0; i < 5; i += 1) ctx.fillRect(-L * 0.3 + i * L * 0.15, -H, L * 0.055, H * 2);
      break;
    case 'spot':
      ctx.fillStyle = 'rgba(20,40,60,0.55)';
      ctx.beginPath();
      ctx.arc(L * 0.22, -H * 0.34, L * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(-L * 0.28 + i * L * 0.11, (i % 2 ? -1 : 1) * H * 0.24, L * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'speckle':
      ctx.fillStyle = 'rgba(60,32,16,0.55)';
      for (let i = 0; i < 26; i += 1) {
        const px = -L * 0.38 + ((i * 37) % 80) / 80 * L * 0.8;
        const py = (((i * 53) % 60) / 60 - 0.5) * H * 1.05;
        ctx.beginPath();
        ctx.arc(px, py, L * 0.018, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'mottle':
      ctx.fillStyle = 'rgba(230,238,200,0.5)';
      for (let i = 0; i < 14; i += 1) {
        const px = -L * 0.36 + ((i * 41) % 76) / 76 * L * 0.78;
        const py = (((i * 29) % 56) / 56 - 0.5) * H;
        ctx.beginPath();
        ctx.ellipse(px, py, L * 0.045, L * 0.02, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'whiskers':
      ctx.strokeStyle = 'rgba(220,224,232,0.85)';
      ctx.lineWidth = Math.max(1.6, L * 0.018);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.46, H * 0.12 * s);
        ctx.quadraticCurveTo(L * 0.62, H * 0.3 * s, L * 0.7, H * 0.52 * s);
        ctx.stroke();
      }
      break;
    case 'patches':
      ctx.fillStyle = '#e2703a';
      for (const [px, py, r] of [[-0.24, -0.2, 0.13], [0.02, 0.22, 0.16], [0.26, -0.3, 0.11], [-0.02, -0.42, 0.09]]) {
        ctx.beginPath();
        ctx.ellipse(px * L, py * H, r * L, r * L * 0.72, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'plates':
      ctx.fillStyle = 'rgba(240,244,248,0.65)';
      for (let i = 0; i < 7; i += 1) {
        const px = -L * 0.34 + i * L * 0.12;
        ctx.beginPath();
        ctx.moveTo(px, -H * 0.34);
        ctx.lineTo(px + L * 0.045, -H * 0.52);
        ctx.lineTo(px + L * 0.09, -H * 0.34);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'glow':
      ctx.strokeStyle = 'rgba(216,180,255,0.9)';
      ctx.lineWidth = Math.max(2, L * 0.03);
      ctx.beginPath();
      ctx.moveTo(-L * 0.4, 0);
      ctx.quadraticCurveTo(0, -H * 0.3, L * 0.44, -H * 0.05);
      ctx.stroke();
      ctx.fillStyle = 'rgba(216,180,255,0.8)';
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.arc(-L * 0.34 + i * L * 0.12, H * 0.3, L * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'crown': // gilded spots; the crown itself is drawn unclipped in drawFish
      ctx.fillStyle = 'rgba(255,240,190,0.75)';
      for (let i = 0; i < 9; i += 1) {
        const px = -L * 0.36 + i * L * 0.095;
        ctx.beginPath();
        ctx.arc(px, -H * 0.08 + Math.sin(i * 1.2) * H * 0.14, L * 0.03, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    default: // plain: a soft lateral line
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = Math.max(1.4, L * 0.02);
      ctx.beginPath();
      ctx.moveTo(-L * 0.4, 0);
      ctx.quadraticCurveTo(0, -H * 0.12, L * 0.44, 0);
      ctx.stroke();
      break;
  }
  ctx.restore();
}
