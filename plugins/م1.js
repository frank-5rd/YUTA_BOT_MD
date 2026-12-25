import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

var handler = async (m, { conn, usedPrefix }) => {
  try {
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
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 👑 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ قـــسم الــمــطــور
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}بـــان
*. ⋅⊰ꕤ ┆* ${usedPrefix}بـــانـــفـــك
*. ⋅⊰ꕤ ┆* ${usedPrefix}بـــانـــشـــات
*. ⋅⊰ꕤ ┆* ${usedPrefix}بـــانـــشـــات_فـــك
*. ⋅⊰ꕤ ┆* ${usedPrefix}حـــطـــهـــا_بـــروفـــايـــل
*. ⋅⊰ꕤ ┆* ${usedPrefix}ضـــيـــف_الـــمـــاس
*. ⋅⊰ꕤ ┆* ${usedPrefix}ضـــيـــف_اكـــســـبـــي
*. ⋅⊰ꕤ ┆* ${usedPrefix}اعـــادة
*. ⋅⊰ꕤ ┆* ${usedPrefix}اخـــرج
*. ⋅⊰ꕤ ┆* ${usedPrefix}ادخـــل
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــهـــكـــيـــر
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــنـــظـــيـــف
*. ⋅⊰ꕤ ┆* ${usedPrefix}الـــامـــردا
*. ⋅⊰ꕤ ┆* ${usedPrefix}الـــبـــلـــوكـــات
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــك_الـــبـــلـــوك
*. ⋅⊰ꕤ ┆* ${usedPrefix}بـــلـــوك
*. ⋅⊰ꕤ ┆* ${usedPrefix}بـــريـــم
*. ⋅⊰ꕤ ┆* ${usedPrefix}حـــذف_بـــريـــم
*. ⋅⊰ꕤ ┆* ${usedPrefix}الـــمـــمـــيـــزيـــن
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــســـريـــع
*. ⋅⊰ꕤ ┆* ${usedPrefix}نـــشـــر
*. ⋅⊰ꕤ ┆* ${usedPrefix}هـــاك
*. ⋅⊰ꕤ ┆* ${usedPrefix}فـــحـــص
*. ⋅⊰ꕤ ┆* ${usedPrefix}جـــيـــتـــهـــاب
*. ⋅⊰ꕤ ┆* ${usedPrefix}تـــحـــضـــيـــر_الـــتـــرجـــمـــة
*. ⋅⊰ꕤ ┆* ${usedPrefix}اســبـانـيـه
*. ⋅⊰ꕤ ┆* ${usedPrefix}الـــعـــربـــيـــه
*. ⋅⊰ꕤ ┆* ${usedPrefix}لـــغـــه_تـــلـــقـــائـــيـــه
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

    await conn.sendMessage(m.chat, { react: { text: '👑', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['المطور']
handler.tags = ['main']
handler.command = ['م1', 'menu1']

export default handler