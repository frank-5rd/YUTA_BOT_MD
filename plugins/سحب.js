import { account, card, errCard } from '../lib/economy.js'

// سحب من البنك إلى الكاش: .سحب المبلغ
let handler = async (m, { text }) => {
  const user = account(m)
  const amount = parseInt(text)
  if (!amount || amount <= 0) return m.reply(errCard('⚠️ *حـدد مـبـلـغ*'))
  if (user.bank < amount) return m.reply(errCard('🏦 *لا يـوجـد هـذا الـمـبـلـغ فـي الـبـنـك*'))
  user.bank -= amount
  user.money += amount
  return m.reply(card('💵  ســحــب  💵', `✅ *تـم الـسـحـب بـنـجـاح*\n\n💰 *الـمـبـلـغ:* ${amount}`))
}
handler.help = ['سحب']
handler.tags = ['economy']
handler.command = /^(سحب)$/i
export default handler
