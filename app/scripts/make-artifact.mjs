// Turns dist/index.html (single-file build) into a page fragment for publishing as a claude.ai artifact.
import fs from 'fs'
const html = fs.readFileSync('dist/index.html', 'utf8')
const head = html.match(/<head>([\s\S]*)<\/head>/)[1]
  .replace(/<meta charset="UTF-8"\s*\/?>/i, '')
  .replace(/<meta name="viewport"[^>]*>/i, '')
const body = html.match(/<body>([\s\S]*)<\/body>/)[1]
fs.writeFileSync('dist/mountain-trip.html', head.trim() + '\n' + body.trim() + '\n')
console.log('wrote dist/mountain-trip.html', (fs.statSync('dist/mountain-trip.html').size / 1e6).toFixed(2), 'MB')
