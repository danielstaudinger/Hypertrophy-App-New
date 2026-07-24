import sharp from 'sharp'
import { writeFileSync } from 'node:fs'

/** FORGE mark: void squircle, indigo glow, barbell glyph. */
const mark = (pad = 0) => `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="glow" cx="28%" cy="8%" r="90%">
      <stop offset="0%" stop-color="#3d3580"/>
      <stop offset="55%" stop-color="#17162b"/>
      <stop offset="100%" stop-color="#09090e"/>
    </radialGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#a7a4ff"/>
      <stop offset="100%" stop-color="#7d7aff"/>
    </linearGradient>
  </defs>
  <rect x="${pad}" y="${pad}" width="${512 - pad * 2}" height="${512 - pad * 2}" rx="${(512 - pad * 2) * 0.24}" fill="url(#glow)"/>
  <rect x="${pad + 1.5}" y="${pad + 1.5}" width="${512 - pad * 2 - 3}" height="${512 - pad * 2 - 3}" rx="${(512 - pad * 2) * 0.235}" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="3"/>
  <g stroke="url(#bar)" stroke-linecap="round" fill="none" transform="translate(256 256) scale(${(512 - pad * 2) / 512}) translate(-256 -256)">
    <path d="M154 256h204" stroke-width="26"/>
    <path d="M172 178v156M340 178v156" stroke-width="42"/>
    <path d="M112 206v100M400 206v100" stroke-width="42"/>
  </g>
</svg>`

const svg = Buffer.from(mark(0))
const svgSafe = Buffer.from(mark(56)) // maskable safe zone

await sharp(svg).resize(512, 512).png().toFile('public/pwa-512.png')
await sharp(svg).resize(192, 192).png().toFile('public/pwa-192.png')
await sharp(svgSafe).flatten({ background: '#09090e' }).resize(512, 512).png().toFile('public/maskable-512.png')
await sharp(svg).flatten({ background: '#09090e' }).resize(180, 180).png().toFile('public/apple-touch-icon.png')
writeFileSync('public/favicon.svg', mark(0).trim())
console.log('icons done')
