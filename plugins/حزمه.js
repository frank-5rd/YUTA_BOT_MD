import fetch from 'node-fetch'

let handler = async (m, { text, usedPrefix, command }) => {
  if (!text) return conn.reply(m.chat, `🔍 *يـجـب إدخـال اسـم الـمـكـتـبـة أو الـبـاكـيـج*

مـثـال: ${usedPrefix + command} yt-search`, m)

  try {
    await m.react('📦')
    conn.reply(m.chat, `📦 *جـارٍ الـبـحـث فـي مـكـتـبـة NPM...*`, m)

    let res = await fetch(`http://registry.npmjs.com/-/v1/search?text=${text}`)
    let { objects } = await res.json()

    if (!objects.length) return conn.reply(m.chat, `🔍 *لا تـوجـد نـتـائـج لـ:* ${text}`, m)

    let txt = objects.map(({ package: pkg }) => {
      return `
*━─━─━─━─━─━─━─━*
*📦  مـكـتـبـة NPM  📦*
*━─━─━─━─━─━─━─━*

📖 *الاسـم:* ${pkg.name}
📌 *الـنـسـخـة:* V${pkg.version}
🔗 *الـرابـط:* ${pkg.links.npm}
📝 *الـوصـف:* ${pkg.description || 'لا يـوجـد وصـف'}

*━─━─━─━─━─━─━─━*`
    }).join`\n\n`

    await conn.reply(m.chat, txt, m, fake)
    await m.react('✔️')
  } catch {
    await conn.reply(m.chat, `⚠️ *حـدث خـلـل*\n> اسـتـخـدم *${usedPrefix}ابلاغ* للإبـلاغ`, m)
    await m.react('✖️')
  }
}

handler.help = ['npmjs']
handler.tags = ['search']
handler.command = ['npmjs', 'مكتبه', 'حزمه']
handler.register = true

export default handler