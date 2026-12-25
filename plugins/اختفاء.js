import db from '../lib/database.js'

var handler = async (m, { conn, text }) => {

let user = global.db.data.users[m.sender]
if (!text) return conn.reply(m.chat, `🎌 *الـرجـاء وضـع سـبـب عـدم تـواجـدك*\n\nمـثـال، !اختفاء هنام`, m, fake, )
if (text.length < 10) return conn.reply(m.chat, `🚩 *الـسـبـب قـصـيـر جـدا، الـحـد الأدنـى 10 أحـرف*`, m, fake, )
user.afk = + new Date
user.afkReason = text
conn.reply(m.chat, `🚩 *حـالـة عـدم الـتـواجـد*
 
سـتـبـقـى غـيـر مـتـواجـد حـتـى تـرسـل رسـالـه

👤 *الـمـسـتـخـدم:* @${m.sender.split`@`[0]} 
👀 *الـسـبـب:* ${text ? ': ' + text : ''} `, m, { mentions: [m.sender]})

}
handler.help = ['afk']
handler.tags = ['rg']
handler.command = ['اختفاء']

handler.register = true

export default handler
