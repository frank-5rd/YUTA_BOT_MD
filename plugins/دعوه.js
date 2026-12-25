var handler = async (m, { conn, args, text, usedPrefix, command }) => {

let who 
if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted ? m.quoted.sender : text
else who = m.chat
let name = await conn.getName(m.sender)	
let user = global.db.data.users[who]
let nom = conn.getName(m.sender)
if (!global.db.data.settings[conn.user.jid].restrict) return conn.reply(m.chat, `🚩 *هـــذه الـــوظـــيــفــة مـــعـــطـــلـــة*`, m, fake, )
if (!text) return conn.reply(m.chat, `🎌 *أدخـــل رقـــم الـــشـــخـــص الـــذي تـــريـــد إضـــافـــتـــه*\n\nمـــثـــال: !${command} 201021902759`, m, fake, )
if (text.includes('+')) return conn.reply(m.chat, `🚩 *أدخـــل الـــرقـــم كـــامـــلاً بـــدون الـ (+) *`, m, fake, )
let group = m.chat
let link = 'https://chat.whatsapp.com/' + await conn.groupInviteCode(group)
 
await conn.reply(text+'@s.whatsapp.net', `🎌 *مـــرحـــبـــاً! أنـــا بـــوت يـــوتـــا، أحـــد الـــأشـــخـــاص قـــد دعـــاك إلـــى مـــجـــمـــوعـــتـــه*\n\nالـــرابـــط\n${link}`, m, {mentions: [m.sender]} )
conn.reply(m.chat, `🎌 *تـــم إرســـال الـــدعـــوة إلـــى خـــاص*\n${nom}`, m, fake, ) 

}
handler.help = ['add']
handler.tags = ['grupo']
handler.command = /^(add|agregar|invitar|دعوه|دعوة|añadir|\+)$/i

handler.group = true
handler.admin = true
handler.botAdmin = true
handler.fail = null

export default handler