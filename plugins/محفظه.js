import { account, card, errCard } from '../lib/economy.js'

// عرض الرصيد: الكاش والبنك
let handler = async (m) => {
  const user = account(m)
  return m.reply(card('🪙  الــرصــيــد  🪙', `💵 *الـكـاش:* ${user.money}\n🏦 *الـبـنـك:* ${user.bank}`))
}
handler.help = ['محفظه']
handler.tags = ['economy']
handler.command = /^(فلوس|رصيد|محفظه)$/i
export default handler
