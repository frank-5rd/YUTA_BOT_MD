import { askAI } from '../lib/ai.js'
import { raw } from '../lib/i18n.js'

// الأخطاء تُترك تصعد إلى handler: المستخدم يرى اعتذاراً هادئاً والمطور يصله تقرير بسبب كل مزود فشل.
var handler = async (m, { conn, text, usedPrefix, command }) => {

if (!text) return conn.reply(m.chat, `🎌 *يـجـب إدخـال طـلـب*\n\nمـثـال، ${usedPrefix + command} مـا هـو الـذكـاء الـصـنـاعـي؟`, m, fake, )

conn.sendPresenceUpdate('composing', m.chat)
const r = await askAI(text, { lang: m.lang })
await m.reply(raw(r.text))

}
handler.command = ['bard', 'بورد', 'ذكاء']
handler.help = ['bard']
handler.tags = ['ai']

handler.premium = false

export default handler
