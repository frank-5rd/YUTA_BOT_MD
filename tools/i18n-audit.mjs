// يفحص: (1) تغطية أوامر البلجنات بأسماء إسبانية (2) تعارض الأسماء الإسبانية مع أوامر موجودة (3) أوامر القوائم غير المترجمة
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'
import { listSpanishAliases, resolveCommand, cmdKey, spanishAlias } from '../lib/i18n.js'
const dir = path.resolve('plugins'); const plugins = []
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  try { const m = await import(pathToFileURL(path.join(dir, f)).href + '?a=' + Math.random()); if (m.default?.command) plugins.push([f, m.default.command]) } catch (e) { /* بلجن يحتاج مكتبات غير مثبتة */ }
}
const accepts = (c, x) => c instanceof RegExp ? c.test(x) : Array.isArray(c) ? c.some((y) => y instanceof RegExp ? y.test(x) : y === x) : c === x
console.log(`بلجنات قابلة للفحص: ${plugins.length}`)
let conflicts = 0
for (const es of listSpanishAliases()) {
  const { command: ar } = resolveCommand(es)
  const direct = plugins.filter(([, c]) => accepts(c, es)).map(([f]) => f)
  const viaAr = plugins.filter(([, c]) => accepts(c, ar)).map(([f]) => f)
  if (direct.length && viaAr.length && !direct.some((f) => viaAr.includes(f))) { conflicts++; console.log(`⚠ تعارض: .${es} يشغّل ${direct} بينما أصله العربي .${ar} يشغّل ${viaAr}`) }
  if (!viaAr.length && !direct.length) console.log(`ℹ .${es} (←${ar}) لا يطابقه أي بلجن (قد يكون من القوائم فقط)`)
}
console.log('تعارضات:', conflicts)
const tokens = new Set()
for (const f of ['menu.js', ...Array.from({ length: 12 }, (_, i) => `م${i + 1}.js`)]) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8')
  for (const m of s.matchAll(/\$\{(?:usedPrefix|_p)\}([^\s`'"\\}]+)/g)) tokens.add(m[1])
}
const miss = [...tokens].filter((t) => /[\u0600-\u06FF]/.test(t) && !spanishAlias(t))
console.log('أوامر قوائم بلا اسم إسباني:', miss.length, miss.join(' '))
