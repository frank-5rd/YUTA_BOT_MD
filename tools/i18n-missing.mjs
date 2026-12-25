// يستخرج أسطر القوائم/الرسائل العربية من الملفات المحددة ويطبع ما ليس له ترجمة في القاموس (للمراجعة اليدوية)
import fs from 'fs'
process.env.I18N_MT = '0'
const { translateTexts, normKey } = await import('../lib/i18n.js')
const files = process.argv.slice(2)
const lines = new Set()
for (const f of files) for (const raw of fs.readFileSync(f, 'utf8').split('\n')) {
  if (!/[\u0600-\u06FF]/.test(raw)) continue
  const l = raw.replace(/\$\{(?:usedPrefix|_p|usedprefix)\}/g, '.').replace(/\$\{[^}]*\}/g, '1')
  const m = l.match(/[`'"]([^`'"]*[\u0600-\u06FF][^`'"]*)[`'"]?/); if (m) lines.add(m[1])
}
const res = await translateTexts([...lines])
const miss = new Set()
for (const [k, v] of res) if (k === v) for (const ln of k.split('\n')) if (/[\u0600-\u06FF]/.test(ln)) miss.add(ln)
console.log([...miss].map((x) => JSON.stringify(x)).join('\n'))
