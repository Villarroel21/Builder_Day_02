// Genera favicon, íconos PWA e imagen Open Graph para los tres portales a partir del logotipo SVG.
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const logo = (fondoRadio = 16, pad = 4) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect x="${pad}" y="${pad}" width="${64 - pad * 2}" height="${64 - pad * 2}" rx="${fondoRadio}" fill="#176B49"/>
<path d="M12 18h40l-3 7H15z" fill="#EAC36B"/>
<path d="M15 25c2.5 0 3.3-1.7 4-3 .7 1.3 1.5 3 4 3s3.3-1.7 4-3c.7 1.3 1.5 3 4 3s3.3-1.7 4-3c.7 1.3 1.5 3 4 3s3.3-1.7 4-3c.7 1.3 1.5 3 4 3" fill="none" stroke="#EAC36B" stroke-width="2.5" stroke-linecap="round"/>
<rect x="18" y="29" width="28" height="25" rx="4" fill="#F5F3EB"/>
<path d="M22 29v25" stroke="#E5F1E8" stroke-width="3"/>
<path d="M26 36h14M26 41h10" stroke="#DCD8C8" stroke-width="2" stroke-linecap="round"/>
<path d="M27 45.5l4 4 9-9" fill="none" stroke="#176B49" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`

// Maskable: fondo completo y contenido dentro de la zona segura (80 %).
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#176B49"/>
<g transform="translate(8 8)">${logo(16, 4).replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`

const og = (subtitulo) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><pattern id="l" width="1200" height="32" patternUnits="userSpaceOnUse"><rect width="1200" height="32" fill="#F5F3EB"/><rect y="31" width="1200" height="1" fill="#176B49" fill-opacity=".08"/></pattern></defs>
<rect width="1200" height="630" fill="url(#l)"/>
<rect x="0" y="0" width="1200" height="14" fill="#176B49"/>
<g transform="translate(90 150) scale(4.2)">${logo().replace(/<svg[^>]*>|<\/svg>/g, '')}</g>
<text x="420" y="270" font-family="Segoe UI, Arial, sans-serif" font-size="92" font-weight="800" fill="#0F4D34">Fiado Digital</text>
<text x="424" y="340" font-family="Segoe UI, Arial, sans-serif" font-size="38" font-weight="600" fill="#56655D">La libreta de tu barrio, ahora digital.</text>
<rect x="424" y="390" rx="26" width="${subtitulo.length * 19 + 60}" height="56" fill="#EAC36B"/>
<text x="454" y="428" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#1D2A24">${subtitulo}</text>
<text x="90" y="560" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="600" fill="#176B49">Hecho con Supabase · Realtime · Builder Day Santiago</text>
</svg>`

const subtitulos = { portal: 'Fiados y abonos en tiempo real', almacenero: 'Panel del almacenero', cliente: 'Consulta tu cuenta con tu código' }

for (const app of ['portal', 'almacenero', 'cliente']) {
  const pub = `apps/${app}/public`
  const dir = `apps/${app}/app`
  mkdirSync(pub, { recursive: true })
  writeFileSync(`${dir}/icon.svg`, logo())
  await sharp(Buffer.from(logo())).resize(192, 192).png().toFile(`${pub}/icon-192.png`)
  await sharp(Buffer.from(logo())).resize(512, 512).png().toFile(`${pub}/icon-512.png`)
  await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile(`${pub}/icon-maskable-512.png`)
  await sharp(Buffer.from(logo(14, 0))).flatten({ background: '#176B49' }).resize(180, 180).png().toFile(`${dir}/apple-icon.png`)
  await sharp(Buffer.from(og(subtitulos[app]))).png().toFile(`${dir}/opengraph-image.png`)
}
console.log('Íconos generados')
