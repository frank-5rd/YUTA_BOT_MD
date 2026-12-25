import { ytDownload, toBuffer, toAudioBuffer } from "../lib/shizuka-api.js"
import yts from "yt-search"
import fetch from "node-fetch"

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(`🎶 يـجـب إدخـال رابـط فـيـديـو يـوتـيـوب`)

  await m.react("🕘")

  try {
    let url = text.trim()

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

      url = res.url || url
    } else {
      const res = await yts(url)

      if (!res?.videos?.length) {
        return m.reply("🚫 لا تـوجـد نـتـائـج")
      }

      const video = res.videos[0]
      url = video.url || url
    }

    await downloadMedia(conn, m, url)
    await m.react("✅")
  } catch (e) {
    console.error(e)
    await m.reply("❌ تـعـذّر الـتـحـمـيـل حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل")
    await m.react("⚠️")
  }
}

const downloadMedia = async (conn, m, url) => {
  try {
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
      { quoted: m }
    )

  } catch (e) {
    console.error(e)
    await m.reply("❌ تـعـذّر الـتـحـمـيـل حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل")
    await m.react("💀")
  }
}

const cleanName = (name) =>
  String(name).replace(/[^\w\s._-]/gi, "").substring(0, 50)

const isYouTubeUrl = (url) => {
  return /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(url)
}

const extractVideoId = (url) => {
  const match =
    url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})(?:[?&/]|\b)/) ||
    url.match(/youtu\.be\/([0-9A-Za-z_-]{11})/)
  return match?.[1] || null
}

handler.command = ["صوت"]
handler.tags = ["descargas"]
handler.help = ['صوت']
handler.register = false

export default handler