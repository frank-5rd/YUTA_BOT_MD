var handler = async (m, { conn, command, text }) => {

if (!text) return conn.reply(m.chat, `🎌 *اكـتـب اسـم شـخـصـيـن لـحـسـاب نـسـبـة الـحـب بـيـنـهـمـا*`, m, fake, )
let [text1, ...text2] = text.split(' ')

text2 = (text2 || []).join(' ')
if (!text2) return conn.reply(m.chat, `🚩 *اكـتـب اسـم الـشـخـص الـثـانـي*`, m, fake, )
let love = `❤️ *${text1}* فـرصـتـك فـي الـوقـوع فـي حـب *${text2}* هـي *${Math.floor(Math.random() * 100)}%* 👩🏻‍❤️‍👨🏻`

m.reply(love, null, { mentions: conn.parseMention(love) })

}
handler.help = ['ship']
handler.tags = ['juegos']
handler.command = /^(حب)$/i

handler.register = true

export default handler
