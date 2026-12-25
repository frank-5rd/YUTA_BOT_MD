import PhoneNumber from 'awesome-phonenumber'
import { getGroupMeta, findParticipant } from '../lib/groupcache.js'
import { lidToPn, learnLid } from '../lib/simple.js'

const isPn = (j) => typeof j === 'string' && j.endsWith('@s.whatsapp.net')
const isLid = (j) => typeof j === 'string' && j.endsWith('@lid')

/**
 * يجلب رقم الهاتف الحقيقي حتى لو كان المستخدم يظهر بهوية LID (اسم مستخدم واتساب الجديد).
 * الترتيب: المحفوظ -> مفتاح الرسالة -> مخزن واتساب (lidMapping.getPNForLID) -> بيانات المجموعة
 */
async function resolvePN(conn, m, who) {
  if (!who) return null
  const dec = (j) => (conn.decodeJid ? conn.decodeJid(j) : j)
  who = dec(who)
  if (isPn(who)) return who
  if (!isLid(who)) return null

  // 1) تطابق محفوظ مسبقاً
  let pn = lidToPn(who)
  if (isPn(pn)) return pn

  // 2) من مفتاح الرسالة نفسها (participantAlt / remoteJidAlt)
  const k = m.key || {}
  const alt = (who === dec(k.participant || '') && k.participantAlt) || (who === dec(k.remoteJid || '') && k.remoteJidAlt)
  if (isPn(alt)) { pn = dec(alt); learnLid(who, pn); return pn }

  // 3) مخزن واتساب الرسمي (Baileys v7)
  try {
    const r = await conn.signalRepository?.lidMapping?.getPNForLID?.(who)
    if (r) { pn = dec(r); if (isPn(pn)) { learnLid(who, pn); return pn } }
  } catch {}

  // 4) بيانات المجموعة (حقل phoneNumber للمشارك) — أولاً من الكاش ثم تحديث إجباري
  if (m.isGroup) {
    for (const force of [false, true]) {
      try {
        const md = await getGroupMeta(conn, m.chat, force)
        const p = findParticipant(conn, md?.participants, [who])
        for (const v of [p?.phoneNumber, p?.jid, p?.id]) {
          if (isPn(v)) { pn = dec(v); learnLid(who, pn); return pn }
        }
      } catch {}
    }
  }
  return null
}

function fmtPhone(digits) {
  try {
    const x = PhoneNumber('+' + digits)
    const r = typeof x.getNumber === 'function' ? x.getNumber('international') : x.number?.international
    return r || '+' + digits
  } catch { return '+' + digits }
}

var handler = async (m, { conn }) => {
  let who = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted ? m.quoted.sender : m.fromMe ? conn.user.jid : m.sender
  let pn = await resolvePN(conn, m, who)
  let digits = pn ? pn.split('@')[0].split(':')[0] : null

  let pp = await conn.profilePictureUrl(who, 'image').catch(async () => pn ? await conn.profilePictureUrl(pn, 'image').catch(() => null) : null) || './storage/logos/Menu4.jpg'
  global.db.data.users[m.sender] = global.db.data.users[m.sender] || {}
  let u = global.db.data.users[who] || (pn && global.db.data.users[pn]) || global.db.data.users[m.sender] || {}
  let { premium, diamond, registered, age } = u

  let name = (who === m.sender && m.pushName) || (await conn.getName(who)) || (digits || 'مجهول')
  let fkon = { key: { fromMe: false, participant: `${(digits || m.sender.split('@')[0])}@s.whatsapp.net`, ...(m.chat ? { remoteJid: '16504228206@s.whatsapp.net' } : {}) }, message: { contactMessage: { displayName: `${name}`, vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;a,;;;\nFN:${name}\nitem1.TEL;waid=${digits || m.sender.split('@')[0]}:${digits || m.sender.split('@')[0]}\nitem1.X-ABLabel:Ponsel\nEND:VCARD` } } }

  let str = `الـمـلـف الـشـخـصـي 🔰
💌 • *الاسـم:* ${name}
📧 • *الإشـاره:* @${who.split('@')[0].split(':')[0]}
📞 • *الـرقـم:* ${digits ? fmtPhone(digits) : 'غـيـر مـتـاح ⚠️ (الحساب يخفي رقمه)'}
🔗 • *الـرابـط:* ${digits ? 'https://wa.me/' + digits : 'غـيـر مـتـاح'}
🎨 • *الـعـمـر:* ${registered ? age : '—'}
💎 • *الـحـد: ${diamond ?? 0} اسـتـخـدام*
📑 • *مـسـجـل:* ${registered ? '✅' : '❌'}
🌟 • *بـريـمـيـوم:* ${premium ? '✅' : '❌'}
`.trim()

  conn.sendFile(m.chat, pp, 'perfil.jpg', str, fkon, false, { mentions: [who] })
}
handler.help = ['profile']
handler.tags = ['rg']
handler.command = /^(بروفي|بروفايل)$/i

export default handler