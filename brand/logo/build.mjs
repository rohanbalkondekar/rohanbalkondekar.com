// Builds the five-spoke peacock fan: five feather eyes, five dots on the same spokes, one blue pivot.
// Run from the repo root: node brand/logo/build.mjs
import { writeFileSync } from 'node:fs';
const eyes = [[15.02, 57.15], [29.03, 40.31], [50, 34], [70.97, 40.31], [84.98, 57.15]];
const dots = [[29.75, 63.4], [37.86, 53.65], [50, 50], [62.14, 53.65], [70.25, 63.4]];
const body = ([eye, dot, pivot]) =>
  eyes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="none" stroke="${eye}" stroke-width="4.7"/>`).join('') +
  dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.25" fill="${dot}"/>`).join('') +
  `<circle cx="50" cy="73" r="5.1" fill="${pivot}"/>`;
const DARK = ['#5EEAD4', '#35B9D7', '#3B82F6'], LIGHT = ['#0D9488', '#087B9E', '#1D4ED8'];
const svg = (c, box = '5 24 90 56') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="Peacock fan">${body(c)}</svg>\n`;
const out = {
  'brand/logo/mark-dark.svg': svg(DARK), 'brand/logo/mark-light.svg': svg(LIGHT),
  'img/mark.svg': svg(DARK), 'img/mark-light.svg': svg(LIGHT),
  // app icon, avatar, favicon: navy rounded square, fan centred
  'brand/logo/icon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#0F172A"/><g transform="translate(50 50) scale(.86) translate(-50 -52)">${body(DARK)}</g></svg>\n`,
};
for (const [f, s] of Object.entries(out)) writeFileSync(f, s);
console.log(Object.keys(out).join('\n'));
