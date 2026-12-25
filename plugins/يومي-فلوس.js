import { account, card, errCard } from '../lib/economy.js'

// الجائزة اليومية بالكاش (كل 24 ساعة)
let handler = async (m) => {
  const user = account(m)
  const cooldown = 86400000
  if (new Date - user.lastDaily < cooldown) {
    const hours = Math.floor((cooldown - (new Date - user.lastDaily)) / 3600000)
    return m.reply(card('⏳  يــومــيــة  ⏳', `⌛ *عـد بـعـد ${hours} سـاعـة*`))
  }
  const amount = Math.floor(Math.random() * 5000) + 2000
  user.money += amount
  user.lastDaily = new Date * 1
  return m.reply(card('🎁  الــيــومــيــة  🎁', `💸 *حـصـلـت عـلـى:* ${amount}`))
}
handler.help = ['يومي']
handler.tags = ['economy']
handler.command = /^(يومي)$/i
export default handler
