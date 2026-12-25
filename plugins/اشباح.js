import { findGhosts, listText } from '../lib/ghosts.js'

var handler = async (m, { conn, text, participants }) => {
  const { total, sider } = findGhosts(m, participants, text)
  if (total == 0) return conn.reply(m.chat, `🎌 *هـذه الـمـجـمـوعـة نـشـطـة، لا تـوجـد أشـبـاح*`, m, fake, )
  m.reply(listText(sider, 'فـحـص غـيـر الـنـشـطـاء', '*📝 مـلاحـظـة:*\nهـذا لـيـس دقـيـق 100%، الـبـوت يـبـدأ الـعـد مـن وقـت تـفـعـيـلـه'), null, { mentions: sider })
}
handler.help = ['اشباح']
handler.tags = ['grupo']
handler.command = /^(اشباح)$/i
handler.group = true
handler.botAdmin = true
handler.admin = true
handler.fail = null

export default handler
