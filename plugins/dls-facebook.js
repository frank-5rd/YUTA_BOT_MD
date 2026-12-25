import fetch from 'node-fetch'
import { facebookDownload, toBuffer } from '../lib/shizuka-api.js'

const handler = async (m, { args, conn, usedPrefix, command }) => {
  try {
    if (!args[0]) {
      return conn.reply(
        m.chat,
        `🔗 يـجـب إدخـال رابـط فـيـسـبـوك صـالـح

مـثـال: ${usedPrefix + command} https://www.facebook.com/...`,
        m
      )
    }

    if (m.react) await m.react('🕒')

    let videoUrl = await facebookDownload(args[0])
    let info = {}, author = {}
    if (!videoUrl) {
      const api = `https://yosoyyo-api-ofc.onrender.com/api/facebook?url=${encodeURIComponent(args[0])}&apiKey=yosoyyo_sk_2nbk5m69`
      const json = await (await fetch(api)).json().catch(() => ({}))
      const data = json.result || json.data || json
      info = data.info || {}
      author = data.author || {}
      const media = data.media || {}
      videoUrl = media.video_hd || media.video_sd
    }

    if (!videoUrl) {
      if (m.react) await m.react('✖️')
      return conn.reply(
        m.chat,
        `❌ لا يـمـكـن الـحـصـول عـلـى رابـط الـتـحـمـيـل
تـأكـد مـن صـحـة الـرابـط`,
        m
      )
    }

    const titulo = info.title || 'فيديو فيسبوك'
    const duracion = info.duration ? `⏱️ المدة: ${info.duration}` : ''
    const autorTxt = author.username ? `👤 المنشئ: ${author.username}` : ''

    let txt = `
📱 تـحـمـيـل فـيـسـبـوك

📝 العنوان: ${titulo}
${duracion}
${autorTxt}

✅ تم التحميل بنجاح`

    await conn.sendMessage(
      m.chat,
      { video: await toBuffer(videoUrl), mimetype: 'video/mp4', fileName: 'facebook.mp4', caption: txt },
      { quoted: m }
    )

    if (m.react) await m.react('✔️')

  } catch (error) {
    console.log('Facebook API Error:', error.message)
    if (m.react) await m.react('✖️')
    await m.reply(`❌ تـعـذّر الـتـحـمـيـل حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل`)
  }
}

handler.command = ['facebook', 'fb', 'فيسبوك', 'فيس']
handler.tags = ['descargas']
handler.help = ['facebook', 'fb']

export default handler