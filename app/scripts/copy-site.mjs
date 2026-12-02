// Copies the single-file build (dist/index.html) to the repository root, which GitHub Pages serves.
import fs from 'fs'
import path from 'path'
import { createHash } from 'node:crypto'
const src = path.resolve('dist/index.html')
const dest = path.resolve('../index.html')
fs.writeFileSync(src, fs.readFileSync(src, 'utf8').replace(/\r/g, ''))
fs.copyFileSync(src, dest)
const version = createHash('sha256').update(fs.readFileSync(src)).digest('hex').slice(0, 16)
const sw = fs.readFileSync('public/sw.js', 'utf8').replace('__BUILD__', version)
fs.writeFileSync('../sw.js', sw)
fs.writeFileSync('dist/sw.js', sw)
for (const file of ['manifest.webmanifest', 'icon.svg', 'apple-touch-icon.png']) fs.copyFileSync(`public/${file}`, `../${file}`)
console.log('copied', src, '→', dest, (fs.statSync(dest).size / 1e6).toFixed(2), 'MB')
