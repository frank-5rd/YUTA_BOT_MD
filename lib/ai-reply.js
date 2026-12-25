// أدوات ردود الذكاء الاصطناعي المشتركة (نفس الشكل المعتمد: نص + صندوق عنوان بصورة مصغرة).
import { raw } from './i18n.js'

const thumbs = new Map()
/** الصورة المصغرة تُجلب مرة واحدة وتُحفظ؛ فشل جلبها لا يمنع الرد */
export async function thumb(url) {
  if (thumbs.has(url)) return thumbs.get(url)
  try { const r = await fetch(url, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(r.status); const b = Buffer.from(await r.arrayBuffer()); thumbs.set(url, b); return b } catch { return undefined }
}
export async function sendAI(conn, m, text, { title, body, thumbUrl }) {
  const thumbnail = thumbUrl ? await thumb(thumbUrl) : undefined
  await conn.sendMessage(m.chat, { text: raw(String(text).trim()), contextInfo: { externalAdReply: { showAdAttribution: true, title, body, mediaType: 2, ...(thumbnail ? { thumbnail } : {}) } } }, { quoted: m })
}
