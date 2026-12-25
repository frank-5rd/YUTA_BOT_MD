// واجهة بين موقع التحكم (web.js — عملية مستقلة) والبوت الرئيسي (يملك قاعدة البيانات والاتصالات الحية)
import crypto from 'crypto'
const reply = (id, ok, data, error) => { try { process.send({ type: 'rpc-result', id, ok, data, error }) } catch {} }

const jidNum = (j) => String(j || '').split(/[:@]/)[0]
const findConn = (number) => (global.conns || []).find((c) => c?.user && jidNum(c.user.jid || c.user.id) === number)
const BOT_KEYS = ['autoread', 'antiCall', 'antiPrivate']
const GROUP_KEYS = ['welcome', 'antiLink', 'antiLink2', 'antiToxic', 'antiStatus', 'antiSticker', 'modoadmin', 'game', 'nsfw', 'autolevelup', 'reaction', 'detect']
const isOwnerNum = (n) => (global.owner || []).some((o) => String(Array.isArray(o) ? o[0] : o).replace(/\D/g, '') === n)

// ── رمز الدخول المؤقت: يُولَّد بأمر (ربط / link / vincular) داخل واتساب ──
export function issueOtp(number) {
  const db = global.db.data; db.webOtp = db.webOtp || {}
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0')
  db.webOtp[number] = { code, exp: Date.now() + 5 * 60_000, tries: 0 }
  return code
}
function verifyOtp(number, code) {
  const o = global.db.data.webOtp?.[number]
  if (!o || o.exp < Date.now()) return false
  if (++o.tries > 5) { delete global.db.data.webOtp[number]; return false }
  const a = Buffer.from(String(code)), b = Buffer.from(o.code)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false
  delete global.db.data.webOtp[number]; return true
}

const groupsCache = new Map()
async function adminGroups(number) {
  const c = findConn(number) || (isOwnerNum(number) ? global.conn : null)
  if (!c) return []
  const hit = groupsCache.get(number); if (hit && Date.now() - hit.t < 60_000) return hit.v
  let all = {}; try { all = await c.groupFetchAllParticipating() } catch {}
  const v = Object.values(all).filter((g) => (g.participants || []).some((p) => p.admin && [p.id, p.jid, p.phoneNumber, p.lid].some((x) => jidNum(x) === number)))
    .map((g) => ({ jid: g.id, name: g.subject, size: g.participants.length, settings: Object.fromEntries(GROUP_KEYS.map((k) => [k, !!global.db.data.chats?.[g.id]?.[k]])) }))
  groupsCache.set(number, { t: Date.now(), v }); return v
}

const methods = {
  verifyOtp: ({ number, code }) => verifyOtp(String(number), code),
  async profile({ number }) {
    const db = global.db.data; const jid = number + '@s.whatsapp.net'
    const u = db.users?.[jid] || {}; const c = findConn(number)
    const botSet = c ? (db.settings?.[c.user.jid] || {}) : null
    return {
      number, name: u.name || null, level: u.level || 0, role: u.role || null, diamonds: u.diamond ?? 0, exp: u.exp || 0, registered: !!u.registered,
      lastLang: u.lang || 'ar', hasBot: !!c, bot: c ? { online: true, defaultLang: botSet.defaultLang || 'ar', settings: Object.fromEntries(BOT_KEYS.map((k) => [k, !!botSet[k]])) } : null,
      groups: await adminGroups(number),
    }
  },
  setBot({ number, key, value }) {
    const c = findConn(number); if (!c) throw new Error('no-bot')
    const s = (global.db.data.settings[c.user.jid] ||= {})
    if (key === 'defaultLang') { if (!['ar', 'es'].includes(value)) throw new Error('bad-value'); s.defaultLang = value; return true }
    if (!BOT_KEYS.includes(key)) throw new Error('bad-key'); s[key] = !!value; return true
  },
  async setGroup({ number, jid, key, value }) {
    if (!GROUP_KEYS.includes(key)) throw new Error('bad-key')
    const g = (await adminGroups(number)).find((x) => x.jid === jid); if (!g) throw new Error('not-admin')
    const chat = (global.db.data.chats[jid] ||= {}); chat[key] = !!value; groupsCache.delete(number); return true
  },
  async stopBot({ number }) { process.emit('message', { type: 'stop-subbot', number }); return true },
}
export async function handleRpc({ id, method, params }) {
  try { if (!methods[method]) throw new Error('unknown-method'); reply(id, true, await methods[method](params || {})) } catch (e) { reply(id, false, null, String(e.message || e)) }
}
