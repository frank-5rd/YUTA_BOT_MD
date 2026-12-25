// حاجز تراجع: أي نص عربي جديد ظاهر للمستخدم يجب أن تكون له ترجمة إسبانية (قاموس) وإلا يفشل هذا الاختبار
import assert from 'assert'
process.env.I18N_AUTOWARM = '0'
const w = await import('../lib/i18n-warm.js'); const c = w.coverage()
console.log(`تغطية الترجمة الإسبانية: ${c.translated}/${c.total}`)
if (c.missing.length) console.log('ناقص:\n' + c.missing.slice(0, 20).map((x) => ' • ' + x.replace(/[\u0640\u064B-\u065F]/g, '')).join('\n'))
assert.equal(c.missing.length, 0, `${c.missing.length} نصاً بلا ترجمة إسبانية`); console.log('✓ كل النصوص الظاهرة مترجمة')
