import { account, card, errCard } from '../lib/economy.js'

// إيداع كاش في البنك: .ايداع المبلغ
let handler = async (m, { text }) => {
  const user = account(m)
  const amount = parseInt(text)
  if (!amount || amount <= 0) return m.reply(errCard('⚠️ *حـدد مـبـلـغ*'))
  if (user.money < amount) return m.reply(errCard('💸 *فـلـوسـك مـا تـكـفـي*'))
  user.money -= amount
  user.bank += amount
  return m.reply(card('🏦  إيـــداع  🏦', `✅ *تـم الإيـداع بـنـجـاح*\n\n💰 *الـمـبـلـغ:* ${amount}`))
}
handler.help = ['ايداع']
handler.tags = ['economy']
handler.command = /^(ايداع)$/i
export default handler
