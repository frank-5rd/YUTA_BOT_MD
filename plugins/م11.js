import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fetch from 'node-fetch'
import { Jimp, JimpMime } from 'jimp'
import fs from 'fs'

var handler = async (m, { conn, usedPrefix, command }) => {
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
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🛡️ :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ قــسم المــضادات
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل الترحيب
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الروابط
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الروابط2
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الوهمي
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_التخريب
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_السب
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الحالات
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل الترقية_التلقائية
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل محتوى_البالغين
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل الشات_بوت
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل كشف_التغييرات
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل وضع_المشرفين
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الملصقات
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل ملصق_تلقائي
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الحذف
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الاخفاء
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل التفاعل
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل الالعاب
*. ⋅⊰ꕤ ┆* ═══════════════
*. ⋅⊰ꕤ ┆* ⭔ قــسـم الـمـالـك
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل الاوامر_المقيدة
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل عام
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل خاص_فقط
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل جروبات_فقط
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل القراءة_التلقائية
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل وضع_التنصيب
*. ⋅⊰ꕤ ┆* ${usedPrefix}تفعيل مضاد_الخاص
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 💡 لـلـتـعـطـيـل اكـتـب ${usedPrefix}تعطيل بـدل تفعيل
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

    // إرسال تفاعل 🛡️ قبل إرسال الرسالة
    await conn.sendMessage(m.chat, { react: { text: '🛡️', key: m.key } })

    await conn.relayMessage(m.chat, msg.message, {
      messageId: msg.key.id
    })

  } catch (e) {
    console.error(e)
    conn.reply(m.chat, '❌ تـعـذّر عـرض الـقـائـمـة حـالـيـاً، جـرّب مـرة أخـرى', m)
  }
}

handler.help = ['المضادات']
handler.tags = ['main']
handler.command = ['م11', 'menu11']

export default handler