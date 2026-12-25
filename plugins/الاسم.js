var handler = async (m, { conn, text, isROwner, isOwner }) => {

if (!text) return conn.reply(m.chat, '🎌 *أدخـل الاسـم الـجـديـد لـلـمـجـمـوعـه*\n\nمـثـال، !الاسم يــوتا جروب', m, fake, )
await conn.groupUpdateSubject(m.chat, text)
conn.reply(m.chat, `🚩 ${text ? `${text} *هـو الاسـم الـجـديـد لـهـذه الـمـجـمـوعـه*` : '*لـم يـتـم وضـع اسـم*'}`, m, fake, )
 
}
handler.help = ['setname']
handler.tags = ['grupo']
handler.command = /^الاسم$/i

handler.botAdmin = true
handler.group = true
handler.admin = true

export default handler
