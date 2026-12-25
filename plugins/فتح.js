// فتح المجموعة: يستطيع كل الأعضاء الكتابة
var handler = async (m, { conn }) => {
  await conn.groupSettingUpdate(m.chat, 'not_announcement')
  await conn.reply(m.chat, '✅ *تـم فـتـح الـمـجـمـوعـة*', m)
}
handler.help = ['فتح']
handler.tags = ['grupo']
handler.command = /^(فتح)$/i
handler.admin = true
handler.botAdmin = true

export default handler
