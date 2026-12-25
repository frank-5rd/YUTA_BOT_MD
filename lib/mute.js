// منطق مشترك لأمري الكتم وفك الكتم: التحقق من الصلاحيات والهدف والحمايات، وبطاقة الرد.
import { thumb } from './ai-reply.js'

export async function prepareMute(message, conn, { isAdmin, askText, thumbUrl }) {
  if (!message.isGroup) return null
  if (!isAdmin) throw '⭐ *فقط المسؤولين يمكنهم تنفيذ هذا الأمر*'
  const targetJid = message.mentionedJid[0] ? message.mentionedJid[0] : message.quoted ? message.quoted.sender : null
  if (!targetJid) { await conn.reply(message.chat, askText, message); return null }
  if (targetJid === conn.user.jid) throw '❌️ *لا يمكنك تنفيذ الأمر على البوت*'                       // حماية البوت
  if (global.owner.map((v) => v[0] + '@s.whatsapp.net').includes(targetJid)) throw '👑 *لا يمكن تنفيذ الأمر على مطور البوت*'   // حماية المطورين
  const groupMetadata = await conn.groupMetadata(message.chat)
  const groupOwner = groupMetadata.owner || message.chat.split('-')[0] + '@s.whatsapp.net'
  if (targetJid === groupOwner) throw '❌️ *لا يمكنك تنفيذ الأمر على صاحب المجموعة*'                  // حماية صاحب القروب
  global.db.data.users[targetJid] ||= { muto: false }
  const jpegThumbnail = await thumb(thumbUrl)                                                     // فشل جلب الصورة لا يُفشل الأمر
  const card = {
    key: { participants: '0@s.whatsapp.net', fromMe: false, id: 'Halo' },
    message: { locationMessage: { name: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃', ...(jpegThumbnail ? { jpegThumbnail } : {}),
      vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;DIABLO BOT;;;\nFN:DIABLO BOT\nORG:DIABLO\nTITLE:\nitem1.TEL;waid=19709001746:+1 (970) 900-1746\nitem1.X-ABLabel:Developer\nEND:VCARD` } },
    participant: '0@s.whatsapp.net',
  }
  return { targetJid, userData: global.db.data.users[targetJid], card }
}
