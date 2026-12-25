// حوّل أي ملف (صورة/فيديو/صوت/مستند/ملصق) إلى رابط مباشر: رُدّ عليه بالأمر .لرابط
import { uploadFile } from '../lib/uploader.js'

const MAX = 100 * 1024 * 1024
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`)

let handler = async (m, { conn, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m
  const msg = q.msg || q
  const mime = msg.mimetype || q.mimetype || ''
  if (!mime || typeof q.download !== 'function') return m.reply(`〘 ❗ 〙 رُدّ على صورة أو فيديو أو ملف بالأمر:\n${usedPrefix}${command}`)
  await m.reply('〘 ⏳ 〙 جارٍ تحويل الملف إلى رابط...')
  const buffer = await q.download()
  if (!buffer?.length) return m.reply('〘 ❗ 〙 تعذر تحميل الملف من واتساب، أعد إرساله وحاول مرة أخرى')
  if (buffer.length > MAX) return m.reply('〘 ❗ 〙 الملف أكبر من 100MB')
  const r = await uploadFile(buffer, msg.fileName || q.fileName)          // فشل كل المواقع يصعد للمعالج المركزي
  await m.reply(`〘 ✅ 〙 *تم تحويل الملف إلى رابط*\n\n🔗 ${r.url}\n📦 الحجم: ${size(buffer.length)}\n🌐 الاستضافة: ${r.host}`)
}
handler.help = ['لرابط']
handler.tags = ['tools']
handler.command = /^(لرابط|tourl)$/i
export default handler
