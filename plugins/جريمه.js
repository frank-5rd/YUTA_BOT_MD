//CÓDIGO CREADO POR elrebelde21 : https://github.com/elrebelde21

let crime = 500
let diamante = 10

var handler = async (m, {conn, usedPrefix, command, groupMetadata, participants, isPrems}) => {

const date = global.db.data.users[m.sender].crime + 3600000 //3600000 = 1 hs
if (new Date - global.db.data.users[m.sender].crime < 3600000) return conn.reply(m.chat, `🚔 الـشـرطـه تـراقـب، عـد بـعـد ${msToTime(date - new Date())}`, m, fake, )
let randow;
if (m.isGroup) randow = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted ? m.quoted.sender : false
else randow = m.chat
try {
let ps = groupMetadata.participants.map(v => v.id)
let randow = ps.getRandom()
let users = global.db.data.users[randow]
const exp = Math.floor(Math.random() * 9000)
const diamond = Math.floor(Math.random() * 150)
const money = Math.floor(Math.random() * 9000)
let or = ['text', 'text2', 'text3', 'text4', 'text5']
let media = or[Math.floor(Math.random() * 5)]
global.db.data.users[m.sender].crime = new Date * 1
if (media === 'text') return conn.reply(m.chat, `🪙 ${pickRandom(global.robar)} ${exp} XP`).catch(global.db.data.users[m.sender].exp += exp, m, fake, )
if (media === 'text2') return conn.reply(m.chat, `🚔 ${pickRandom(global.robmal)} ${exp} XP`).catch(global.db.data.users[m.sender].exp -= crime)
if (media === 'text3') return conn.reply(m.chat, `🪙 *${pickRandom(global.robar)}*\n\n*${diamond}* مـاسـه\n*${money}* عـمـلات`).catch(global.db.data.users[m.sender].limit += diamond).catch(global.db.data.users[m.sender].money += money, m, fake, )
if (media === 'text4') return conn.reply(m.chat, `🚔 ${pickRandom(global.robmal)}\n\n*${diamond}* مـاسـه\n*${money}* عـمـلات`).catch(global.db.data.users[m.sender].limit -= diamante).catch(global.db.data.users[m.sender].money -= crime, m, fake, )
if (media === 'text5') return conn.reply(m.chat, `💰 لـقـد سـرقـت مـن @${randow.split`@`[0]} مـبـلـغ ${exp} XP`, m, {contextInfo: {mentionedJid: [randow]}}).catch(global.db.data.users[m.sender].exp += exp).catch(global.db.data.users[randow].exp -= crime)
} catch (e) {
console.log(e)
}

}
handler.help = ['crime']
handler.tags = ['rg']
handler.command = /^(جريمة|جريمه)$/i

handler.register = true
handler.group = true

export default handler

function msToTime(duration) {
var milliseconds = parseInt((duration % 1000) / 100),
seconds = Math.floor((duration / 1000) % 60),
minutes = Math.floor((duration / (1000 * 60)) % 60),
hours = Math.floor((duration / (1000 * 60 * 60)) % 24)
hours = (hours < 10) ? '0' + hours : hours
minutes = (minutes < 10) ? '0' + minutes : minutes
seconds = (seconds < 10) ? '0' + seconds : seconds
return hours + ' سـاعـه ' + minutes + ' دقـيـقـه'
}

function pickRandom(list) {
return list[Math.floor(list.length * Math.random())]
}

global.robar = ['سـرقـت بـنـكـا 🏦 وحـصـلـت عـلـى', 'تـفـاوضـت مـع زعـيـم الـعـصـابـه وحـصـلـت عـلـى :', 'كـادت الـشـرطـه تـمـسـك بـك لـكـنـك تـمـكـنـت مـن سـرقـة مـبـلـغ قـيـم مـن 💰. احـذر الـمـره الـقـادمـه! حـصـلـت عـلـى:', 'دفـع لـك رجـال الـعـصـابـات :', 'سـرقـت مـشـرف الـمـجـمـوعـه', 'سـرقـت مـن رئـيـسـك مـبـلـغ :', 'سـرقـت مـن شـخـص مـشـهـور مـبـلـغ :', 'تـسـلـلـت إلـى الـمـتـحـف وسـرقـت عـمـلا فـنـيـا ثـمـيـنـا:', 'تـسـلـلـت إلـى مـحـل مـجـوهـرات وحـصـلـت عـلـى غـنـيـمـه مـذهـلـه:', 'أصـبـحـت الـلـص الأكـثـر طـلـبـا فـي الـبـلاد، حـصـلـت عـلـى:', 'سـرقـت شـاحـنـة مـلـيـئـة بـبـضـائـع قـيـمـه وحـصـلـت عـلـى', 'هـاجـمـت قـطـارا وحـصـلـت عـلـى', 'سـرقـت طـائـرة مـحـمـلـة بـالـبـضـائـع وحـصـلـت عـلـى', 'تـظـاهـرت بـأنـك مـلـيـونـيـر لـسـرقـة جـوهـرة فـريـده، حـصـلـت عـلـى', 'دخـلـت مـنـزل جـامـع لـوحـات فـنـيـه وسـرقـت قـطـعـة لا تـقـدر بـثـمـن، حـصـلـت عـلـى', 'خـطـفـت رجـل أعـمـال وحـصـلـت عـلـى فـديـة كـبـيـره:', 'هـددت سـيـاسـيـا وحـصـلـت عـلـى مـبـلـغ كـبـيـر مـن الـمـال:', 'رشـيـت ضـابـط شـرطـه لـلـحـصـول عـلـى مـعـلـومـات قـيـمـه، حـصـلـت عـلـى'];
global.robmal = ['رأتـك الـشـرطـه 🙀👮‍♂️ خـسـرت', 'ذهـبـت لـسـرقـة بـنـك 🏦 وخـانـك شـريـكـك وأبـلـغ الـشـرطـه، خـسـرت', 'لـم تـسـتـطـع الـهـروب مـن الـشـرطـه 🚔🤡، خـسـرت :', 'حـاولـت سـرقـة كـازيـنـو لـكـن تـم اكـتـشـافـك، خـسـرت', 'أمـسـكـوا بـك وأنـت تـحـاول سـرقـة مـتـجـر، خـسـرت :', 'رن جـرس الإنـذار وأنـت تـحـاول سـرقـة مـسـتـودع، خـسـرت', 'أمـسـكـك صـاحـب الـمـكـان مـتـلـبـسـا، خـسـرت', 'حـاولـت اخـتـراق حـسـاب بـنـكـي لـكـن تـم تـتـبـعـك، خـسـرت', 'تـم اكـتـشـافـك وأنـت تـحـاول رشـوة ضـابـط، خـسـرت', 'فـشـلـت خـطـتـك لـابـتـزاز رجـل أعـمـال، خـسـرت']
