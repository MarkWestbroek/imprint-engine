// Triple yin-yang as on the old PI site: three lobes in a circle, divided by single arcs from the
// centre to the rim, each lobe with a dot in its head. Prints an SVG. Args: [mono] [background] [rho] [sweep]
const R = 30;
const mono = process.argv[2] === "mono";
const bg = process.argv[3] ?? "#fbf8f3";
const rho = Number(process.argv[4] ?? 0.62) * R;
const sweep = process.argv[5] ?? "0";
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const f = (p) => p.map((v) => +v.toFixed(2)).join(" ");
const deg = (d) => (d * Math.PI) / 180;
// Divider i ends on the rim 30° clockwise past the dot of lobe i (dots at 0°, 120°, 240°).
const rim = (i) => rot([0, -R], deg(30 + 120 * i));
const arcOut = (i) => `A${+rho.toFixed(2)} ${+rho.toFixed(2)} 0 0 ${sweep} ${f(rim(i))}`;
const arcBack = () => `A${+rho.toFixed(2)} ${+rho.toFixed(2)} 0 0 ${sweep === "0" ? "1" : "0"} 0 0`;
// Lobe i: centre → rim(i-1) along divider i-1, along the rim clockwise to rim(i), back along divider i.
const lobe = (i) => `M0 0 ${arcOut((i + 2) % 3)} A${R} ${R} 0 0 1 ${f(rim(i))} ${arcBack()}Z`;
const dot = (i) => rot([0, -0.57 * R], deg(120 * i));
const colours = mono ? ["#2b2420", "#2b2420", "#2b2420"] : ["#b9653f", "#7d8c6a", "#c9a36a"];
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 64 64">
${[0, 1, 2].map((i) => `<path d="${lobe(i)}" fill="${colours[i]}"/>`).join("\n")}
<g fill="none" stroke="${bg}" stroke-width="3" stroke-linecap="round">${[0, 1, 2].map((i) => `<path d="M0 0 ${arcOut(i)}"/>`).join("")}</g>
${[0, 1, 2].map((i) => `<circle cx="${+dot(i)[0].toFixed(2)}" cy="${+dot(i)[1].toFixed(2)}" r="3.4" fill="${bg}"/>`).join("\n")}
</svg>`);
