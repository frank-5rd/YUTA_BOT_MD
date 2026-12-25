import assert from 'assert'
process.env.I18N_AUTOWARM = '0'
import fs from 'fs'; fs.rmSync(new URL('../locales/es.auto.json', import.meta.url), { force: true })
const i = await import('../lib/i18n.js'); const w = await import('../lib/i18n-warm.js')
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
await ok('BOT_LANG: ar يلغي الإسبانية، es يفرضها، وبدونه لغة الأمر', () => {
  process.env.BOT_LANG = 'ar'; assert.equal(i.resolveCommand('menu').lang, 'ar'); assert.equal(i.resolveCommand('activar').lang, 'ar'); assert.equal(i.resolveCommand('activar').command, 'تفعيل')
  process.env.BOT_LANG = 'es'; assert.equal(i.resolveCommand('اوامر').lang, 'es'); assert.equal(i.resolveCommand('اوامر').command, 'اوامر')
  delete process.env.BOT_LANG; assert.equal(i.resolveCommand('اوامر').lang, 'ar'); assert.equal(i.resolveCommand('menu').lang, 'es') })
await ok('تجهيز الترجمة كاملاً ثم الرد إسباني فوراً بلا شبكة', async () => {
  global.i18nTranslator = async (t) => 'ES:' + t
  const lines = w.collectLines(); assert(lines.length > 1500, 'أسطر قليلة ' + lines.length)
  const r = await w.warmAll({ delay: 0 }); assert(r.learned > 1000, 'تعلم ' + r.learned); console.log(`  → ${r.learned}/${r.total} في ${r.secs}s`)
  delete global.i18nTranslator; process.env.I18N_MT = '0'
  const sample = lines.find((l) => !/\$\{|\{\d/.test(l) && l.length > 12)
  const t0 = process.hrtime.bigint(); const out = await i.als.run({ lang: 'es' }, () => i.localizeContent({ text: sample })); const ms = Number(process.hrtime.bigint() - t0) / 1e6
  assert(out.text !== sample, 'لم يُترجم'); assert(ms < 20, ms + 'ms'); console.log(`  → رد إسباني من الكاش في ${ms.toFixed(2)}ms`) })
console.log(n, 'اختبارات'); i.flushAuto?.(); process.exit(process.exitCode || 0)
