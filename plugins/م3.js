import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

var handler = async (m, { conn, usedPrefix }) => {
  try {
    // استخدام الصورة من المسار المحلي
    const imgPath = './storage/logos/Menu3.jpg'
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
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ قـــسم الألعــاب
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}اكـــس
*. ⋅⊰ꕤ ┆* ${usedPrefix}ســـؤال
*. ⋅⊰ꕤ ┆* ${usedPrefix}لعـــبـــه
*. ⋅⊰ꕤ ┆* ${usedPrefix}ســـلـــوت
*. ⋅⊰ꕤ ┆* ${usedPrefix}حـــب
*. ⋅⊰ꕤ ┆* ${usedPrefix}شـــخـــصـــيـــه
*. ⋅⊰ꕤ ┆* ${usedPrefix}عـــلـــم
*. ⋅⊰ꕤ ┆* ${usedPrefix}عـــيـــن
*. ⋅⊰ꕤ ┆* ${usedPrefix}احـــزر
*. ⋅⊰ꕤ ┆* ${usedPrefix}كـــت
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــكـــك
*. ⋅⊰ꕤ ┆* ${usedPrefix}عـــاصـــمـــه
*. ⋅⊰ꕤ ┆* ${usedPrefix}ايـــمـــوجـــي
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــاريـــخ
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

    // إرسال تفاعل 🎮 قبل إرسال الرسالة
    await conn.sendMessage(m.chat, { react: { text: '🥂', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['الالعاب']
handler.tags = ['main']
handler.command = ['م3', 'menu3']

export default handler