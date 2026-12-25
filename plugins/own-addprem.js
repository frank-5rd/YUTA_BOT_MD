let handler = async (m, { conn, text }) => {
    let who
    if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : (m.quoted ? m.quoted.sender : null)
    else who = m.chat
    if (!who) throw '✳️ مـنـشـن الـمـسـتـخـدم أو رد عـلـى رسـالـتـه'
    let txt = text.replace('@' + who.split`@`[0], '').trim()
    let days = parseInt(txt) || 30
    if (isNaN(days) || days < 1) throw '🔢 عـدد أيـام غـيـر صـالـح'

    let users = global.db.data.users
    if (!users[who]) throw '✳️ لا تـوجـد بـيـانـات لـهـذا الـمـسـتـخـدم'

    let now = Date.now()
    let base = users[who].premiumTime > now ? users[who].premiumTime : now
    users[who].premium = true
    users[who].premiumTime = base + days * 86400000

    await m.reply(`≡ *⭐ تـرقـيـة إلـى مـمـيـز*
┌──────────────
▢ *الـمـسـتـخـدم:* @${who.split('@')[0]}
▢ *الـمـدة:* ${days} يـوم
└──────────────`, m.chat, { mentions: [who] })
}

handler.help = ['بريم <@user> <أيام>']
handler.tags = ['owner']
handler.command = ['بريم', 'اضافةبريم', 'addprem']
handler.rowner = true

export default handler
