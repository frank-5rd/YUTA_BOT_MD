/*const xpperdiamond = 350 
let handler = async (m, { conn, command, args }) => {
  let count = command.replace(/^buy/i, '')
  count = count ? /all/i.test(count) ? Math.floor(global.db.data.users[m.sender].exp / xpperdiamond) : parseInt(count) : args[0] ? parseInt(args[0]) : 1
  count = Math.max(1, count)
  if (global.db.data.users[m.sender].exp >= xpperdiamond * count) {
    global.db.data.users[m.sender].exp -= xpperdiamond * count
    global.db.data.users[m.sender].diamond += count
    conn.reply(m.chat, `*إيـصـال الـدفـع 📝*
    
*الـشـراء* : + ${count}💎 
*الـمـصـروف* : -${xpperdiamond * count} XP`, m)
  } else conn.reply(m.chat, `*⚠️ لا تـمـلـك XP كـافـيـه لـشـراء ${count} مـاسـه 💎*`, m)
}
handler.help = ['buy', 'buyall']
handler.tags = ['rg']
handler.command = ['buy', 'buyall'] 
handler.register = true
handler.disabled = false

export default handler
*/

const items = {
buy: {
limit: { exp: 350 },
potion: { money: 5 },
pickaxe: { money: 30 } 
},
sell: {
potion: { money: 10 },
diamond: { money: 5 },
pickaxe: { money: 15 }
}}

var handler = async (m, { command, usedPrefix, args }) => {

let user = global.db.data.users[m.sender]
const listItems = Object.fromEntries(Object.entries(items[command.toLowerCase()]).filter(([v]) => v && v in user))
const info = `🛍️ *صـيـغـة الاسـتـخـدام*
!${command} 

مـثـال الاسـتـخـدام: !${command} ماس 10
    
📍 *قـائـمـة الـعـنـاصـر:*
${Object.keys(listItems).map((v) => {
let paymentMethod = Object.keys(listItems[v]).find(v => v in user)
return `${global.rpg.emoticon(v)}${v} ${listItems[v][paymentMethod]} ${global.rpg.emoticon(paymentMethod)}${paymentMethod}`.trim()}).join('\n')}`.trim()
  
const item = (args[0] || '').toLowerCase()
const total = Math.floor(isNumber(args[1]) ? Math.min(Math.max(parseInt(args[1]), 1), Number.MAX_SAFE_INTEGER) : 1) * 1
if (!listItems[item]) return conn.reply(m.chat, info, m, fake, )
if (command.toLowerCase() == 'شراء') {
let paymentMethod = Object.keys(listItems[item]).find(v => v in user)
if (user[paymentMethod] < listItems[item][paymentMethod] * total) return conn.reply(m.chat, `🪙 لا تـمـلـك *${global.rpg.emoticon(paymentMethod)}${paymentMethod}* كـافـيـه لـشـراء *${total}* ${global.rpg.emoticon(item)}${item}. تـحـتـاج *${(listItems[item][paymentMethod] * total) - user[paymentMethod]}* أكـثـر مـن ${paymentMethod} لـلـشـراء`, m, fake, )
user[paymentMethod] -= listItems[item][paymentMethod] * total
user[item] += total
return conn.reply(m.chat, `🛍️ لـقـد اشـتـريـت *${total}* ${global.rpg.emoticon(item)}${item}`, m, fake, )
} else {
if (user[item] < total) return conn.reply(m.chat, `🪙 لا تـمـلـك *${global.rpg.emoticon(item)}${item}* كـافـيـه، لـلـبـيـع لـديـك فـقـط ${user[item]} عـنـصـر`, m, fake, )
user[item] -= total
user.money += listItems[item].money * total
return conn.reply(m.chat, `🛍️ لـقـد بـعـت *${total}* ${global.rpg.emoticon(item)}${item}`, m, fake, )
}

}
handler.help = ['buy', 'sell']
handler.tags = ['rpg']
handler.command = /^(شراء|sell)$/i

handler.register = true

export default handler

function isNumber(number) {
if (!number) return number
number = parseInt(number)
return typeof number == 'number' && !isNaN(number)
}
