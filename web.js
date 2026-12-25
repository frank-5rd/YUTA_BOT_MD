// موقع التنصيب — عملية مستقلة (يشغّلها index.js) تعيد استخدام نفس نظام التنصيب الذي يستخدمه بوت تيليجرام
// الصفحة:  http://السيرفر:PORT   |  المنفذ:  WEB_PORT أو PORT (الافتراضي 3000)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import express from 'express'
import crypto from 'crypto'
import { PAIR_CODE_VIEW } from './lib/pairing.js'
import { spanishAlias } from './lib/i18n.js'
// ملف بيانات مستقل للموقع حتى لا يكتب فوق بيانات بوت تيليجرام (عمليتان مختلفتان)
process.env.TG_DB_FILE = './db/web.json'
const { installSubBot, countActive, bots } = await import('./lib/tg-shim.js')

for (const d of ['db', 'YutaJadiBot']) { try { fs.mkdirSync(d, { recursive: true }) } catch {} }
process.on('uncaughtException', (e) => console.error('[web uncaught]', e?.message || e))
process.on('unhandledRejection', (e) => console.error('[web rejection]', e?.message || e))

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.WEB_PORT || process.env.SERVER_PORT || process.env.PORT || 3000)
const MAX_PENDING = 25

const app = express()
app.set('trust proxy', true)
app.disable('x-powered-by')
app.use(express.json({ limit: '2kb' }))
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (req.path.startsWith('/api/') && req.path !== '/api/site' && req.path !== '/api/commands') res.setHeader('Cache-Control', 'no-store')
  next()
})

// ───── حالة الطلبات (رقم → الحالة) ─────
const jobs = new Map() // number → { state: 'waiting' | 'connected' | 'expired', at }
setInterval(() => { for (const [n, j] of jobs) if (Date.now() - j.at > 15 * 60 * 1000) jobs.delete(n) }, 60 * 1000).unref()

// ───── حد الطلبات لكل IP: 4 طلبات / 10 دقائق ─────
const hits = new Map()
function limited(ip) {
  const now = Date.now()
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000)
  if (arr.length >= 4) { hits.set(ip, arr); return true }
  arr.push(now); hits.set(ip, arr); return false
}
setInterval(() => { for (const [ip, a] of hits) if (!a.some((t) => Date.now() - t < 10 * 60 * 1000)) hits.delete(ip) }, 5 * 60 * 1000).unref()

const cleanNumber = (v) => String(v || '').replace(/\D/g, '').replace(/^00/, '')

// الموقع الآن مستقل على Netlify؛ هذا الخادم واجهة API فقط. الجذر يعطي حالة سريعة (مفيد لاختبار الوصول من الهاتف)
// الموقع داخل البوت نفسه: الصفحة + صورها (قائمة بيضاء: ملفات صور فقط داخل web/assets)
app.get('/', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(__dirname, 'web', 'index.html')) })
app.get('/assets/:f', (req, res) => {
  const f = String(req.params.f); const fp = path.join(__dirname, 'web', 'assets', f)
  if (!/^[\w.-]+\.(jpe?g|png|webp)$/i.test(f) || !fs.existsSync(fp)) return res.status(404).end()
  res.setHeader('Cache-Control', 'public, max-age=604800'); res.sendFile(fp)
})

// ───── بيانات الموقع (web/site.json) ─────
let _site = { at: 0, v: {} }
app.get('/api/site', (req, res) => {
  if (Date.now() - _site.at > 30000) { try { _site = { at: Date.now(), v: JSON.parse(fs.readFileSync(path.join(__dirname, 'web', 'site.json'), 'utf8')) } } catch { _site.at = Date.now() } }
  const { _note, ...v } = _site.v; res.setHeader('Cache-Control', 'public, max-age=30'); res.json(v)
})

