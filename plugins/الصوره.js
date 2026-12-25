var handler = async (m, { conn, usedPrefix, command }) => {

let q = m.quoted ? m.quoted : m
let mime = (q.msg || q).mimetype || q.mediaType || ''
if (/image/.test(mime)) {
let img = await q.download()
if (!img) return conn.reply(m.chat, '🎌 *يـجـب الــرد ع صـوره*', m, fake, )
await conn.updateProfilePicture(m.chat, img).then(_ => conn.reply(m.chat, '✅ *تـم تـحـديـث الـصـوره بـنـجـاح*', m, fake, ))
} else return conn.reply(m.chat, '🎌 *يـجـب وسـم صـوره*', m, fake, )

}
handler.help = ['setpp', 'setppgc', 'setppgroup']
handler.tags = ['grupo']
handler.command = /^الصوره(group|grup|gc)?$/i

handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
