import { ytDownload, toBuffer, toAudioBuffer } from "../lib/shizuka-api.js"
import yts from "yt-search"
import fetch from "node-fetch"
import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (command === "mp3" || command === "mp4") {
    if (!text) return m.reply(`🎶 *يـجـب إدخـال رابـط الـفـيـديـو*`)
    
    await m.react("🕘")
    let url = text.trim()
    let title = "فيديو"
    let thumb = ""

    if (!url.startsWith("https://")) {
      const res = await yts(text)
      if (!res?.videos?.length) return m.reply("❌ لا تـوجـد نـتـائـج")
      url = res.videos[0].url
      title = res.videos[0].title
      thumb = res.videos[0].thumbnail
    }

    await downloadMedia(conn, m, url, title, thumb, command === "mp3" ? "mp3" : "mp4")
    return
  }

  if (!text) return m.reply(`🎶 *يـجـب إدخـال اسـم أو رابـط الـفـيـديـو*\n\nمـثـال: ${usedPrefix}شغل محمد منير`)

  try {
    await m.react("🕘")
    let url = text.trim()
    let title = "فيديو"
    let thumb = ""
    let duration = "غير معروفة"
    let channel = "غير معروفة"
    let views = "غير معروفة"
    let uploadDate = "غير معروفة"

    if (!url.startsWith("https://")) {
      const res = await yts(text)
      if (!res?.videos?.length) return m.reply("❌ لا تـوجـد نـتـائـج")
      url = res.videos[0].url
      title = res.videos[0].title
      thumb = res.videos[0].thumbnail
      duration = res.videos[0].timestamp || "غير معروفة"
      channel = res.videos[0].author?.name || "غير معروفة"
      views = res.videos[0].views?.toLocaleString() || "غير معروفة"
      uploadDate = res.videos[0].ago || "غير معروفة"
    }

    // ✅ معالجة الصورة بـ Jimp مثل الكود الشغال
    let thumbBuffer
    try {
      const thumbRes = await fetch(thumb)
      const rawBuf = Buffer.from(await thumbRes.arrayBuffer())

      const image = await Jimp.read(rawBuf)
      image.resize({ w: 300, h: 300 })
      thumbBuffer = await image.getBuffer(JimpMime.jpeg)
    } catch {
      const defaultImg = './storage/logos/Menu1.jpg'
      const imgBuf = fs.readFileSync(defaultImg)
      const image = await Jimp.read(imgBuf)
      image.resize({ w: 300, h: 300 })
      thumbBuffer = await image.getBuffer(JimpMime.jpeg)
    }

    const caption = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🎵 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ مـعـلـومـات الـفـيـديـو
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 🎬 الـعـنـوان: ${title}
*. ⋅⊰ꕤ ┆* ⏱ الـمـدة: ${duration}
*. ⋅⊰ꕤ ┆* 📺 الـقـنـاة: ${channel}
*. ⋅⊰ꕤ ┆* 👁 الـمـشـاهـدات: ${views}
*. ⋅⊰ꕤ ┆* 📅 تـاريـخ الـرفـع: ${uploadDate}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        buttonsMessage: {
          contentText: caption,
          buttons: [
            {
              buttonId: `${usedPrefix}mp3 ${url}`,
              buttonText: { displayText: '🎵صـــوت' },
              type: 1
            },
            {
              buttonId: `${usedPrefix}mp4 ${url}`,
              buttonText: { displayText: '📹فيــديو' },
              type: 1
            }
          ],
          headerType: 6,
          locationMessage: {
            degreesLatitude: 0,
            degreesLongitude: 0,
            name: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓',
            address: '꒰ঌ مــن صــنع ريــاض 🥂 ໒꒱',
            jpegThumbnail: thumbBuffer   // ✅ الصورة المعالجة
          }
        }
      },
      {
        userJid: conn.user.jid,
        quoted: m
      }
    )

    await conn.sendMessage(m.chat, { react: { text: '🎵', key: m.key } })
    try {
      await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
    } catch (e) {
      console.error(e)
      await conn.sendMessage(m.chat, { text: caption + `\n\n🎵 ${usedPrefix}mp3 ${url}\n📹 ${usedPrefix}mp4 ${url}` }, { quoted: m })
    }

  } catch (error) {
    console.error(error)
    await m.reply(`❌ *تـعـذّر الـتـحـمـيـل حـالـيـاً*\n\nجـرّب مـرة أخـرى بـعـد قـلـيـل أو بـرابـط آخـر`)
    await m.react("⚠️")
  }
}

const downloadMedia = async (conn, m, url, title, thumbnail, type) => {
  try {
    const cleanTitle = cleanName(title) + (type === "mp3" ? ".mp3" : ".mp4")
    const msg = `🎵 *جـارٍ الـتـحـمـيـل*\n\n📹 *العنوان:* ${title}\n⏳ جـارٍ تـحـضـيـر ${type === "mp3" ? "الصوت..." : "الفيديو..."}`
    
    let sent = await conn.sendMessage(m.chat, { text: msg }, { quoted: m })

    const d = await ytDownload(url, type === "mp3" ? "audio" : "video")
    const downloadUrl = d.url
    const fileTitle0 = d.title
    if (!downloadUrl) throw new Error("لم يصل رابط تحميل")

    const fileTitle = fileTitle0 || title

    // ✅ إرسال بدون contextInfo لتجنب الإرسال المزدوج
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

handler.command = ["شغل", "mp3", "mp4"]
handler.tags = ["descargas"]
handler.register = true

export default handler