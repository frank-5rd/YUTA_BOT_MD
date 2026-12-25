import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

var handler = async (m, { conn, usedPrefix }) => {
  try {
    // استخدام الصورة من المسار المحلي
    const imgPath = './storage/logos/Menu1.jpg'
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
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 📥 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : *. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*
*. ⋅⊰ꕤ ┆* ⭔ قـــسم التـحـمـيـل
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}انـــســـتـــا
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــيـــس
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــيـــك
*. ⋅⊰ꕤ ┆* ${usedPrefix}تــيك-صــوت
*. ⋅⊰ꕤ ┆* ${usedPrefix}اغـــنـــيـــه
*. ⋅⊰ꕤ ┆* ${usedPrefix}يـــوت_فـــيـــد
*. ⋅⊰ꕤ ┆* ${usedPrefix}يـــوت_صـــوت
*. ⋅⊰ꕤ ┆* ${usedPrefix}شـــغـــل
*. ⋅⊰ꕤ ┆* ${usedPrefix}ســـبـــوتـــيـــفـــاي
*. ⋅⊰ꕤ ┆* ${usedPrefix}مـــيـــديـــافـــايـــر
*. ⋅⊰ꕤ ┆* ${usedPrefix}خـــلـــفـــيـــات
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

    // إرسال تفاعل 📥 قبل إرسال الرسالة
    await conn.sendMessage(m.chat, { react: { text: '📥', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['التحميل']
handler.tags = ['main']
handler.command = ['م5', 'menu5']

export default handler