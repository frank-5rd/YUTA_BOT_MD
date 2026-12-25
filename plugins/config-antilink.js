let linkRegex = /chat.whatsapp.com\/([0-9A-Za-z]{20,24})/i

export async function before(m, { isAdmin, isBotAdmin }) {
if (m.isBaileys && m.fromMe)
return !0
if (!m.isGroup) return !1
let chat = global.db.data.chats[m.chat]
let delet = m.key.participant
let bang = m.key.id
let bot = global.db.data.settings[this.user.jid] || {}
const isGroupLink = linkRegex.exec(m.text)
const grupo = `https://chat.whatsapp.com`
if (isAdmin && chat.antiLink && m.text.includes(grupo)) return this.reply(m.chat, `🥷🏻 *انـتـبـاه!! الـحـمـايـة مـن الـروابـط مـفـعـلـة لـكـنـك مـشـرف، تـم انـقـاذك!*`, m, fake, )
if (chat.antiLink && isGroupLink && !isAdmin) {
if (isBotAdmin) {
const linkThisGroup = `https://chat.whatsapp.com/${await this.groupInviteCode(m.chat)}`
if (m.text.includes(linkThisGroup)) return !0
}
await this.reply(m.chat, `⭐ *تـم رصـد رابـط!*\n\n*${await this.getName(m.sender)} ارسـلـت رابـطـا مـمـنـوعـا لـذلـك سـيـتـم حـذفـك*`, m, fake, )
if (!isBotAdmin) return this.reply(m.chat, `⭐ *لـسـت مـشـرفـا، لـا اسـتـطـيـع حـذف الـدخـلـاء*`, m, fake, )
if (isBotAdmin) {
await this.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: bang, participant: delet }})
await this.groupParticipantsUpdate(m.chat, [m.key.participant || m.sender], 'remove')
}
}
return !0

}