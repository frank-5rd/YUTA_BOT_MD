// وصلة بين بوت تيليجرام ونظام التنصيب الأصلي (gataJadiBot) بدون تغيير بنية بوتك
import fs from 'fs'
import path from 'path'

// قراءة ملف .env تلقائياً (بدون مكتبات) — كان البوت لا يقرأه فيبقى التوكن فارغاً
try {
  const envPath = [path.resolve('./.env'), path.resolve(path.dirname(new URL(import.meta.url).pathname), '../.env')].find((f) => fs.existsSync(f))
  if (envPath) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (!m || line.trim().startsWith('#')) continue
      let v = m[2]
      if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1); else v = v.replace(/\s+#.*$/, '')
      if (process.env[m[1]] === undefined || process.env[m[1]] === '') process.env[m[1]] = v
    }
  }
} catch (e) { console.error('[tg] تعذّر قراءة .env:', e.message) }

export class UserError extends Error { constructor(m) { super(m); this.name = 'UserError' } }
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export class TTLCache {
  constructor(ttl = 60000) { this.ttl = ttl; this.m = new Map() }
  get(k) { const v = this.m.get(k); if (!v) return undefined; if (v.e < Date.now()) { this.m.delete(k); return undefined } return v.v }
  set(k, v, ttl = this.ttl) { this.m.set(k, { v, e: Date.now() + ttl }); return v }
  del(k) { this.m.delete(k) }
  has(k) { return this.get(k) !== undefined }
}
export function fmtTime(ms) { const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return [d && `${d} يوم`, h && `${h} ساعة`, `${m} دقيقة`].filter(Boolean).join(' و ') }

