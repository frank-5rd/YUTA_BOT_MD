// رفع ملف إلى استضافة مؤقتة وإرجاع رابطه. عدة مواقع بسقوط تلقائي: catbox ثم uguu ثم 0x0.st
import { detectKind } from './media-kind.js'

const withTimeout = (p, ms) => { let t; return Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(new Error('timeout')), ms) })]).finally(() => clearTimeout(t)) }
const form = (fields, fileField, buf, name, mime) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, v); f.append(fileField, new Blob([buf], { type: mime || 'application/octet-stream' }), name); return f }
const okUrl = (t) => { const u = String(t || '').trim().split(/\s+/)[0]; return /^https?:\/\/\S+$/.test(u) ? u : null }

export const HOSTS = [
  { id: 'catbox', run: (b, n, m, f) => f('https://catbox.moe/user/api.php', { method: 'POST', body: form({ reqtype: 'fileupload' }, 'fileToUpload', b, n, m) }).then((r) => r.text()) },
  { id: 'uguu', run: (b, n, m, f) => f('https://uguu.se/upload?output=text', { method: 'POST', body: form({}, 'files[]', b, n, m) }).then((r) => r.text()) },
  { id: '0x0', run: (b, n, m, f) => f('https://0x0.st', { method: 'POST', headers: { 'User-Agent': 'yuta-bot/1.0' }, body: form({}, 'file', b, n, m) }).then((r) => r.text()) },
]
export function nameFor(buf, hint) {
  const k = detectKind(buf); const ext = k.ext || (String(hint || '').split('.').pop().match(/^[a-z0-9]{2,5}$/i) ? String(hint).split('.').pop() : 'bin')
  const base = String(hint || 'file').replace(/\.[^.]+$/, '').replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 40) || 'file'
  return { name: `${base}.${ext}`, mime: k.mime }
}
/** يرجع { url, host, errors } أو يرمي خطأ بتفاصيل كل موقع */
export async function uploadFile(buf, fileName, { fetchImpl = globalThis.fetch, timeoutMs = 60000, hosts = HOSTS } = {}) {
  const { name, mime } = nameFor(buf, fileName); const errors = []
  for (const h of hosts) {
    try { const url = okUrl(await withTimeout(h.run(buf, name, mime, fetchImpl), timeoutMs)); if (!url) throw new Error('رد غير صالح'); return { url, host: h.id } } catch (e) { errors.push(`${h.id}: ${String(e?.message || e).slice(0, 60)}`) }
  }
  const err = new Error(errors.join(' | ')); err.providers = errors; throw err
}
