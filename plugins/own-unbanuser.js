let handler = async (m, { conn, usedPrefix, command }) => {
let UNBANtext = `*⚠️ ضع علامه ع الشخص*\n\n💡 مثال\n*${usedPrefix + command} @${global.suittag}*`
if (!m.mentionedJid[0] && !m.quoted) return m.reply(UNBANtext, m.chat, { mentions: conn.parseMention(UNBANtext) })
let who
if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted.sender
else who = m.chat
let users = global.db.data.users
if (!users[who]) return m.reply('*⚠️ لا توجد بيانات لهذا المستخدم*')
users[who].banned = false
m.reply('*⏤͟͟͞͞🔓 تم فك الحظر عن هذا المستخدم بنجاح*\n\n*[✅] أصبح بإمكانه استخدام يوتا بوت مجددًا*')
}
handler.tags = ['owner']
handler.command = /^(فكبان|فك ?بان|بانفك|unbanuser)$/i
handler.rowner = true
export default handler
