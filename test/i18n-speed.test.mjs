// اختبارات السرعة: الرد لا ينتظر الشبكة أبداً أكثر من الميزانية، والتعلّم يكمل في الخلفية، وقاطع الدائرة يعمل
import assert from 'assert'
process.env.I18N_MT_BUDGET_MS = '300'
const i = await import('../lib/i18n.js')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const run = (text) => i.als.run({ lang: 'es' }, () => i.localizeContent({ text }))
let n = 0
const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }

await ok('مترجم بطيء (2s): الرد خلال الميزانية بالعربي، ثم إسباني فوراً بعد انتهاء الخلفية', async () => {
  global.i18nTranslator = async (t) => { await sleep(2000); return 'Hola mundo ' + t.length }
  let t0 = Date.now(); const a = await run('جملة اولى جديدة تماما'); const d1 = Date.now() - t0
  assert(d1 < 700, 'بطيء: ' + d1 + 'ms'); assert.equal(a.text, 'جملة اولى جديدة تماما')
  await sleep(2300)
  t0 = Date.now(); const b = await run('جملة اولى جديدة تماما'); const d2 = Date.now() - t0
  assert(d2 < 20, 'الثانية بطيئة: ' + d2); assert.match(b.text, /^Hola mundo/)
  console.log(`  → الأولى ${d1}ms (عربي) · الثانية ${d2}ms (إسباني من الكاش)`)
})
await ok('مترجم سريع: يصل في الميزانية', async () => {
  global.i18nTranslator = async (t) => { await sleep(50); return 'Rápido' }
  const t0 = Date.now(); const a = await run('جملة ثانية جديدة'); assert.equal(a.text, 'Rápido'); console.log(`  → ${Date.now() - t0}ms`)
})
await ok('قاطع الدائرة: بعد فشلين لا انتظار إطلاقاً', async () => {
  global.i18nTranslator = async () => { throw new Error('down') }
  await run('فشل اول مختلف'); await run('فشل ثان مختلف'); await sleep(50)
  assert(i.getStats().mtDown, 'القاطع لم يعمل')
  const t0 = Date.now(); await run('سطر ثالث لا يجب انتظاره'); assert(Date.now() - t0 < 15, 'انتظر رغم القاطع')
  delete global.i18nTranslator
})
await ok('مرجع: قائمة 30 سطراً من الكاش/القاموس أقل من 2ms', async () => {
  const menu = Array.from({ length: 30 }, (_, k) => '👑 قـسـم الـمـطـور').join('\n')
  await run(menu); const t0 = process.hrtime.bigint(); for (let k = 0; k < 200; k++) await run(menu)
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 200; assert(ms < 2, ms + 'ms'); console.log(`  → ${ms.toFixed(3)}ms للرسالة`)
})
console.log(n, 'اختبارات سرعة نجحت'); process.exit(process.exitCode || 0)
