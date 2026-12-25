import { account, card, errCard } from '../lib/economy.js'

// سرقة كاش من شخص (احتمال 50%): .سرقه @شخص
let handler = async (m) => {
  const user = account(m)
  const target = m.mentionedJid[0]
  if (!target) return m.reply(errCard('😈 *مـنـشـن الـضـحـيـة*'))
  if (!global.db.data.users[target]) return m.reply(errCard('👤 *هـذا الـشـخـص مـا عـنـده حـسـاب*'))
  const victim = global.db.data.users[target]
  if (victim.money < 1000) return m.reply(card('💀  مــفــلــس  💀', '🫸 *الـضـحـيـة مـفـلـسـة*'))
  if (Math.random() >= 0.5) {
    const fine = 1000
    user.money -= fine
    return m.reply(card('🚔  انــمــســكــت  🚔', `💸 *دفـعـت غـرامـة:* ${fine}`))
  }
  let stolen = Math.floor(Math.random() * 4000) + 1000
  if (victim.money < stolen) stolen = victim.money
  victim.money -= stolen
  user.money += stolen
  return m.reply(card('😈  ســـرقـــة  😈', `✅ *سـرقـة نـاجـحـة*\n\n💰 *سـرقـت:* ${stolen}`))
}
handler.help = ['سرقه']
handler.tags = ['economy']
handler.command = /^(سرقه)$/i
export default handler
