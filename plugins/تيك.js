import { tiktokDownload, toBuffer } from "../lib/shizuka-api.js"
import fs from 'fs'
import fetch from 'node-fetch'
import baileys from '@whiskeysockets/baileys'
const { generateWAMessageFromContent, generateWAMessageContent, proto } = baileys

var handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!args[0]) {
    return m.reply(
      `[ 🕸️ ] لـقـد نـسـيـت الـرابـط...\n[ 🧠 ] مـثـال: ${usedPrefix + command} https://vm.tiktok.com/ZMkcmTCa6/`
    )
  }

  if (!args[0].match(/(https?:\/\/)?(www\.)?(vm\.|vt\.)?tiktok\.com\//)) {
    return m.reply(
      `[ ⚠️ ] هـذا الـرابـط لـيـس مـن تـيـك تـوك.`
    )
  }

  try {
    await conn.reply(
      m.chat,
      '[ ⏳ ] جـاري تـحـضـيـر الـمـلـف...',
      m
    )

    const tiktokData = await tiktokdl(args[0])

    if (!tiktokData || !tiktokData.data) {
      return m.reply(
        '[ 🕳️ ] لـم يـتـم الـعـثـور عـلـى الـمـحـتـوى.'
      )
    }

    const videoURL = tiktokData.data.play
    const shadowInfo = `📜 مـقـطـع تـيـك تـوك:\n> ${tiktokData.data.title || 'بـدون عـنـوان'}`

    // هيدر واتساب بيزنيس
    const businessHeader = {
      key: { participants: '0@s.whatsapp.net', fromMe: false, id: 'ShadowHeader' },
      message: {
        locationMessage: {
          name: 'تـيـك تـوك 🥂',
          jpegThumbnail: await headerThumb(),
          vcard:
            'BEGIN:VCARD\n' +
            'VERSION:3.0\n' +
            'N:;𝐅𝐑𝐀𝐍𝐊;;;\n' +
            'FN:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃\n' +
            'ORG:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃\n' +
            'TITLE:\n' +
            'item1.TEL;waid=201021902759:+20 1021902759\n' +
            'item1.X-ABLabel:الـمـطـور\n' +
            'X-WA-BIZ-DESCRIPTION:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃\n' +
            'X-WA-BIZ-NAME:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃\n' +
            'END:VCARD'
        }
      },
      participant: '0@s.whatsapp.net'
    }

    const media = await generateWAMessageContent({
      video: await toBuffer(videoURL),
      caption: '✅ تـم الـتـحـمـيـل - تـيـك تـوك\n\n' + shadowInfo
    }, { upload: conn.waUploadToServer })

    const msg = generateWAMessageFromContent(m.chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: proto.Message.InteractiveMessage.fromObject({
            body: { text: '✅ تـم الـتـحـمـيـل - تـيـك تـوك\n\n' + shadowInfo },
            footer: { text: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃' },
            header: {
              hasMediaAttachment: true,
              videoMessage: media.videoMessage
            },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'cta_url',
                  buttonParamsJson: JSON.stringify({
                    display_text: '🔗 فـتـح تـيـك تـوك',
                    url: args[0],
                    merchant_url: args[0]
                  })
                }
              ]
            },
            contextInfo: {
              mentionedJid: [m.sender],
              isForwarded: false
            }
          })
        }
      }
    }, { quoted: businessHeader })

    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch (error1) {
    console.error(error1)
    conn.reply(
      m.chat,
      `[ ❌ ] تـعـذّر تـحـمـيـل الـمـقـطـع حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل`,
      m
    )
  }
}

async function headerThumb() {
  try {
    const r = await fetch('https://files.catbox.moe/dsgmid.jpg')
    const b = Buffer.from(await r.arrayBuffer())
    if (b.length > 500) return b
  } catch {}
  return fs.readFileSync('./storage/logos/Menu1.jpg')
}

handler.help = ['تيك']
handler.tags = ['تحميل']
handler.command = ['تيك', 'تيكو', 'tt', 'tiktok']

export default handler

async function tiktokdl(url) {
  const d = await tiktokDownload(url)
  return { data: { play: d.video, music: d.audio, title: d.title } }
}
