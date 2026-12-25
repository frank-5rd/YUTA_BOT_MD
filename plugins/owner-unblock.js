// فك بلوك رقم على واتساب (للمطور الرئيسي فقط)
const handler = async (m, { text, conn, usedPrefix, command }) => {
  const who = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted ? m.quoted.sender : text ? text.replace(/[^0-9]/g, '') + '@s.whatsapp.net' : false
  if (!who) return conn.reply(m.chat, `*[👾] منشن او قم بالرد علي الشخص الي عايز فك بلوكه مثل:*\n*—◉ ${usedPrefix + command} @${m.sender.split('@')[0]}*`, m, { mentions: [m.sender] })
  await conn.updateBlockStatus(who, 'unblock')
  await conn.reply(m.chat, `*[👾] تم استخدام الأمر بنجاح ${command} للمستخدم/ه @${who.split('@')[0]}*`, m, { mentions: [who] })
}
handler.help = ['فكالبلوك']
handler.tags = ['owner']
handler.command = /^(فكالبلوك|unblock)$/i
handler.rowner = true
export default handler
