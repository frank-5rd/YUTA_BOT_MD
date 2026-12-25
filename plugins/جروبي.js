var handler = async (m, { conn, participants, groupMetadata }) => {
 
let pp = await conn.profilePictureUrl(m.chat, 'image').catch(_ => null) || './storage/logos/Menu1.jpg' 
let { isBanned, welcome, detect, sWelcome, sBye, sPromote, sDemote, antiLink, antiLink2, antiToxic, antiTraba, antiStatus, antiSticker, autolevelup, modohorny, autosticker, audios, delete: del } = global.db.data.chats[m.chat]
let groupAdmins = participants.filter(p => p.admin) 
let listAdmin = groupAdmins.map((v, i) => `${i + 1}. @${v.id.split('@')[0]}`).join('\n')
let owner = groupMetadata.owner || groupAdmins.find(p => p.admin === 'superadmin')?.id || m.chat.split`-`[0] + '@s.whatsapp.net'
let text = `🚩 *مـعـلـومـات الـمـجـمـوعـه*

• *الـمـعـرف*
${groupMetadata.id}

• *اسـم الـمـجـمـوعـه*
${groupMetadata.subject}

• *عـدد الأعـضـاء*
${participants.length} عـضـو

• *مـنـشـئ الـمـجـمـوعـه*
@${owner.split('@')[0]}

• *أدمـنـز الـمـجـمـوعـه*
${listAdmin}

• *الإعـدادات مـفـعـل/مـعـطـل*
الـتـرحـيـب: ${welcome ? '✅' : '❌'}
كـشـف الـتـغـيـيـرات: ${detect ? '✅' : '❌'}
مـضـاد الـروابـط: ${antiLink ? '✅' : '❌'}
مـضـاد الـروابـط 2: ${antiLink2 ? '✅' : '❌'}
مـضـاد الـسـب: ${antiToxic ? '✅' : '❌'}
مـضـاد الـتـخـريـب: ${antiTraba ? '✅' : '❌'}
مـضـاد الـحـالات: ${antiStatus ? '✅' : '❌'}
مـضـاد الـمـلـصـقـات: ${antiSticker ? '✅' : '❌'}
الـتـرقـيـة الـتـلـقـائـيـة: ${autolevelup !== false ? '✅' : '❌'}

• *الـوصـف*
${groupMetadata.desc?.toString() || '⚠️ لا يـوجـد وصـف!!'}
`.trim()

conn.sendFile(m.chat, pp, 'error.jpg', text, m, false, { mentions: [...groupAdmins.map(v => v.id), owner] })

}
handler.help = ['infogrupo']
handler.tags = ['grupo']
handler.command = /^(جروبي|gro?upinfo|info(gro?up|gc))$/i

handler.group = true

export default handler
