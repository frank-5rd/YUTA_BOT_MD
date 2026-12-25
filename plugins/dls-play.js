import { ytDownload, toBuffer, toAudioBuffer } from "../lib/shizuka-api.js"
import yts from "yt-search"
import fetch from "node-fetch"

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(`🎶 يـجـب إدخـال عــنوان
مـثـال: ${usedPrefix + command} محمد منير`)

  await m.react("🕘")

  try {
    let url = text.trim()
    let title = "غير معروف"
    let authorName = "غير معروف"
    let durationTimestamp = "غير معروفة"
    let views = 0
    let thumbnail = ""

    const isUrl = /^https?:\/\/\S+/i.test(url)

    if (isUrl) {
      if (!isYouTubeUrl(url)) {
        return m.reply("🚫 الـرابـط غـيـر صـالـح لـيـوتـيـوب")
      }

      const videoId = extractVideoId(url)
      if (!videoId) {
        return m.reply("🚫 لا يـمـكـن اسـتـخـراج ID الـفـيـديـو")
      }

      const res = await yts({ videoId })

      if (!res) {
        return m.reply("🚫 لا يـمـكـن الـحـصـول عـلـى مـعـلـومـات الـفـيـديـو")
      }

      title = res.title || title
      authorName = res.author?.name || authorName
      durationTimestamp = res.timestamp || durationTimestamp
      views = res.views || views
      thumbnail = res.thumbnail || thumbnail
      url = res.url || url
    } else {
      const res = await yts(url)

      if (!res?.videos?.length) {
        return m.reply("🚫 لا تـوجـد نـتـائـج")
      }

      const video = res.videos[0]
      title = video.title || title
      authorName = video.author?.name || authorName
      durationTimestamp = video.timestamp || durationTimestamp
      views = video.views || views
      url = video.url || url
      thumbnail = video.thumbnail || thumbnail
    }

    const vistas = formatViews(views)

    let fallbackThumb
    try {
      const fallbackThumbRes = await fetch("https://i.ibb.co/83pbxQN/5eecaebbc7c3.jpg")
      fallbackThumb = Buffer.from(await fallbackThumbRes.arrayBuffer())
      if (fallbackThumb.length < 500) throw new Error('bad thumb')
    } catch {
      fallbackThumb = (await import('fs')).readFileSync('./storage/logos/Menu1.jpg')
    }

    const fkontak = {
      key: {
        fromMe: false,
        participant: "0@s.whatsapp.net",
        remoteJid: "status@broadcast"
      },
      message: {
        locationMessage: {
          name: `『 ${title} 』`,
          jpegThumbnail: fallbackThumb
        }
      }
    }

    const caption = `
📹 مـعـلـومـات الـفـيـديـو

🎼 الـعـنـوان: ${title}
📺 الـقـنـاة: ${authorName}
👁️ الـمـشـاهـدات: ${vistas}
⏳ الـمـدة: ${durationTimestamp}
🔗 الـرابـط: ${url}`

    let thumb = fallbackThumb

    if (thumbnail) {
      try {
        thumb = (await conn.getFile(thumbnail)).data
      } catch {
        thumb = fallbackThumb
      }
    }

    await conn.sendMessage(
      m.chat,
      {
        image: thumb,
        caption
      },
      { quoted: fkontak }
    )

    await downloadMedia(conn, m, url, fkontak)
    await m.react("✅")
  } catch (e) {
    console.error(e)
    await m.reply("❌ تـعـذّر الـتـحـمـيـل حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل")
    await m.react("⚠️")
  }
}

const downloadMedia = async (conn, m, url, quotedMsg) => {
  try {
    const sent = await conn.sendMessage(
      m.chat,
      { text: "🎵 جـارٍ تـحـمـيـل الـصـوت..." },
      { quoted: m }
    )

    const d = await ytDownload(url, 'audio')
    const fileUrl = d.url
    const fileTitle = cleanName(d.title || "صوت")

    await conn.sendMessage(
      m.chat,
      {
        audio: await toAudioBuffer(fileUrl),
        mimetype: "audio/mpeg",
        fileName: `${fileTitle}.mp3`,
        ptt: false
      },
      { quoted: quotedMsg }
    )

    try {
      await conn.sendMessage(
        m.chat,
        {
          text: `✅ تـم الـتـحـمـيـل

🎼 الـعـنـوان: ${fileTitle}`,
          edit: sent.key
        }
      )
    } catch {
      await m.reply(`✅ تـم الـتـحـمـيـل

🎼 الـعـنـوان: ${fileTitle}`)
    }
  } catch (e) {
    console.error(e)
    await m.reply("❌ تـعـذّر الـتـحـمـيـل حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل")
    await m.react("💀")
  }
}

const cleanName = (name) =>
  String(name).replace(/[^\w\s._-]/gi, "").substring(0, 50)

const formatViews = (views) => {
  const n = Number(views)
  if (!n || Number.isNaN(n)) return "غير متوفرة"
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} مليار`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} مليون`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} الف`
  return n.toString()
}

const isYouTubeUrl = (url) => {
  return /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(url)
}

const extractVideoId = (url) => {
  const match =
    url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})(?:[?&/]|\b)/) ||
    url.match(/youtu\.be\/([0-9A-Za-z_-]{11})/)
  return match?.[1] || null
}

handler.command = ["اغنيه"]
handler.tags = ["descargas"]
handler.help = ['play']
handler.register = false

export default handler