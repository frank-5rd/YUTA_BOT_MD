var handler = async (m, { conn, text, usedPrefix, command }) => {

let poin = 500
let poin2 = 20

if (!text) return conn.reply(m.chat, `🎌 *اخـتـر حـجـر/ورقـة/مـقـص*\n\nمـثـال، !${command} مقص`, m, fake, )

var astro = Math.random()

if (astro < 0.34) {
astro = 'حجر'
} else if (astro > 0.34 && astro < 0.67) {
astro = 'ورقه'
} else {
astro = 'مقص'
}

if (text == astro) {
global.db.data.users[m.sender].exp += 100
global.db.data.users[m.sender].diamond += 5

conn.reply(m.chat, `🚩 *تـعـادل*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n(±)100 XP ✨\n(±)5 مـاسـه 💎`, m, fake, )
} else if (text == 'حجر') {
if (astro == 'ورقه') {
  
global.db.data.users[m.sender].exp += 300
global.db.data.users[m.sender].diamond += 10

conn.reply(m.chat, `🎌 *فـزت*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n+${poin} XP ✨\n+${poin2} مـاسـه 💎`, m, fake, )
} else {
global.db.data.users[m.sender].diamond -= 10
global.db.data.users[m.sender].exp -= 300

conn.reply(m.chat, `🚩 *خـسـرت*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n-${poin} XP ✨\n-${poin2} مـاسـه 💎`, m, fake, )
}
} else if (text == 'ورقه') {
if (astro == 'مقص') {
global.db.data.users[m.sender].diamond += 20
global.db.data.users[m.sender].exp += 500

conn.reply(m.chat, `🎌 *فـزت*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n+${poin} XP ✨\n+${poin2} مـاسـه 💎`, m, fake, )
} else {
global.db.data.users[m.sender].diamond -= 15
global.db.data.users[m.sender].exp -= 150

conn.reply(m.chat, `🚩 *خـسـرت*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n-${poin} XP ✨\n-${poin2} مـاسـه 💎`, m, fake, )
}
} else if (text == 'مقص') {
if (astro == 'حجر') {
global.db.data.users[m.sender].diamond += 25
global.db.data.users[m.sender].exp += 600

conn.reply(m.chat, `🎌 *فـزت*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n+${poin} XP ✨\n+${poin2} مـاسـه 💎`, m, fake, )
} else {
global.db.data.users[m.sender].diamond -= 10
global.db.data.users[m.sender].exp -= 300
conn.reply(m.chat, `🚩 *خـسـرت*\n\n> أنـت: ${text}\n> الـبـوت: ${astro}\n\n-${poin} XP ✨\n-${poin2} مـاسـه 💎`, m, fake, )
}

} else {
return conn.reply(m.chat, `🎌 *اخـتـر حـجـر/ورقـة/مـقـص*\n\nمـثـال، !${command} مقص`, m, fake, )
}

}
handler.help = ['ppt']
handler.tags = ['juegos']
handler.command = ['لعبه']

handler.register = true

export default handler