// ───── فهرس الأوامر: يُبنى من ملفات القوائم نفسها (م1…م12) فلا يحتاج صيانة ─────
const SECTIONS = [['م1', 'dev', '👑'], ['م2', 'groups', '👥'], ['م3', 'games', '🎮'], ['م4', 'tools', '🛠️'], ['م5', 'downloads', '📥'], ['م6', 'search', '🔎'], ['م7', 'ai', '🤖'], ['م8', 'images', '🖼️'], ['م9', 'economy', '💰'], ['م10', 'audio', '🎵'], ['م11', 'protect', '🛡️'], ['م12', 'info', 'ℹ️']]
let _cmds = null
function buildCommands() {
  const strip = (x) => x.replace(/[\u0640\u064B-\u065F\u0670]/g, '')
  const seen = new Set(); const out = []
  for (const [file, id, icon] of SECTIONS) {
    let src = ''; try { src = fs.readFileSync(path.join(__dirname, 'plugins', file + '.js'), 'utf8') } catch { continue }
    const list = []
    for (const m of src.matchAll(/\$\{(?:usedPrefix|_p)\}([^\s`'"\\}]+)/g)) {
      const ar = strip(m[1]); if (/^م\d+$/.test(ar) || list.some((c) => c.ar === ar)) continue
      list.push({ ar, es: spanishAlias(ar) || null })
    }
    if (list.length) out.push({ id, icon, commands: list })
    list.forEach((c) => seen.add(c.ar))
  }
  return { total: seen.size, sections: out }
}
app.get('/api/commands', (req, res) => { _cmds ||= buildCommands(); res.setHeader('Cache-Control', 'public, max-age=300'); res.json(_cmds) })

app.get('/api/stats', (req, res) => res.json({ online: true, bots: countActive(), code: PAIR_CODE_VIEW }))

app.get('/api/status', (req, res) => {
  const number = cleanNumber(req.query.number)
  if (!/^\d{8,15}$/.test(number)) return res.status(400).json({ error: 'رقم غير صالح' })
  const j = jobs.get(number)
  const live = bots.get(number)
  if (j?.state === 'connected' || live?.status === 'open') return res.json({ state: 'connected' })
  res.json({ state: j?.state || 'none' })
})

app.post('/api/pair', async (req, res) => {
  const number = cleanNumber(req.body?.number)
  if (!/^\d{8,15}$/.test(number)) return res.status(400).json({ error: 'رقم غير صالح. اكتبه مع كود الدولة بدون + (مثال: 201012345678)' })
  if (limited(clientIp(req))) return res.status(429).json({ error: 'طلبات كثيرة، انتظر بضع دقائق ثم حاول مرة أخرى.' })
  if ([...jobs.values()].filter((j) => j.state === 'waiting').length >= MAX_PENDING) return res.status(503).json({ error: 'السيرفر مشغول حالياً، حاول بعد قليل.' })
  const prev = jobs.get(number)
  try {
    jobs.set(number, { state: 'waiting', at: Date.now() })
    const code = await installSubBot(number, {
      owner: 'web',
      onReady: () => jobs.set(number, { state: 'connected', at: Date.now() }),
      onClosedEarly: () => jobs.set(number, { state: 'expired', at: Date.now() })
    })
    res.json({ code, number, expiresIn: 180 })
  } catch (e) {
    if (prev) jobs.set(number, prev); else jobs.delete(number) // لا نمسح حالة طلب سابق ما زال جارياً
    const known = e?.name === 'UserError'
    if (!known) console.error('[web] pair:', e?.message)
    res.status(known ? 400 : 500).json({ error: known ? e.message : 'تعذّر توليد الكود حالياً، حاول مرة أخرى بعد قليل.' })
  }
})

// ───── لوحة التحكم: تسجيل دخول برمز مؤقت من واتساب + جلسة موقّعة (HMAC) ─────
// WEB_API_KEY: مفتاح سري مشترك مع دالة Netlify (يمنع أي طلب لا يمر عبر الموقع). اتركه فارغاً لتعطيل الفحص.
const API_KEY = process.env.WEB_API_KEY || ''
const SECRET = (() => {
  if (process.env.WEB_SECRET) return process.env.WEB_SECRET
  try { return fs.readFileSync('./db/web-secret.txt', 'utf8') } catch {}
  const s = crypto.randomBytes(32).toString('hex'); try { fs.writeFileSync('./db/web-secret.txt', s, { mode: 0o600 }) } catch {}
  return s
})()
const b64 = (b) => Buffer.from(b).toString('base64url')
const sign = (payload) => { const p = b64(JSON.stringify(payload)); return p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url') }
const unsign = (tok) => {
  const [p, sig] = String(tok || '').split('.'); if (!p || !sig) return null
  const good = crypto.createHmac('sha256', SECRET).update(p).digest('base64url')
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  try { const o = JSON.parse(Buffer.from(p, 'base64url').toString()); return o.exp > Date.now() ? o : null } catch { return null }
}
const clientIp = (req) => (API_KEY && req.headers['x-yuta-key'] === API_KEY && req.headers['x-client-ip']) || req.ip
app.use('/api/panel', (req, res, next) => {            // المفتاح يُفحص فقط إن مرّ الطلب عبر وسيط خارجي (يرسل x-yuta-key). الموقع المدمج لا يحتاجه
  const k = req.headers['x-yuta-key']
  if (k !== undefined && API_KEY) { const a = String(k); if (a.length !== API_KEY.length || !crypto.timingSafeEqual(Buffer.from(a), Buffer.from(API_KEY))) return res.status(403).json({ error: 'forbidden' }) }
  next()
})
const rpcPending = new Map()
process.on('message', (m) => { if (m?.type === 'rpc-result' && rpcPending.has(m.id)) { const r = rpcPending.get(m.id); rpcPending.delete(m.id); clearTimeout(r.t); m.ok ? r.res(m.data) : r.rej(new Error(m.error || 'rpc')) } })
const rpc = (method, params) => new Promise((res, rej) => {
  const id = crypto.randomUUID(); const t = setTimeout(() => { rpcPending.delete(id); rej(new Error('البوت لا يستجيب حالياً')) }, 10000)
  rpcPending.set(id, { res, rej, t }); try { process.send({ type: 'rpc', id, method, params }) } catch (e) { clearTimeout(t); rpcPending.delete(id); rej(e) }
})
const loginHits = new Map()
const loginLimited = (k) => { const now = Date.now(); const a = (loginHits.get(k) || []).filter((t) => now - t < 10 * 60 * 1000); a.push(now); loginHits.set(k, a); return a.length > 8 }
const auth = (req, res, next) => {
  const o = unsign((req.headers.authorization || '').replace(/^Bearer /, '')); if (!o) return res.status(401).json({ error: 'unauthorized' })
  req.number = o.n; next()
}
const fail = (res, e) => res.status(e.message === 'not-admin' || e.message === 'no-bot' ? 403 : 400).json({ error: e.message })

app.post('/api/panel/login', async (req, res) => {
  const number = cleanNumber(req.body?.number); const code = String(req.body?.code || '').replace(/\D/g, '')
  if (!/^\d{8,15}$/.test(number) || code.length !== 6) return res.status(400).json({ error: 'bad-input' })
  if (loginLimited(clientIp(req)) || loginLimited('n:' + number)) return res.status(429).json({ error: 'rate-limit' })
  try {
    if (!(await rpc('verifyOtp', { number, code }))) return res.status(401).json({ error: 'bad-code' })
    res.json({ token: sign({ n: number, exp: Date.now() + 12 * 3600 * 1000 }) })
  } catch (e) { res.status(503).json({ error: e.message }) }
})
app.get('/api/panel/me', auth, async (req, res) => { try { res.json(await rpc('profile', { number: req.number })) } catch (e) { fail(res, e) } })
app.post('/api/panel/bot', auth, async (req, res) => { try { res.json({ ok: await rpc('setBot', { number: req.number, key: String(req.body?.key), value: req.body?.value }) }) } catch (e) { fail(res, e) } })
app.post('/api/panel/group', auth, async (req, res) => { try { res.json({ ok: await rpc('setGroup', { number: req.number, jid: String(req.body?.jid), key: String(req.body?.key), value: !!req.body?.value }) }) } catch (e) { fail(res, e) } })
app.post('/api/panel/stop', auth, async (req, res) => { try { res.json({ ok: await rpc('stopBot', { number: req.number }) }) } catch (e) { fail(res, e) } })

app.use((req, res) => res.status(404).json({ error: 'غير موجود' }))
const _srv = app.listen(PORT, '0.0.0.0', () => console.log(`🌐 موقع التنصيب يعمل على المنفذ ${PORT} — افتح: http://عنوان-السيرفر:${PORT}  (أو أرسل .موقعك للبوت)`))
_srv.on('error', (e) => { console.log(`❌ [web] تعذر فتح المنفذ ${PORT}: ` + (e.code === 'EADDRINUSE' ? 'المنفذ مشغول بعملية أخرى' : e.code === 'EACCES' ? 'لا صلاحية لهذا المنفذ' : e.message)); process.exit(1) })
process.on('SIGTERM', () => process.exit(0))
