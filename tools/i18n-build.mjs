// يترجم مسبقاً كل النصوص العربية إلى الإسبانية ويحفظها في locales/es.auto.json  (npm run i18n:build — أضف --dry للعدّ فقط)
const { collectLines } = await import('../lib/i18n-warm.js')
const lines = collectLines(); console.log(`أسطر عربية فريدة: ${lines.length}`)
if (process.argv.includes('--dry')) process.exit(0)
if (process.env.I18N_FAKE) global.i18nTranslator = async (t) => '[es] ' + t
const { warmAll } = await import('../lib/i18n-warm.js')
const r = await warmAll({ delay: 400, onProgress: (i, n) => process.stdout.write(`\r  دفعة ${i}/${n}`) })
console.log(`\nتمت الترجمة: ${r.learned}/${r.total} في ${r.secs}s`); process.exit(0)
