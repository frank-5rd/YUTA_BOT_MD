import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

var handler = async (m, { conn, usedPrefix }) => {
  try {
    // استخدام الصورة من المسار المحلي
    const imgPath = './storage/logos/Menu2.jpg'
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
*. ⋅⊰ꕤ ┆* ⭔ قـــسم الجـــروبـات
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}جــروبـــي
*. ⋅⊰ꕤ ┆* ${usedPrefix}الــتــرحــيــب
*. ⋅⊰ꕤ ┆* ${usedPrefix}الــوداع
*. ⋅⊰ꕤ ┆* ${usedPrefix}مــنــشــن
*. ⋅⊰ꕤ ┆* ${usedPrefix}جـــروب
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــتـــح
*. ⋅⊰ꕤ ┆* ${usedPrefix}قـــفـــل
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــرقـــيـــة
*. ⋅⊰ꕤ ┆* ${usedPrefix}إعـــفـــاء
*. ⋅⊰ꕤ ┆* ${usedPrefix}حـــذف
*. ⋅⊰ꕤ ┆* ${usedPrefix}أيـــدي
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــيـــنـــك
*. ⋅⊰ꕤ ┆* ${usedPrefix}الـــأدمـــن
*. ⋅⊰ꕤ ┆* ${usedPrefix}قـــبـــول
*. ⋅⊰ꕤ ┆* ${usedPrefix}طـــرد
*. ⋅⊰ꕤ ┆* ${usedPrefix}مـــخـــفـــي
*. ⋅⊰ꕤ ┆* ${usedPrefix}دعـــوة
*. ⋅⊰ꕤ ┆* ${usedPrefix}كـــتـــم
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــك_الـــكـــتـــم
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

    // إرسال تفاعل 🔑 قبل إرسال الرسالة
    await conn.sendMessage(m.chat, { react: { text: '🔑', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['م2']
handler.tags = ['main']
handler.command = ['م2', 'menu2']

export default handler