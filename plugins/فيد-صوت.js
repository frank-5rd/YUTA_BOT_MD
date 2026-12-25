import { ytDownload, toBuffer, toAudioBuffer } from "../lib/shizuka-api.js"
import yts from "yt-search"
import fetch from "node-fetch"
import fs from 'fs'

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(`مـثـال:\n${usedPrefix}${command} محمد منير`)

  try {
    await m.react("🕘")

    let url = text.trim()
    let title = "فيديو"
    let thumb = ""

    // بحث إذا مش رابط
    if (!url.startsWith("https://")) {
      const res = await yts(text)
      if (!res?.videos?.length) return m.reply("❌ لا تـوجـد نـتـائـج")
      url = res.videos[0].url
      title = res.videos[0].title
      thumb = res.videos[0].thumbnail
    }

    const type = command === "يوت_صوت" ? "mp3" : "mp4"
    const cleanTitle = cleanName(title) + (type === "mp3" ? ".mp3" : ".mp4")

    // رسالة انتظار
    let sent = await conn.sendMessage(m.chat, {
      text: `${type === "mp3" ? "🎵" : "📹"} *جـارٍ الـتـحـمـيـل*\n\n📹 *العنوان:* ${title}\n⏳ يـرجـى الانـتـظـار...`
    }, { quoted: m })

    // جلب الرابط من API
    const d = await ytDownload(url, type === "mp3" ? "audio" : "video")
    const downloadUrl = d.url
    const fileTitle0 = d.title
    if (!downloadUrl) throw new Error("لم يصل رابط تحميل")

    const fileTitle = fileTitle0 || title

    // إرسال الملف
    if (type === "mp3") {
      await conn.sendMessage(m.chat, {
        audio: await toAudioBuffer(downloadUrl),
        mimetype: "audio/mpeg",
        fileName: cleanTitle
      }, { quoted: m })
    } else {
      await conn.sendMessage(m.chat, {
        video: await toBuffer(downloadUrl),
        mimetype: "video/mp4",
        fileName: cleanTitle
      }, { quoted: m })
    }

    // تعديل رسالة الانتظار
    await conn.sendMessage(m.chat, {
      text: `✅ *تـم الـتـحـمـيـل*\n\n📹 *العنوان:* ${fileTitle}`,
      edit: sent.key
    })

    await m.react("✅")

  } catch (error) {
    console.error(error)
    await m.reply(`❌ *تـعـذّر الـتـحـمـيـل حـالـيـاً*\n\nجـرّب مـرة أخـرى بـعـد قـلـيـل أو بـرابـط آخـر`)
    await m.react("❌")
  }
}

const cleanName = (name) => String(name || 'file').replace(/[^\w\s\-_.]/gi, "").substring(0, 50) || 'file'

handler.command = ["يوت_صوت", "يوت_فيديو", "يوت_فيد", "فيديو"]
handler.tags = ["descargas"]
handler.register = true

export default handler