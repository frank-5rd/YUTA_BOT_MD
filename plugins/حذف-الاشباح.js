import { findGhosts, listText, sameUser as areJidsSameUser } from '../lib/ghosts.js'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const MAX_KICK = 100   // سقف أمان لكل تشغيل

var handler = async (m, { conn, text, participants }) => {
  const { total, sider } = findGhosts(m, participants, text)
  if (total == 0) return conn.reply(m.chat, `🎌 *هـذه الـمـجـمـوعـة نـشـطـة لا تـوجـد أشـبـاح*`, m, fake, )
  await m.reply(listText(sider, 'حـذف غـيـر الـنـشـطـاء', '❗ _الـبـوت سـيـحـذف الـمـسـتـخـدمـيـن مـن الـقـائـمـة كـل 10 ثـوانـي_'), null, { mentions: sider })
  await delay(10000)
  const chat = global.db.data.chats[m.chat]
  const wasWelcome = chat.welcome
  chat.welcome = false        // لا ترحيب/وداع أثناء الحذف
  let removed = 0
  try {
    for (const user of sider.slice(0, MAX_KICK)) {
      if (areJidsSameUser(user, conn.user.id) || !user.endsWith('@s.whatsapp.net')) continue
      const p = participants.find((v) => areJidsSameUser(v.id, user))
      if (!p || p.admin) continue                      // لا نحذف المشرفين ولا غير الموجودين
      await conn.groupParticipantsUpdate(m.chat, [user], 'remove')
      removed++
      await delay(10000)
    }
  } finally { chat.welcome = wasWelcome ?? true }
  await conn.reply(m.chat, `✅ *تـم حـذف ${removed} مـن الأشـبـاح*`, m)
}
handler.help = ['حذف_الاشباح']
handler.tags = ['grupo']
handler.command = /^(حذف_الاشباح)$/i
handler.group = true
handler.botAdmin = true
handler.admin = true
handler.fail = null

export default handler
