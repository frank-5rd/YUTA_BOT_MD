// 𝐂𝐨́𝐝𝐢𝐠𝐨 𝐡𝐞𝐜𝐡𝐨 𝐲 𝐚𝐝𝐚𝐩𝐭𝐚𝐝𝐨 𝐩𝐨𝐫 @Kimdanbot-MD
//https://github.com/Kimdanbot-MD

var handler = async (m, { conn, args, text, usedPrefix, command }) => {

// جلب جميع طلبات الانضمام المعلقة
let requests = await conn.groupRequestParticipantsList(m.chat)
if (requests.length === 0) return conn.reply(m.chat, `🎌 *لا تـوجـد طـلـبـات انـضـمـام مـعـلـقـة*`, m, fake, )

// استخراج أرقام جميع الطلبات
let users = requests.map(v => v.jid)

await conn.groupRequestParticipantsUpdate(m.chat, users, 'approve')
conn.reply(m.chat, `✅ *تـم الـمـوافـقـة عـلـى جـمـيـع الطـلـبـات (${users.length})*`, m, fake, )

}
handler.help = ['aprobar']
handler.tags = ['grupo']
handler.command = /^(قبول|موافقه|acepta|aceptar|\+)$/i

handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler