var handler = async (m, { conn, text, isROwner, isOwner }) => {

if (text) {
if (isROwner) global.conn.welcome = text
else if (isOwner) conn.welcome = text
else global.db.data.chats.sWelcome = text

conn.reply(m.chat, '✅ *تـم ضـبـط رسـالـة الـتـرحـيـب*', m, fake, )
} else return conn.reply(m.chat, '🎌 *أدخـل الـنـص الـذي تـريـد إرسـالـه عـنـد انـضـمـام شـخـص*\n\nيـمـكـنـك اسـتـخـدام @user للــمنشن', m, fake, )
}
handler.help = ['setwelcome']
handler.tags = ['grupo']
handler.command = /^الترحيب$/i

handler.group = true
handler.admin = true

export default handler
