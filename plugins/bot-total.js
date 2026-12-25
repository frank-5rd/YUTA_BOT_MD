import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import fs from 'fs'

let handler = async (m, { conn }) => {

    // ✅ جلب البيانات من قاعدة البيانات
    let users = global.db?.data?.users || {}
    let allJids = Object.keys(users)

    // تفكيك وتصنيف المستخدمين (مسجلين وغير مسجلين)
    let registeredJids = allJids.filter(jid => users[jid]?.registered === true)
    let unregisteredJids = allJids.filter(jid => !users[jid]?.registered)

    // ترتيب المسجلين (الأحدث تسجيلاً أولاً)
    let sortedRegistered = registeredJids.sort((a, b) => (users[b].registeredTime || 0) - (users[a].registeredTime || 0))

    // جلب آخر 5 مسجلين وآخر 5 مستخدمين عاديين
    let lastRegistered = sortedRegistered.slice(0, 5)
    let lastUnregistered = unregisteredJids.slice(-5)

    // تنسيق قوائم القراءة
    let registeredText = lastRegistered.map((jid, i) => {
        let name = users[jid]?.name || conn.getName(jid) || 'مستخدم'
        return `*. ⋅⊰ꕤ ┆* ${i + 1}. ${name} (@${jid.split('@')[0]})`
    }).join('\n') || '*. ⋅⊰ꕤ ┆* لا يوجد مسجلون حالياً.'

    let unregisteredText = lastUnregistered.map((jid, i) => {
        let name = conn.getName(jid) || 'مستخدم'
        return `*. ⋅⊰ꕤ ┆* ${i + 1}. ${name} (@${jid.split('@')[0]})`
    }).join('\n') || '*. ⋅⊰ꕤ ┆* لا يوجد مستخدمين غير مسجلين.'

    // ✅ رفع الصورة لسيرفرات واتساب لتجنب خطأ "غير مدعومة"
    let mediaHeader = {}
    try {
        const imageBuffer = fs.readFileSync('./storage/logos/Menu2.jpg')
        const media = await prepareWAMessageMedia(
            { image: imageBuffer },
            { upload: conn.waUploadToServer }
        )
        mediaHeader = {
            hasMediaAttachment: true,
            imageMessage: media.imageMessage
        }
    } catch {
        mediaHeader = { hasMediaAttachment: false }
    }

    let caption = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 📋 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ إحـصـائـيـات الـمـسـتـخـدمـيـن
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 👥 الـمـسـجـلـيـن: ${registeredJids.length}
*. ⋅⊰ꕤ ┆* 👤 غـيـر الـمـسـجـلـيـن: ${unregisteredJids.length}
*. ⋅⊰ꕤ ┆* 📊 الإجـمـالـي: ${allJids.length}
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ⏳ آخـر 5 مـسـجـلـيـن:
${registeredText}
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 💬 آخـر 5 مـسـتـخـدمـيـن عـاديـيـن:
${unregisteredText}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *إحـصـائـيـات الـبـوت* ⏤͟͞★꙲⃝͟`.trim()

    // ✅ الهيكل المحدث والمغلف بـ viewOnceMessage
    const msg = generateWAMessageFromContent(
        m.chat,
        {
            viewOnceMessage: {
                message: {
                    interactiveMessage: {
                        header: mediaHeader,
                        body: {
                            text: caption
                        },
                        footer: {
                            text: '⏤͟͞★꙲⃝͟ إحصائيات المستخدمين ⏤͟͞★꙲⃝͟'
                        },
                        nativeFlowMessage: {
                            buttons: []
                        }
                    }
                }
            }
        },
        { userJid: conn.user.jid, quoted: m }
    )

    // ✅ إرسال الرسالة
    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
    await m.react('📋')
}

handler.help = ['المسجلين']
handler.tags = ['info']
handler.command = /^(المسجلين|مسجلين|registered|users|المستخدمين)$/i
handler.register = true

export default handler
