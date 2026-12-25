// للمطور فقط: يضبط لغة هذا القروب/المحادثة بالكامل.
//   .اسبانيه  (.espanol)  → البوت كله بالإسبانية هنا     .العربيه (.arabe) → البوت كله بالعربية هنا
//   .لغه_تلقائيه (.autoidioma) → الرجوع للوضع الافتراضي (لغة الأمر تحدد لغة الرد)
// الأوامر العربية الأخرى لم تتغير؛ هذا الأمر فقط يقلب لغة الردود في القروب.
import { als } from '../lib/i18n.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const TXT = {
  es: ['⏳ Activando *Yuta* en español…', '✅ *Yuta en español* activado en este chat 🇪🇸\nTodo el bot responderá en español aquí, sin importar en qué idioma se escriba el comando.'],
  ar: ['⏳ جارٍ تفعيل *يوتا العربي*…', '✅ تم تفعيل *يوتا العربي* في هذه المحادثة 🇸🇦\nكل ردود البوت هنا ستكون بالعربية مهما كانت لغة الأمر.'],
  auto: ['⏳ ⚙️…', '✅ الوضع التلقائي 🌐 / Modo automático\nلغة الرد = لغة الأمر الذي يكتبه كل شخص.\nLa respuesta usa el idioma del comando de cada persona.'],
}
let handler = async (m, { conn, command }) => {
  const c = (global.db.data.chats[m.chat] ||= {})
  const target = /^(اسبانيه|اسبانية|espanol|español|spanish)$/i.test(command) ? 'es' : /^(لغه_تلقائيه|autoidioma)$/i.test(command) ? 'auto' : 'ar'
  if (target === 'auto') delete c.langMode; else c.langMode = target
  // نرسل النص الجاهز كما هو (إسباني مكتوب يدوياً / عربي) بلا مرور على المترجم
  await als.run({ lang: 'ar', names: [] }, async () => {
    if (target !== 'auto') { await conn.reply(m.chat, TXT[target][0], m); await sleep(900) }
    await conn.reply(m.chat, TXT[target][1], m)
  })
}
handler.help = ['اسبانيه', 'العربيه', 'لغه_تلقائيه']
handler.tags = ['owner']
handler.command = /^(اسبانيه|اسبانية|espanol|español|spanish|العربيه|العربية|arabe|árabe|arabic|لغه_تلقائيه|autoidioma)$/i
handler.rowner = true
export default handler
