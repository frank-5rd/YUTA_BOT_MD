// يتحقق ثابتاً (بلا تشغيل البوت) أن كل أمر مكتوب في قوائم البوت (م1…م12 وmenu) يوجد له بلجن يستجيب له بالاسم العربي وبالاسم الإسباني.
import fs from 'fs'; import path from 'path'; import vm from 'vm'
process.env.I18N_AUTOWARM = '0'
const { resolveCommand, spanishAlias } = await import('../lib/i18n.js')
const { normCmd, acceptsNorm } = await import('../lib/cmdmatch.js')
const dir = path.resolve('plugins'); const plugins = []
function strip(x) { return x.replace(/[\u0640\u064B-\u065F\u0670]/g, '') }
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8'); const defName = (src.match(/export default (?:async )?(?:function )?(\w+)/) || [])[1]
  const i = (() => { for (const re of [/\bhandler\.command\s*=(?!=)/, defName ? new RegExp(`\\b${defName}\\.command\\s*=(?!=)`) : null, /export const command\s*=/]) { if (!re) continue; const k = src.search(re); if (k >= 0) return k } return -1 })(); if (i < 0) continue
  let j = src.indexOf('=', i) + 1; while (/\s/.test(src[j])) j++
  let depth = 0, k = j, inStr = null, inRe = false
  for (; k < src.length; k++) { const c = src[k]; if (inStr) { if (c === '\\') k++; else if (c === inStr) inStr = null; continue } if (c === '"' || c === "'" || c === '`') { inStr = c; continue } if (c === '[' || c === '(') depth++; if (c === ']' || c === ')') depth--; if (depth === 0 && (c === ';' || c === '\n') && k > j) break }
  if (/handler\.customPrefix\s*=/.test(src)) continue          // بادئة خاصة (مثل $ للمطور): لا تُحتسب كأمر عام
  let exprText = src.slice(j, k); if (/^[\w.]+\s*=(?!=)/.test(exprText.trim())) exprText = exprText.slice(exprText.indexOf('=') + 1)   // تعيين متسلسل: a = b = [...]
  const words = new Set([...exprText.matchAll(/[\u0600-\u06FF_\u0640]+[\w\u0600-\u06FF-]*|[A-Za-z][\w-]*/g)].map((x) => strip(x[0]).toLowerCase()))
  try { plugins.push({ f, cmd: vm.runInNewContext('(' + exprText.trim().replace(/;$/, '') + ')', {}, { timeout: 200 }), words }) } catch { plugins.push({ f, cmd: null, words, textual: true }) }   // تعبير معقّد: نعتمد الكلمات الواردة في التعريف
}
const strip0 = (x) => x.replace(/[\u0640\u064B-\u065F\u0670]/g, '')
const accP = (p, x) => (p.textual ? p.words.has(strip0(x).toLowerCase()) : acc(p.cmd, x) || acceptsNorm({ command: p.cmd }, x) !== null)
const isRe = (v) => Object.prototype.toString.call(v) === '[object RegExp]'   // كائنات vm من عالم آخر: instanceof لا يصلح
const acc = (c, x) => (isRe(c) ? c.test(x) : Array.isArray(c) ? c.some((y) => (isRe(y) ? y.test(x) : y === x)) : c === x)
const tokens = new Map()
for (const f of ['menu.js', ...Array.from({ length: 12 }, (_, i) => `م${i + 1}.js`)]) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8')
  for (const m of s.matchAll(/\$\{(?:usedPrefix|_p)\}([^\s`'"\\}]+)/g)) { const t = strip(m[1]); if (!tokens.has(t)) tokens.set(t, f) }
}
const missing = [], missingEs = []
if (process.env.WHO) { for (const p of plugins) if (accP(p, process.env.WHO)) console.log('يقبل', process.env.WHO, '←', p.f, String(p.cmd).slice(0, 80)) }
for (const [t, f] of tokens) {
  if (!/[\u0600-\u06FF]/.test(t) && !/^[a-z]/i.test(t)) continue
  const ok = plugins.some((p) => accP(p, t))
  if (!ok) missing.push(`${t} (${f})`)
  const es = spanishAlias(t); if (es && !plugins.some((p) => accP(p, es) || accP(p, resolveCommand(es).command))) missingEs.push(`${t}→${es}`)
}
for (const p of plugins.filter((x) => x.textual)) console.log('تحليل نصي:', p.f, 'كلمات:', p.words.size)
// أزرار: كل buttonId/id يبدأ ببادئة أمر يجب أن يطابقه بلجن
const btnMissing = []
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8')
  for (const m of src.matchAll(/(?:buttonId|id)\s*:\s*[`'"](?:\$\{[^}]*\}|[.!#\/])([^\s`'"$\\}]+)/g)) {
    const t = strip(m[1]); if (!/^[\u0600-\u06FFa-z]/i.test(t) || /^\d/.test(t) || t.endsWith('_')) continue   // معرّفات ديناميكية (جوابي_1…): تُفحص بصيغ الأرقام في بلجنها
    if (!plugins.some((p) => accP(p, t)) && !plugins.some((p) => accP(p, resolveCommand(t).command))) btnMissing.push(`${t} (${f})`)
  }
}
console.log(`بلجنات حُلِّلت أوامرها: ${plugins.length} (منها ${plugins.filter((p) => p.textual).length} بتحليل نصي) | أوامر القوائم: ${tokens.size}`)
const norm = (x) => strip(x).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[_\-\s]/g, '').toLowerCase()
for (const mm of missing) { const t = mm.split(' ')[0]; const nt = norm(t); const near = []
  for (const p of plugins) { const list = p.textual ? [...p.words] : (Array.isArray(p.cmd) ? p.cmd : [p.cmd]); for (const c of list) { if (typeof c === 'string' && norm(c) === nt) near.push(`${p.f}:'${c}'`) } }
  if (near.length) console.log('  قريب من', t, '←', near.join(' , ')) }
console.log('أوامر في القوائم بلا أي بلجن يستجيب لها:', missing.length, missing.join(' , '))
console.log('أسماؤها الإسبانية لا تصل لبلجن:', missingEs.length, missingEs.join(' , '))
console.log('أزرار بمعرّف أمر لا يستجيب له بلجن:', [...new Set(btnMissing)].length, [...new Set(btnMissing)].join(' , '))
const owners = new Map(); const dups = []
for (const p of plugins) { if (p.textual || !p.cmd) continue; for (const c of (Array.isArray(p.cmd) ? p.cmd : [p.cmd]).filter((x) => typeof x === 'string')) { if (owners.has(c) && owners.get(c) !== p.f) dups.push(`${c}: ${owners.get(c)} , ${p.f}`); else owners.set(c, p.f) } }
console.log('أوامر مكررة بين بلجنات (الثاني لا يعمل أبداً):', dups.length, dups.join(' | '))
process.exitCode = missing.length || missingEs.length || dups.length ? 1 : 0
