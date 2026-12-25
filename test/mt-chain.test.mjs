import assert from 'assert'; import fs from 'fs'
process.env.I18N_AUTOWARM = '0'; process.env.I18N_MT_BUDGET_MS = '1500'; fs.rmSync(new URL('../locales/es.auto.json', import.meta.url), { force: true })
const i18n = await import('../lib/i18n.js'); const warmMod = await import('../lib/i18n-warm.js')
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
const J = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) })
const real = globalThis.fetch
await ok('سلسلة الترجمة: gtx محجوب ← المكتبة غير مثبتة ← mymemory ينجح', async () => {
  const calls = []; globalThis.fetch = async (u) => { calls.push(u); if (u.includes('translate.googleapis.com')) return J({}, 429); if (u.includes('mymemory')) return J({ responseStatus: 200, responseData: { translatedText: 'Hola mundo' } }); throw new Error('?') }
  const out = await i18n.als.run({ lang: 'es', names: [] }, () => i18n.localizeContent({ text: 'نص جديد لم يُترجم من قبل أبدا' }))
  assert.equal(out.text, 'Hola mundo'); assert(calls.some((c) => c.includes('translate.googleapis.com')) && calls.some((c) => c.includes('mymemory'))); assert(i18n.mtProviderStats.mymemory >= 1) })
await ok('gtx يعمل: يُحفظ في الكاش ولا يُطلب ثانية', async () => {
  let c = 0; globalThis.fetch = async (u) => { c++; return J([[['Texto traducido', 'x']]]) }
  const t = { text: 'جملة اخرى غير مترجمة تماما' }; const a = await i18n.als.run({ lang: 'es', names: [] }, () => i18n.localizeContent(t)); assert.equal(a.text, 'Texto traducido')
  const before = c; const b = await i18n.als.run({ lang: 'es', names: [] }, () => i18n.localizeContent(t)); assert.equal(b.text, 'Texto traducido'); assert.equal(c, before) })
await ok('تغطية الترجمة تُقاس من المصدر (نسبة + أمثلة ناقصة)', async () => {
  const cov = warmMod.coverage(); assert(cov.total > 1000); assert(cov.translated >= 0 && cov.translated <= cov.total); assert(Array.isArray(cov.missing)); console.log(`  → ${cov.translated}/${cov.total} (${Math.round(cov.translated / cov.total * 100)}%) قبل أي تجهيز`) })
globalThis.fetch = real; fs.rmSync(new URL('../locales/es.auto.json', import.meta.url), { force: true })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
