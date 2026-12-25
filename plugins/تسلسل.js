import { createHash } from 'crypto'

var handler = async function (m, { conn, text, usedPrefix }) {
let sn = createHash('md5').update(m.sender).digest('hex').slice(0, 6)
conn.sendButton(m.chat, `${dis}_انـسـخ والـصـق لـحـذف تـسـجـيـلـك._`, wm2, null, null, [['رقـم الـتـسـلـسـل 🔑', `${usedPrefix}` + sn]], null, null, m)  
}
handler.command = /^(تسلسل|ceksn|ns|numserie)$/i
handler.register = true
export default handler
