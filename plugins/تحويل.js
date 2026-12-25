import { account, card, errCard } from '../lib/economy.js'

// تحويل كاش إلى شخص: .تحويل @شخص المبلغ
let handler = async (m, { text }) => {
  const user = account(m)
  const target = m.mentionedJid[0]
  if (!target) return m.reply(errCard('⚠️ *مـنـشـن الـشـخـص*'))
  const amount = parseInt(text.split(' ')[1])
  if (!amount || amount <= 0) return m.reply(errCard('⚠️ *حـدد مـبـلـغ صـحـيـح*'))
  if (user.money < amount) return m.reply(errCard('💸 *فـلـوسـك مـا تـكـفـي*'))
  if (!global.db.data.users[target]) global.db.data.users[target] = { money: 0, bank: 0 }
  user.money -= amount
  global.db.data.users[target].money += amount
  return m.reply(card('💸  تــحــويــل  💸', `✅ *تـم الـتـحـويـل بـنـجـاح*\n\n💰 *الـمـبـلـغ:* ${amount}`))
}
handler.help = ['تحويل']
handler.tags = ['economy']
handler.command = /^(تحويل)$/i
export default handler
