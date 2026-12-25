let handler = async (m) => {
    let who
    if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : (m.quoted ? m.quoted.sender : null)
    else who = m.chat
    if (!who) throw '✳️ مـنـشـن الـمـسـتـخـدم أو رد عـلـى رسـالـتـه'

    let users = global.db.data.users
    if (!users[who]) throw '✳️ لا تـوجـد بـيـانـات لـهـذا الـمـسـتـخـدم'

    users[who].premium = false
    users[who].premiumTime = 0

    await m.reply(`≡ *🔻 إزالـة الـعـضـويـة الـمـمـيـزة*
┌──────────────
▢ *الـمـسـتـخـدم:* @${who.split('@')[0]}
└──────────────`, m.chat, { mentions: [who] })
}

handler.help = ['حذف بريم <@user>']
handler.tags = ['owner']
handler.command = ['حذفبريم', 'حذف_بريم', 'delprem']
handler.rowner = true

export default handler
