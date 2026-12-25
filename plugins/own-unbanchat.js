let handler = async (m) => {
global.db.data.chats[m.chat].isBanned = false
m.reply(`*[🔓] تم فك الحظر عن هذه الدردشة بنجاح*\n\n*يمكنكم الآن استخدام يوتا بوت مجددًا*`)
}
handler.help = ['unbanchat']
handler.tags = ['owner']
handler.command = /^(فك ?بانشات|الغاء ?بانشات|فكحظرشات|بانشات_?فك|unbanchat)$/i
handler.group = true
handler.rowner = true
export default handler
