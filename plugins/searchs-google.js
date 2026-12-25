import fetch from 'node-fetch'
const rcanal = global.rcanal || {}

var handler = async (m, { conn, text, args, usedPrefix }) => {
  if (!text) return m.reply(`✩ *يـجـب إدخـال كـلـمـة الـبـحـث فـي جـوجـل*

مـثـال: ${usedPrefix}google قطط فضولية`)

  await m.react('🕒')

  const apiUrl = `${global.APIs.delirius.url}/search/googlesearch?query=${encodeURIComponent(text)}`
  const maxResults = Number(args[1]) || 3

  try {
    const response = await fetch(apiUrl)
    if (!response.ok) throw new Error('لا يمكن الاتصال بواجهة البرمجة')

    const result = await response.json()
    if (!result.status || !Array.isArray(result.data) || !result.data.length) {
      await m.react('✖️')
      return conn.sendMessage(m.chat, { text: '❌ *لا تـوجـد نـتـائـج لـهـذا الـبـحـث*', ...rcanal }, { quoted: m })
    }

    let replyMessage = `*━─━─━─━─━─━─━─━*\n*🔍 نـتـائـج الـبـحـث* *<${text}>*\n*━─━─━─━─━─━─━─━*\n\n`
    result.data.slice(0, maxResults).forEach((item, index) => {
      replyMessage += `*${index + 1}. ${item.title || 'بـدون عـنـوان'}*\n`
      replyMessage += `📝 *الـوصـف:* ${item.description ? `${item.description}` : '_لا يـوجـد وصـف_'}\n`
      replyMessage += `🔗 *الـرابـط:* ${item.url || '_لا يـوجـد'}\n\n`
    })

    await conn.sendMessage(m.chat, { text: replyMessage.trim(), ...rcanal }, { quoted: m })
    await m.react('✔️')
  } catch (error) {
    await m.react('✖️')
    await conn.sendMessage(m.chat, { text: `⚠️ *حـدث مـشـكـلـة*\n> اسـتـخـدم *${usedPrefix}ابلاغ* للإبـلاغ`, ...rcanal }, { quoted: m })
  }
}

handler.help = ['search']
handler.tags = ['search']
handler.command = ['search', 'google', 'جوجل', 'بحث']
handler.group = true

export default handler