// للمطور: يجهّز الترجمة الإسبانية كاملة مسبقاً فيصبح الرد الإسباني فورياً. الأمر: .تحضير_الترجمة  |  .prepararidioma
import { warmAll, isWarming, collectLines } from '../lib/i18n-warm.js'
import { getStats } from '../lib/i18n.js'

let handler = async (m, { conn }) => {
  if (isWarming()) return conn.reply(m.chat, '⏳ التجهيز يعمل الآن، انتظر قليلاً', m)
  const s = getStats()
  await conn.reply(m.chat, `🛠️ بدأ تجهيز الترجمة في الخلفية\nعدد الأسطر: ${collectLines().length}\nالمحفوظ سابقاً: ${s.auto}\nيستغرق دقيقة إلى دقيقتين والبوت يعمل بشكل طبيعي`, m)
  warmAll({ delay: 800 }).then((r) => conn.reply(m.chat, `✅ اكتمل تجهيز الترجمة\nتمت ترجمة: ${r.learned} من ${r.total}\nالمدة: ${r.secs} ثانية`, m)).catch((e) => conn.reply(m.chat, `❌ فشل التجهيز: ${e.message}`, m))
}
handler.help = ['تحضير_الترجمة']
handler.tags = ['owner']
handler.command = /^(تحضير_الترجمة|prepararidioma)$/i
handler.rowner = true
export default handler
