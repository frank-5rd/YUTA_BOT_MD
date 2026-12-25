var handler = async (m, { conn, text, isROwner, isOwner }) => {

if (text) {
if (isROwner) global.conn.bye = text
else if (isOwner) conn.bye = text
else global.db.data.chats.sBye = text
conn.reply(m.chat, '✅ *تـم الـضـبـط بـنـجـاح*', m, fake, )
} else return conn.reply(m.chat, '🎌 *أدخـل الـنـص الـذي تـريـد إرسـالـه عـنـد خـروج شـخـص*\n\nيـمـكـنـك اسـتـخـدام @user للــمنشن', m, fake, )

}
handler.help = ['setbye']
handler.tags = ['grupo']
handler.command = /^الوداع$/i

handler.group = true
handler.admin = true

export default handler
