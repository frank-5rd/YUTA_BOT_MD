var handler = async (m, {usedPrefix}) => {

let who
if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : m.sender
else who = m.sender
let name = conn.getName(who)

conn.reply(m.chat, `🌱 *الـرصـيـد*
*الاسـم:* ${name}
*الـمـاسـه:* ${global.db.data.users[who].diamond}

📄 *مـلاحـظـه*
يـمـكـنـك شـراء الـمـزيـد مـن الـمـاس بـاسـتـخـدام الأوامـر: 👇

!شراء ماس <الكميه>
_(لـشـراء كـمـيـة مـحـدده)_

> مـثـال !شراء ماس 10

!شراء_الكل ماس
_(لـشـراء كـل الـمـاس)_`, m, fake, )

}
handler.help = ['bal']
handler.tags = ['rg']
handler.command = ['bal', 'الألماس', 'الماس', 'balance']

handler.register = true 

export default handler
