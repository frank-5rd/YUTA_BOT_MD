var handler = async (m, { conn, text, isROwner, isOwner }) => {

if (text) {
await conn.groupUpdateDescription(m.chat, text)
conn.reply(m.chat, `✅ *تـم تـحـديـث الـوصـف بـنـجـاح*`, m, fake, )
} else return conn.reply(m.chat, '🎌 *أدخـل الـوصـف الـجـديـد لـلـمـجـمـوعـه*\n\n*مـثـال، !الوصف مرحبا بكم جميعا*', m, fake, )

}
handler.help = ['setdesc']
handler.tags = ['grupo']
handler.command = /^الوصف$/i

handler.botAdmin = true
handler.group = true
handler.admin = true

export default handler
