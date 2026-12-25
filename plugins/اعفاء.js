var handler = async (m, { conn, usedPrefix, command, text }) => {

if (isNaN(text) && !text.match(/@/g)){
	
} else if (isNaN(text)) {
var number = text.split`@`[1]
} else if (!isNaN(text)) {
var number = text
}

if (!text && !m.quoted) return conn.reply(m.chat, `🎌 *قـم بـتـنـبـيـه الـمـشـرف الـذي تـريـد تـخـفـيـض رتـبـتـه*\n\nمـثـال: !اعفاء @منشن\n!اعفاء *رد عـلـى رسـالـة*`, m, fake, )
if (number.length > 13 || (number.length < 11 && number.length > 0)) return conn.reply(m.chat, `🚩 *رقـم خـاطـئ*`, m, fake, )
  
try {
if (text) {
var user = number + '@s.whatsapp.net'
} else if (m.quoted.sender) {
var user = m.quoted.sender
} else if (m.mentionedJid) {
var user = number + '@s.whatsapp.net'
} 
} catch (e) {
} finally {
await conn.groupParticipantsUpdate(m.chat, [user], 'اعفاء')
await conn.reply(m.chat, `✅ *تـم تـخـفـيـض رتـبـة الـمـشـرف بـنـجـاح*`, m, fake, )
}

}
handler.help = ['demote']
handler.tags = ['grupo']
handler.command = ['اعفاء', 'degradar']

handler.group = true
handler.admin = true
handler.botAdmin = true
handler.fail = null

export default handler