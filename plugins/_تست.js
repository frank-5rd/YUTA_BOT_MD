import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'

var handler = async (m, { conn, usedPrefix }) => {
  try {
    const imgUrl = 'https://files.catbox.moe/2qqtut.jpg'

    const res = await fetch(imgUrl)
    const imgBuf = Buffer.from(await res.arrayBuffer())

    const image = await Jimp.read(imgBuf)

    image.resize({
      w: 300,
      h: 300
    })

    const resized = await image.getBuffer(JimpMime.jpeg)

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        buttonsMessage: {
          contentText: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃',
          
          buttons: [
            {
              buttonId: `${usedPrefix}اوامر`,
              buttonText: { displayText: '🌪️ الأوامر' },
              type: 1
            },
            {
              buttonId: `${usedPrefix}بينج`,
              buttonText: { displayText: '🏓 البينج' },
              type: 1
            }
          ],
          headerType: 6,
          locationMessage: {
            degreesLatitude: 0,
            degreesLongitude: 0,
            name: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓',
            address: '꒰ঌ مــن صــنع ريــاض 🥂 ໒꒱',
            jpegThumbnail: resized
          }
        }
      },
      {
        userJid: conn.user.jid,
        quoted: m
      }
    )

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['تست']
handler.tags = ['main']
handler.command = ['تست', 'test']

export default handler