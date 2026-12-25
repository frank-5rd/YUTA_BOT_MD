import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import fs from 'fs'
import { Jimp, JimpMime } from 'jimp'

var handler = async (m, { conn, usedPrefix: _p }) => {
  try {
    // تفاعل تلقائي بـ 🌪️
    await conn.sendMessage(m.chat, { react: { text: '🌪️', key: m.key } })

    // 1. بيانات المستخدم والتاريخ
    const user = global.db.data.users[m.sender] || {}
    const level = user.level || 0
    const role = user.role || 'مـبـتـدئ 🐣'
    
    const d = new Date(new Date() + 3600000)
    const date = d.toLocaleDateString(m.lang === 'es' ? 'es' : 'ar', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })

    const totalUsers = Object.keys(global.db.data.users || {}).length
    const registeredUsers = Object.values(global.db.data.users || {}).filter(u => u.registered === true).length

    // 2. تجهيز الصورة المصغرة (من التخزين المحلي + تخزين مؤقت بالذاكرة لتسريع الأمر)
    let resized = global._menuThumbCache
    if (!resized) {
      const imgBuf = fs.readFileSync('./storage/logos/Menu4.jpg')
      const image = await Jimp.read(imgBuf)
      image.resize({ w: 300, h: 300 })
      resized = await image.getBuffer(JimpMime.jpeg)
      global._menuThumbCache = resized
    }

    // 3. الواجهة المزخرفة الممددة (تم إزالة المتغيرات غير المعرفة)
    const textCaption = `
╭・・・・☆・・・・・・☆ ・・・・
┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .
┆ ⋮ ⋅.⊹ *𐒄Ꮛ𐒐Ꮼ́ Ꮯ𐒀𐒄ᎵႱᏋᎿ𐒀* ⋅.⊹
┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ ℹ :･ﾟ✧:･ﾟ✧･ﾟ✧*
*. ⋅⊰ꕤ ┆* 🥷🏻 *الــمــســتــخــدم* : ${await conn.getName(m.sender) || m.sender.split("@")[0]}
*. ⋅⊰ꕤ ┆* 📈 *الــمــســتــوى* : \`${level}\`
*. ⋅⊰ꕤ ┆* 🏅 *الــرُتــبــة* : \`${role}\`
*. ⋅⊰ꕤ ┆* 📅 *الــتــاريــخ* : \`${date}\`
*. ⋅⊰ꕤ ┆* 🥂 *الــمــســجــلــون* : \`${registeredUsers}/${totalUsers}\`
${global.siteLink ? `*. ⋅⊰ꕤ ┆* 🌐 *الــمــوقــع* : \`${global.siteLink}\`\n` : ''}*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
`.trim()

    // 4. إنشاء الرسالة بزرين عرض مع فصل قسم المطور
    const msg = generateWAMessageFromContent(
      m.chat,
      {
        buttonsMessage: {
          contentText: textCaption,
          footerText: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃',
          buttons: [
            // الزر الأول: الأقسام (مع فصل قسم المطور في الأعلى)
            {
              buttonId: 'menu_sections',
              buttonText: { displayText: '📂 الأقـسـام الـرئـيـسـيـة' },
              type: 1,
              nativeFlowInfo: {
                name: 'single_select',
                paramsJson: JSON.stringify({
                  title: 'اخـتـر الـقـسـم',
                  sections: [
                    // قسم المطور منفصل في الأعلى
                    {
                      title: '👑 قـسـم الـمـطـور',
                      rows: [
                        { title: '👑 قـسـم الـمـطـور', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م1` }
                      ]
                    },
                    // باقي الأقسام
                    {
                      title: '📋 بــاقــي الأقــســام',
                      rows: [
                        { title: '👥 قـسـم الـجـروبـات', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م2` },
                        { title: '🎮 قـسـم الـألـعـاب', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م3` },
                        { title: '🛠️ قـسـم الـأدوات', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م4` },
                        { title: '📥 قـسـم الـتـحـمـيـل', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م5` },
                        { title: '🔎 قـسـم البــحث', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م6` },
                        { title: '🤖 قـسـم الـــAi', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م7` },
                        { title: '🖼️ قـسـم الـصـور', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م8` },
                        { title: '💰 قـسـم الاقـتـصاد', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م9` },
                        { title: '🎵 قـسـم الـصـوت', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م10` },
                        { title: '🛡️ قـسـم الـمـضـادات', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م11` },
                        { title: 'ℹ️ قـسـم الـمـعـلـومـات', description: '࿔₊˚ 𝒀𝒖𝒕𝒂 𝑩𝒐𝒕 ⋆˚🥷🏻', id: `${_p}م12` }
                      ]
                    }
                  ]
                })
              }
            },
            // الزر الثاني: الإعدادات والسيرفر
            {
              buttonId: 'menu_info',
              buttonText: { displayText: '⚙️ الـخـدمـات والـسـيـرفـر' },
              type: 1,
              nativeFlowInfo: {
                name: 'single_select',
                paramsJson: JSON.stringify({
                  title: 'اخـتـر الـخـدمـة',
                  sections: [
                    {
                      title: '⚡ الـخـدمـات',
                      rows: [
                        { title: '🏓 الــبــيــنــج', description: 'فـحـص سـرعـة اسـتـجـابـة الـبـوت', id: `${_p}بينج` },
                        { title: '👨‍💻 الــمــطــور', description: 'مـعـلـومـات الـتـواصـل مـع الـمـالـك', id: `${_p}المطور` },
                        { title: '🚀 الــتــنــصــيــب', description: 'طـريـقـة تـنـصـيـب بـوت خـاص بـك', id: `${_p}تنصيب` }
                      ]
                    }
                  ]
                })
              }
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
      { userJid: conn.user.jid, quoted: m }
    )

    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })

  } catch (e) {
    console.error(e)
    console.error(e); conn.reply(m.chat, '❌ تـعـذّر تـنـفـيـذ الأمـر حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل', m)
  }
}

handler.help = ['اوامر']
handler.tags = ['main']
handler.command = ['الاوامر', 'help', 'اوامر', 'menu', 'قائمه']

export default handler