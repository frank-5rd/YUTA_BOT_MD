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
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💰 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ قـــسم الاقـتـصـاد
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}مـــحـفـظه
*. ⋅⊰ꕤ ┆* ${usedPrefix}يـــومـــي
*. ⋅⊰ꕤ ┆* ${usedPrefix}اســـبـــوعـــي
*. ⋅⊰ꕤ ┆* ${usedPrefix}شـــهـــري
*. ⋅⊰ꕤ ┆* ${usedPrefix}يـــومـــي2
*. ⋅⊰ꕤ ┆* ${usedPrefix}اســـبـــوعـــي2
*. ⋅⊰ꕤ ┆* ${usedPrefix}شـــهـــري2
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــســـجـــيـــل
*. ⋅⊰ꕤ ┆* ${usedPrefix}الـــغـــاء_الـــتـــســـجـــيـــل
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــتـــح
*. ⋅⊰ꕤ ┆* ${usedPrefix}صـــنـــع
*. ⋅⊰ꕤ ┆* ${usedPrefix}كـــنـــز
*. ⋅⊰ꕤ ┆* ${usedPrefix}مـــنـــجـــم
*. ⋅⊰ꕤ ┆* ${usedPrefix}مـــواردي
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــفـــل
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

    // إرسال تفاعل 📦 قبل إرسال الرسالة
    await conn.sendMessage(m.chat, { react: { text: '💰', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['الاقتصاد']
handler.tags = ['main']
handler.command = ['م9', 'menu9']

export default handler