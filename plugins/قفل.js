// قفل المجموعة: الأعضاء لا يستطيعون الكتابة (المشرفون فقط)
var handler = async (m, { conn }) => {
  await conn.groupSettingUpdate(m.chat, 'announcement')
  await conn.reply(m.chat, '✅ *تـم غـلـق الـمـجـمـوعـة*', m)
}
handler.help = ['قفل']
handler.tags = ['grupo']
handler.command = /^(قفل)$/i
handler.admin = true
handler.botAdmin = true

export default handler
