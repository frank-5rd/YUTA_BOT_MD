import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys'
import fs from 'fs'

let handler = async (m, { conn }) => {

    // ✅ تجهيز الميديا أولاً لضمان عدم ظهور الرسالة كـ "غير مدعومة"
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
    } catch (e) {
        console.error('خطأ في تحميل الصورة:', e)
        mediaHeader = { hasMediaAttachment: false }
    }

    let caption = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🛠️ :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ مـركـز الـدعـم والـتـواصـل
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 📢 الـقـنـاة الاســاسيه
*. ⋅⊰ꕤ ┆* 📡 الـقـنـاة الاحـتـيـاطـيـة
*. ⋅⊰ꕤ ┆* 💬 جـروب الـدعـم
*. ⋅⊰ꕤ ┆* 👤 الـمـطـور
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *دعـم الـبـوت* ⏤͟͞★꙲⃝͟`.trim()

    // ✅ مغلفة داخل viewOnceMessage لحل مشكلة عدم الدعم في التطبيقات الحديثة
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
                            text: '⏤͟͞★꙲⃝͟ اضغط للانتقال ⏤͟͞★꙲⃝͟'
                        },
                        nativeFlowMessage: {
                            buttons: [
                                {
                                    name: 'cta_url',
                                    buttonParamsJson: JSON.stringify({
                                        display_text: '📢 الـقـنـاة الاســاسيه',
                                        url: 'https://whatsapp.com/channel/0029Vb7O26W8V0tu5ErixM1d'
                                    })
                                },
                                {
                                    name: 'cta_url',
                                    buttonParamsJson: JSON.stringify({
                                        display_text: '📡 الـقـنـاة الاحـتـيـاطـيـة',
                                        url: 'https://whatsapp.com/channel/0029VbCBqaP0QeagbAyrVm0o'
                                    })
                                },
                                {
                                    name: 'cta_url',
                                    buttonParamsJson: JSON.stringify({
                                        display_text: '💬 جـروب الـدعـم',
                                        url: 'https://chat.whatsapp.com/CsOLBe7AnrF2GfEBkLYKGI'
                                    })
                                },
                                {
                                    name: 'cta_url',
                                    buttonParamsJson: JSON.stringify({
                                        display_text: '👤 الـمـطـور',
                                        url: 'https://wa.me/201021902759'
                                    })
                                }
                            ]
                        }
                    }
                }
            }
        },
        { userJid: conn.user.jid, quoted: m }
    )

    // ✅ إرسال الرسالة عبر relayMessage
    await conn.relayMessage(m.chat, msg.message, {
        messageId: msg.key.id
    })
    
    await m.react('🛠️')
}

handler.help = ['الدعم']
handler.tags = ['info']
handler.command = /^(الدعم|support|دعم)$/i
handler.register = true

export default handler
