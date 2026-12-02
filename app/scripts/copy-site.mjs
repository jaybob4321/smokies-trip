// Copies the single-file build (dist/index.html) to the repository root, which GitHub Pages serves.
import fs from 'fs'
import path from 'path'
const src = path.resolve('dist/index.html')
const dest = path.resolve('../index.html')
fs.copyFileSync(src, dest)
console.log('copied', src, '→', dest, (fs.statSync(dest).size / 1e6).toFixed(2), 'MB')
