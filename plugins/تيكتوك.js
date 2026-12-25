import { tiktokDownload, toBuffer, toAudioBuffer } from "../lib/shizuka-api.js"

import axios from 'axios'
import pkg from '@whiskeysockets/baileys'
const { proto, generateWAMessageFromContent, generateWAMessageContent } = pkg

const handler = async (m, { conn, text, args, usedPrefix, command }) => {
  try {
    if (!text) {
      return conn.reply(
        m.chat,
`━━━╄━✾ 「🥂」 ✾━╃━━━
┃ ⓘ طريقة الاستخدام ┃
> ${usedPrefix + command} <كلمة بحث | رابط>
━━━╄━✾ 「🥂」 ✾━╃━━━`,
        m
      )
    }

    await m.react('🕒')

    const isUrl = /tiktok\.com/i.test(text)

    // ======== رابط مباشر ========
    if (isUrl) {
      const t = await tiktokDownload(text)
      const data = { play: t.video, music: t.audio, title: t.title, author: { nickname: t.author } }
      if (!data.play) throw 'الفيديو غير متوفر'

      if (/^(ttaudio|tta|تيك-صوت)$/i.test(command)) {
        if (!data.music) throw 'الصوت غير متوفر'

        await conn.sendMessage(
          m.chat,
          {
            audio: await toAudioBuffer(data.music),
            mimetype: 'audio/mpeg',
            fileName: 'tiktok.mp3'
          },
          { quoted: m }
        )
        await m.react('✅')
        return
      }

      await conn.sendMessage(
        m.chat,
        {
          video: await toBuffer(data.play),
          caption:
`┏━━━━━━━━┓
┃ ⓘ تيك توك ┃
┗━━━━━━━━┛

> العنوان: ${data.title || 'بدون عنوان'}
> الناشر: ${data.author?.nickname || 'غير معروف'}`
        },
        { quoted: m }
      )

      await m.react('✅')
      return
    }

    // ======== بحث ========
    const res = await axios.post(
      'https://tikwm.com/api/feed/search',
      { keywords: text, count: 5, cursor: 0, HD: 1 },
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    )

    const videos = res.data?.data?.videos?.filter(v => v.play)
    if (!videos || videos.length === 0) {
      return conn.reply(m.chat, `❌ لا توجد نتائج لـ "${text}"`, m)
    }

    // ======== إنشاء الكروت مع زر ========
    const cards = (await Promise.all(
      videos.slice(0, 5).map(async v => {
        let videoMsg
        try { videoMsg = await generateVideo(conn, v.play) } catch (e) { console.error(e); return null }

        return {
          body: proto.Message.InteractiveMessage.Body.fromObject({
            text: v.title || 'بدون عنوان'
          }),
          footer: proto.Message.InteractiveMessage.Footer.fromObject({
            text: '🎵 تيك توك'
          }),
          header: proto.Message.InteractiveMessage.Header.fromObject({
            hasMediaAttachment: true,
            videoMessage: videoMsg
          }),
          nativeFlowMessage:
            proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
              buttons: [
                {
                  name: 'cta_url',
                  buttonParamsJson: JSON.stringify({
                    display_text: '🔗 فتح الفيديو',
                    url: v.play
                  })
                }
              ]
            })
        }
      })
    )).filter(Boolean)

    if (!cards.length) {
      return conn.reply(m.chat, `❌ تـعـذّر عـرض الـنـتـائـج حـالـيـاً، جـرّب مـرة أخـرى`, m)
    }

    // ======== إرسال الكاروسيل ========
    const msg = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage:
              proto.Message.InteractiveMessage.fromObject({
                body: {
                  text: `🎬 نتائج البحث عن:\n*${text}*`
                },
                footer: {
                  text: '🔎 بواسطة يـوتا بوت'
                },
                carouselMessage: { cards }
              })
          }
        }
      },
      { quoted: m }
    )

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

    await m.react('✅')

  } catch (e) {
    console.error(e)
    await m.react('❌')
    conn.reply(
      m.chat,
`┏━━━━━━┓
┃ ⓘ خطأ ┃
┗━━━━━━┛

> تعذّر التحميل حالياً، جرّب مرة أخرى بعد قليل`,
      m
    )
  }
}

// ====== توليد فيديو ======
async function generateVideo(conn, url) {
  const { videoMessage } = await generateWAMessageContent(
    { video: { url } },
    { upload: conn.waUploadToServer }
  )
  return videoMessage
}

handler.help = ['تيكتوك <بحث | رابط>', 'ttaudio <رابط>']
handler.tags = ['downloader']
handler.command = /^(تيكتوك|تيك|tt|تيك-صوت|tta)$/i
handler.group = true

export default handler