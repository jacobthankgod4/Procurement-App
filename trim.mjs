const fs = require('fs')
const p = 'lib/connectors/discovery.ts'
const s = fs.readFileSync(p, 'utf8')
const idx = s.indexOf('\n}\n```')
const out = idx !== -1 ? s.slice(0, idx + 2) + '\n' : s
fs.writeFileSync(p, out)
console.log('len', out.length)