const FILE = process.env.TG_DB_FILE || './db/tg.json'
const store = (() => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return { users: {}, bots: {} } } })()
const save = () => { try { fs.mkdirSync('./db', { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(store)); fs.renameSync(FILE + '.tmp', FILE) } catch {} }
export const db = { data: { get tgUsers() { return store.users }, get subbots() { return store.bots } } }
export const touch = save

export const config = { telegram: {
  token: process.env.TG_TOKEN || '', ownerId: process.env.TG_OWNER_ID || '', channel: process.env.TG_CHANNEL || '', channelUrl: process.env.TG_CHANNEL_URL || '',
}, devNumber: (global.owner?.[0]?.[0]) || '201021902759' }

// ───── هذه العملية مستقلة عن بوت واتساب الرئيسي: لا تستورد main/handler ولا تستخدم global.conn ─────
const toParent = (msg) => { try { process.send?.(msg) } catch {} }
const liveNums = () => { try { const j = JSON.parse(fs.readFileSync('./db/live.json', 'utf8')); return Date.now() - j.at < 3 * 60 * 1000 ? j.numbers.map(String) : [] } catch { return [] } }
const isRegistered = (n) => { try { return JSON.parse(fs.readFileSync(path.join('./YutaJadiBot', n, 'creds.json'), 'utf8')).registered === true } catch { return false } }
const activeNums = () => liveNums()
export const bots = { get: (n) => (liveNums().includes(n) ? { status: 'open' } : (isRegistered(n) ? { status: 'open' } : (store.bots[n] ? { status: 'connecting' } : undefined))) }
export const countActive = () => liveNums().length
export const botsOf = (owner) => Object.values(store.bots).filter((b) => b.owner === String(owner))

const pending = new Map()

export async function installSubBot(rawNumber, { owner, onReady, onClosedEarly } = {}) {
  const number = String(rawNumber || '').replace(/\D/g, '')
  if (!/^\d{8,15}$/.test(number)) throw new UserError('❌ رقم غير صالح. اكتبه مع كود الدولة بدون +')
  if (liveNums().includes(number) || isRegistered(number)) throw new UserError('✅ هذا الرقم منصَّب بالفعل ويعمل.')
  if (pending.has(number)) throw new UserError('⏳ هناك طلب ربط جارٍ لهذا الرقم، أكمله أو انتظر دقيقتين.')

  const baileys = await import('@whiskeysockets/baileys')
  const makeWASocket = baileys.default?.default || baileys.makeWASocket || baileys.default
  const { makeCacheableSignalKeyStore, fetchLatestBaileysVersion, DisconnectReason } = baileys
  const { default: pino } = await import('pino')
  const { useSafeAuthState } = await import('./safeauth.js')
  const { requestFixedCode, resetUnregistered } = await import('./pairing.js')

  const dir = path.join('./YutaJadiBot/', number)
  fs.rmSync(dir, { recursive: true, force: true }) // جلسة جديدة نظيفة دائماً (تمنع خطأ 401)
  fs.mkdirSync(dir, { recursive: true })
  pending.set(number, true)

  let version
  try { ({ version } = await fetchLatestBaileysVersion()) } catch { version = [2, 3000, 1023223821] }

  return new Promise((resolve, reject) => {
    let codeSent = false, finished = false, sock, requesting = false
    const finish = (fn) => { if (finished) return; finished = true; pending.delete(number); try { sock?.end?.(undefined) } catch {} ; fn?.() }
    const giveUp = setTimeout(() => {
      if (finished) return
      finish(() => {
        try { if (!isRegistered(number)) fs.rmSync(dir, { recursive: true, force: true }) } catch {}
        if (!codeSent) reject(new UserError('⌛ لم يصل الكود في الوقت المناسب، حاول مرة أخرى.')); else onClosedEarly?.()
      })
    }, 3 * 60 * 1000)

    const boot = async () => {
      if (finished) return
      const { state, saveCreds } = await useSafeAuthState(dir)
      requesting = false
      sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) },
        browser: ['Ubuntu', 'Chrome', '110.0.5585.95'],
        version, syncFullHistory: false, markOnlineOnConnect: false, connectTimeoutMs: 60000, keepAliveIntervalMs: 25000,
      })
      sock.ev.on('creds.update', saveCreds)
      sock.ev.on('connection.update', async (u) => {
        const { connection, lastDisconnect, qr } = u
        if (qr && !state.creds.registered && !requesting) {
          requesting = true
          try {
            const code = await requestFixedCode(sock, number)
            if (!codeSent) { codeSent = true; store.bots[number] = { number, owner: String(owner), createdAt: Date.now() }; save(); resolve(code) }
          } catch (e) { requesting = false; console.error('[tg] pairing:', e?.message) }
        }
        if (connection === 'open' && state.creds.registered) {
          clearTimeout(giveUp)
          await sleep(2500) // نترك الجلسة تُحفظ بالكامل قبل تسليمها للبوت الرئيسي
          finish(() => { toParent({ type: 'start-subbot', number }); onReady?.() })
        }
        if (connection === 'close' && !finished) {
          const reason = lastDisconnect?.error?.output?.statusCode
          if (!state.creds.registered) resetUnregistered(state.creds)   // سبب خطأ 401 Connection Failure
          if (reason === DisconnectReason.loggedOut && state.creds.registered) return finish(() => onClosedEarly?.())
          try { sock.ev.removeAllListeners() } catch {}
          await sleep(reason === 515 || reason === 428 ? 500 : 2500)
          boot().catch((e) => console.error('[tg] reboot:', e?.message))
        }
      })
    }
    boot().catch((e) => finish(() => reject(new UserError('❌ تعذّر بدء الربط: ' + (e.message || 'خطأ')))))
  })
}

export async function stopSubBot(number, { forget = false } = {}) {
  toParent({ type: 'stop-subbot', number })        // البوت الرئيسي يغلق الاتصال الحي
  await sleep(1500)
  if (forget) { delete store.bots[number]; save(); try { fs.rmSync(path.join('./YutaJadiBot/', number), { recursive: true, force: true }) } catch {} }
  return true
}
