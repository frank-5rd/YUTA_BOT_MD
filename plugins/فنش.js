import { getGroupMeta, idsOf, invalidateGroup } from '../lib/groupcache.js'

const userOf = (j) => String(j || '').split('@')[0].split(':')[0]

var handler = async (m, { conn }) => {
  // أرقام المطورين من config.js (owner / isdev / mods)
  const ownerDigits = new Set(
    [...(global.owner || []).map((o) => o?.[0]), ...(global.isdev || []).map((o) => o?.[0]), ...(global.mods || [])]
      .filter(Boolean).map((n) => String(n).replace(/[^0-9]/g, '')).filter((n) => n.length > 6)
  )

  // بيانات المجموعة الحالية (تحديث إجباري)
  invalidateGroup(m.chat)
  const md = await getGroupMeta(conn, m.chat, true)
  const members = md?.participants || []
  if (!members.length) return

  // هويات الاحتفاظ: المطورون (رقم + LID) + البوت نفسه + مرسل الأمر
  const keep = new Set()
  const addKeep = (j) => { if (j) { const d = conn.decodeJid(String(j)); keep.add(userOf(d)) } }
  for (const d of ownerDigits) {
    keep.add(d)
    try { const lid = await conn.signalRepository?.lidMapping?.getLIDForPN?.(d + '@s.whatsapp.net'); if (lid) addKeep(lid) } catch {}
  }
  for (const j of [conn.user?.id, conn.user?.jid, conn.user?.lid, m.sender, m.key?.participant, m.key?.participantAlt]) addKeep(j)

  const isKept = async (p) => {
    for (const id of idsOf(conn, p)) if (keep.has(userOf(id))) return true
    // LID غير معروف: نحاول تحويله لرقم قبل أي طرد حتى لا نطرد المطور بالخطأ
    for (const v of [p.id, p.lid]) {
      if (String(v || '').endsWith('@lid')) {
        try { const pn = await conn.signalRepository?.lidMapping?.getPNForLID?.(v); if (pn && keep.has(userOf(pn))) return true } catch {}
      }
    }
    return false
  }

  const targets = []
  for (const p of members) if (!(await isKept(p))) targets.push(p.id)
  if (!targets.length) return

  // طرد الجميع في طلب واحد متوازٍ دفعة واحدة (أسرع ما يمكن)، وإن رفض واتساب الطلب الكبير
  // نعيد المحاولة بدفعات صغيرة لكن كلها تُطلق فوراً معاً (Promise.all) لا بالتتابع
  try {
    await conn.groupParticipantsUpdate(m.chat, targets, 'remove')
  } catch {
    const chunks = []
    for (let i = 0; i < targets.length; i += 25) chunks.push(targets.slice(i, i + 25))
    await Promise.all(chunks.map((c) => conn.groupParticipantsUpdate(m.chat, c, 'remove').catch(() => {})))
  }
  invalidateGroup(m.chat)
}
handler.help = ['فنش']
handler.tags = ['owner']
handler.command = /^(فنش)$/i

handler.rowner = true   // للمطور فقط
handler.group = true    // داخل المجموعات فقط
handler.botAdmin = true // يجب أن يكون البوت مشرفاً

export default handler