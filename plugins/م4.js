import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

var handler = async (m, { conn, usedPrefix }) => {
  try {
    // استخدام الصورة من المسار المحلي
    const imgPath = './storage/logos/Menu4.jpg'
    const imgBuf = fs.readFileSync(imgPath)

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
          contentText: `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🛠️ :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ قـــسم الأدوات
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}اكـــتـــشـــف
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــحـــســـيـــن
*. ⋅⊰ꕤ ┆* ${usedPrefix}ســـتيك
*. ⋅⊰ꕤ ┆* ${usedPrefix}حـــقوق
*. ⋅⊰ꕤ ┆* ${usedPrefix}رفـــع
*. ⋅⊰ꕤ ┆* ${usedPrefix}لرابـــط
*. ⋅⊰ꕤ ┆* ${usedPrefix}ســـكـــريـــن
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــفـــيـــديـــو
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــصـــوره
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــصـــوت
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــكـــرتـــون
*. ⋅⊰ꕤ ┆* ${usedPrefix}ارســـم
*. ⋅⊰ꕤ ┆* ${usedPrefix}اخـــتـــصـــر
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــرجـــم
*. ⋅⊰ꕤ ┆* ${usedPrefix}حـــلـــل
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`,
          
          buttons: [
            {
              buttonId: `${usedPrefix}تنصيب`,
              buttonText: { displayText: '🌪️ التنصيب' },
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

    // إرسال تفاعل 🛠️ قبل إرسال الرسالة
    await conn.sendMessage(m.chat, { react: { text: '🛠️', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['الادوات']
handler.tags = ['main']
handler.command = ['م4', 'menu4']

export default handler