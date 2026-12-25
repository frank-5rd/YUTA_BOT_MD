import fs from 'fs'

async function handler(m, {usedPrefix}) {

const user = m.sender.split('@')[0]
if (fs.existsSync('./jadibts/' + user + '/creds.json')) {
let token = Buffer.from(fs.readFileSync('./jadibts/' + user + '/creds.json'), 'utf-8').toString('base64')

await conn.reply(m.chat, `🥷🏻 *الـرمـز يـتـيـح لـك تـسـجـيـل الـدخـول فـي بـوتـات اخـرى، نـنـصـح بـعـدم مـشـاركـتـه مـع احـد*\n\nرمـزك هـو:`, m, fake, )
await conn.reply(m.chat, token, m, fake, )
} else {
await conn.reply(m.chat, `⭐ *لـيـس لـديـك اي رمـز فـعـال، اسـتـخـدم الـامـر !تنصيب لـانـشـاء واحـد*`, m, fake, )
}

}
handler.help = ['token', 'gettoken', 'serbottoken']
handler.command = ['token', 'جلستي', 'serbottoken']
handler.tags = ['jadibot']

handler.private = true
handler.register = true

export default handler 
