// كاش ذكي لبيانات المجموعات: سريع (30 ثانية) ويتحدّث فوراً عند أي تغيير في الأعضاء/المشرفين
// يحل مشكلة عدم التعرّف على الأدمن (بيانات قديمة) ومشكلة هوية LID الجديدة في واتساب
import { lidToPn, learnFromMetadata } from './simple.js'

const TTL = 30 * 1000
const cache = new Map() // jid -> { md, t, p }

export function invalidateGroup(jid) { cache.delete(jid) }

export async function getGroupMeta(conn, jid, force = false) {
  const hit = cache.get(jid)
  if (!force && hit && Date.now() - hit.t < TTL) return hit.md
  if (!force && hit?.p) return hit.p                      // طلب جارٍ بالفعل: نشاركه
  const p = (async () => {
    try {
      const md = await conn.groupMetadata(jid)
      if (md) { learnFromMetadata(md); cache.set(jid, { md, t: Date.now() }) }
      return md || hit?.md || null
    } catch { return hit?.md || null }
  })()
  cache.set(jid, { md: hit?.md, t: hit?.t || 0, p })
  const md = await p
  const cur = cache.get(jid); if (cur) delete cur.p
  return md
}

const norm = (conn, j) => (j ? conn.decodeJid(String(j)) : null)

/** كل الصيغ الممكنة لهوية عضو: id / lid / jid / phoneNumber (+ تحويل LID إلى رقم) */
export function idsOf(conn, p) {
  const out = new Set()
  for (const v of [p?.id, p?.lid, p?.jid, p?.phoneNumber]) {
    const d = norm(conn, v); if (!d) continue
    out.add(d); out.add(lidToPn(d))
  }
  return out
}

/** يبحث عن العضو في قائمة المشاركين بأي صيغة هوية */
export function findParticipant(conn, participants, candidates) {
  const want = new Set()
  for (const c of candidates.filter(Boolean)) { const d = norm(conn, c); if (d) { want.add(d); want.add(lidToPn(d)) } }
  const wantNum = new Set([...want].map(j => j.split('@')[0]).filter(Boolean))
  return (participants || []).find(p => {
    const ids = idsOf(conn, p)
    for (const i of ids) if (want.has(i)) return true
    for (const i of ids) if (i.endsWith('@s.whatsapp.net') && wantNum.has(i.split('@')[0])) return true
    return false
  })
}
