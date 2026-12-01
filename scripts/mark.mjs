// Writes the peacock fan mark (same geometry as scripts/og.html) for dark and light backgrounds.
// Outer ring is drawn as open rings, so the "eyes" show whatever is behind them. Run: node scripts/mark.mjs
import { writeFileSync } from 'node:fs';

const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

function mark(c1, c2) {
  const rings = 4, step = 24, spread = 78, base = 3.2, grow = 1.9, R = rings * step + base + grow * rings + 4;
  let h = '';
  for (let k = 1; k <= rings; k++) {
    const n = 3 + 2 * k, r = k * step, d = base + grow * k;
    for (let i = 0; i < n; i++) {
      const a = (-spread + 2 * spread * i / (n - 1)) * Math.PI / 180, x = (Math.sin(a) * r).toFixed(1), y = (-Math.cos(a) * r).toFixed(1);
      h += k === rings
        ? `<circle cx="${x}" cy="${y}" r="${(d * .71).toFixed(2)}" fill="none" stroke="${c1}" stroke-width="${(d * .58).toFixed(2)}"/>`
        : `<circle cx="${x}" cy="${y}" r="${d.toFixed(1)}" fill="${mix(c2, c1, (k - 1) / (rings - 1))}"/>`;
    }
  }
  h += `<circle r="${base + 1}" fill="${c2}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(-R).toFixed(1)} ${(-R - 2).toFixed(1)} ${(2 * R).toFixed(1)} ${(R + 10).toFixed(1)}" role="img" aria-label="Peacock fan mark">${h}</svg>\n`;
}

writeFileSync('img/mark.svg', mark('#5EEAD4', '#3B82F6'));
writeFileSync('img/mark-light.svg', mark('#0D9488', '#1D4ED8'));
