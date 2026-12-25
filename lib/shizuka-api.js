// واجهات التحميل — نسخة متعددة المصادر: تجرّب عدة واجهات ومكتبات بالتوازي وتتحقق أن الملف المُستلم صوت/فيديو حقيقي
// أسماء الدوال المصدَّرة كما هي تماماً حتى لا يتغير عمل أي أمر: getJson / toBuffer / toAudioBuffer / ytDownload
// tiktokDownload / facebookDownload / instagramDownload / instagramMedia
import fetch from 'node-fetch'
import os from 'os'
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'

const cfg = () => global.api || {}
const BASE_NEX = () => cfg().url || 'https://nexevo.boxmine.xyz'
const BASE_DEL = () => cfg().url2 || 'https://api.delirius.online'
const BASE_FAA = () => cfg().url3 || 'https://api-faa.my.id'
const KEY = () => cfg().key || 'NEX-Shizuka'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const MAX_VIDEO = 95 * 1024 * 1024

export async function getJson(url, ms = 60000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Accept: 'application/json,*/*' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally { clearTimeout(t) }
}

/** يحمّل الملف كاملاً كـ Buffer (ويدعم الملفات المحلية المؤقتة file://) */
export async function toBuffer(url, ms = 120000) {
  if (Buffer.isBuffer(url)) return url
  const hit = takeCache(url)
  if (hit) return hit
  if (String(url).startsWith('file://')) {
    const f = String(url).slice(7)
    try { return await fs.promises.readFile(f) } finally { fs.promises.unlink(f).catch(() => {}) }
  }
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Referer: new URL(url).origin + '/' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    if (!buf.length) throw new Error('الملف فارغ')
    return buf
  } finally { clearTimeout(t) }
}

// ───────────── ذاكرة مؤقتة قصيرة: الملف الذي تم التحقق منه يُسلَّم للأمر مباشرة دون إعادة تحميله ─────────────
const cache = new Map()
function putCache(key, buf) { cache.set(key, buf); setTimeout(() => cache.delete(key), 5 * 60 * 1000).unref?.() }
function takeCache(key) { if (cache.has(key)) { const b = cache.get(key); cache.delete(key); return b } return null }

// ───────────── التحقق من نوع الملف (يمنع الصوت الفارغ 0:00 وصفحات الخطأ) ─────────────
function sniff(buf) {
  if (!buf || buf.length < 2048) return null
  const s = buf.subarray(0, 16)
  const head = s.toString('latin1')
  if (/^\s*[<{\[]/.test(head)) return null
  if (head.slice(4, 8) === 'ftyp') return 'mp4'
  if (head.startsWith('ID3') || (s[0] === 0xff && (s[1] & 0xe0) === 0xe0)) return 'mp3'
  if (head.startsWith('OggS')) return 'ogg'
  if (head.startsWith('RIFF')) return 'wav'
  if (head.startsWith('fLaC')) return 'flac'
  if (s[0] === 0x1a && s[1] === 0x45 && s[2] === 0xdf && s[3] === 0xa3) return 'webm'
  return null
}

async function normalizeAudio(buf) {
  const type = sniff(buf)
  if (!type) throw new Error('الملف المُستلم ليس صوتاً صالحاً')
  const id = Date.now() + '-' + Math.random().toString(36).slice(2)
  const inp = path.join(os.tmpdir(), `yuta-${id}.in`)
  const out = path.join(os.tmpdir(), `yuta-${id}.mp3`)
  try {
    await fs.promises.writeFile(inp, buf)
    await new Promise((res, rej) => {
      const p = spawn('ffmpeg', ['-y', '-i', inp, '-vn', '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', out])
      p.on('error', rej)
      p.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg code ' + c))))
    })
    const mp3 = await fs.promises.readFile(out)
    if (mp3.length < 2048) throw new Error('التحويل أعطى ملفاً فارغاً')
    return mp3
  } catch (e) {
    if (e?.code === 'ENOENT' && type) return buf // لا يوجد ffmpeg: نرسل الملف كما هو لأنه صوت معروف
    throw e
  } finally {
    fs.promises.unlink(inp).catch(() => {})
    fs.promises.unlink(out).catch(() => {})
  }
}

/** يحمّل الصوت ويتحقق منه ويحوّله إلى mp3 (يستخدم النسخة المخزنة إن كانت جاهزة) */
export async function toAudioBuffer(url) {
  const hit = takeCache('a:' + url)
  if (hit) return hit
  return normalizeAudio(await toBuffer(url))
}

// ───────────── استخراج رابط التحميل من أي شكل JSON (يجعل إضافة أي API جديدة سطراً واحداً) ─────────────
const BAD_KEY = /thumb|cover|image|img|avatar|poster|icon|preview|profile|logo|banner|photo|sticker/
function collect(node, keyPath = '', out = [], ctx = '') {
  if (node == null) return out
  if (typeof node === 'string') {
    if (/^https?:\/\/\S+$/i.test(node.trim())) out.push({ url: node.trim(), key: keyPath.toLowerCase(), ctx })
    return out
  }
  if (Array.isArray(node)) { node.forEach((x, i) => collect(x, keyPath + '.' + i, out, ctx)); return out }
  if (typeof node === 'object') {
    const sib = Object.entries(node).filter(([, v]) => typeof v === 'string' && !/^https?:/i.test(v) && v.length < 40 || typeof v === 'number').map(([k, v]) => `${k}=${v}`).join(' ').toLowerCase()
    for (const [k, v] of Object.entries(node)) collect(v, keyPath + '.' + k, out, sib)
  }
  return out
}
export function pickUrl(json, kind = 'video') {
  const a = kind === 'audio'
  const all = collect(json).map(c => {
    const t = c.key + ' ' + c.ctx + ' ' + c.url.toLowerCase().split('?')[0]
    if (BAD_KEY.test(c.key) || /\.(jpe?g|png|webp|gif|svg)(\?|$)/i.test(c.url)) return null
    let s = 0
    if (/download|\bdl\b|dlink|link|url|play|file/.test(c.key)) s += 3
    if (a) {
      if (/mp3|audio|m4a|opus|music|sound/.test(t)) s += 12
      if (/video|mp4|hdplay|wmplay/.test(c.key)) s -= 8
    } else {
      if (/mp4|video|hdplay|play|\.mp4/.test(t)) s += 12
      if (/mp3|audio|music|m4a/.test(c.key)) s -= 10
      if (/hd|720|480|360/.test(t)) s += 1
    }
    return { ...c, s }
  }).filter(Boolean).sort((x, y) => y.s - x.s)
  return all[0]?.url || null
}
function pickText(json, keys = ['title', 'name', 'judul']) {
  let found = null
  ;(function walk(n, d = 0) {
    if (found || !n || d > 5) return
    if (Array.isArray(n)) return n.forEach(x => walk(x, d + 1))
    if (typeof n === 'object') {
      for (const k of keys) if (typeof n[k] === 'string' && n[k].trim()) { found = n[k].trim(); return }
      Object.values(n).forEach(x => walk(x, d + 1))
    }
  })(json)
  return found
}
function pickThumb(json) {
  const c = collect(json).find(x => /thumb|cover|image|poster/.test(x.key))
  return c?.url || ''
}

/** يشغّل كل المصادر معاً، ويعيد أول نتيجة تجتاز التحقق (المصادر الميتة لا تبطّئ شيئاً) */
async function firstValid(tasks, validate) {
  const pending = new Map()
  tasks.forEach((fn, i) => pending.set(i, Promise.resolve().then(fn).then(r => ({ i, r }), e => ({ i, e }))))
  let lastErr = new Error('لا توجد مصادر')
  while (pending.size) {
    const { i, r, e } = await Promise.race(pending.values())
    pending.delete(i)
    if (e) { lastErr = e; continue }
    try { return await validate(r) } catch (err) { lastErr = err }
  }
  throw lastErr
}

const enc = encodeURIComponent
const ytId = (u) => String(u).match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([0-9A-Za-z_-]{11})/)?.[1] || null

// ───────────── قوالب الواجهات: {u} = الرابط. أضف أي واجهة جديدة هنا في سطر واحد (أو عبر global.api.extraYt) ─────────────
const YT_API_TEMPLATES = () => [
  { audio: 'https://api.lempi.lat/dl/yta?url={u}&apikey=montekey28', video: 'https://api.lempi.lat/dl/ytv?url={u}&apikey=montekey28' },
  { audio: `${BASE_DEL()}/download/ytmp3?url={u}`, video: `${BASE_DEL()}/download/ytmp4?url={u}&format=360p` },
  { audio: `${BASE_FAA()}/faa/ytmp3?url={u}`, video: `${BASE_FAA()}/faa/ytmp4?url={u}` },
  { audio: `${BASE_NEX()}/download/ytmp3?url={u}&apikey=${KEY()}`, video: `${BASE_NEX()}/download/ytmp4?url={u}&apikey=${KEY()}` },
  { audio: 'https://api.siputzx.my.id/api/d/ytmp3?url={u}', video: 'https://api.siputzx.my.id/api/d/ytmp4?url={u}' },
  { audio: 'https://api.ootaizumi.web.id/downloader/youtube?url={u}&format=mp3', video: 'https://api.ootaizumi.web.id/downloader/youtube?url={u}&format=360' },
  { audio: 'https://api.nekolabs.web.id/downloader/youtube/v1?url={u}&format=mp3', video: 'https://api.nekolabs.web.id/downloader/youtube/v1?url={u}&format=360' },
  { audio: 'https://api.vreden.my.id/api/ytmp3?url={u}', video: 'https://api.vreden.my.id/api/ytmp4?url={u}' },
  { audio: 'https://api.ryzumi.vip/api/downloader/ytmp3?url={u}', video: 'https://api.ryzumi.vip/api/downloader/ytmp4?url={u}' },
  { audio: 'https://api.zenzxz.my.id/api/downloader/ytmp3?url={u}', video: 'https://api.zenzxz.my.id/api/downloader/ytmp4?url={u}' },
  { audio: 'https://api-gohan-v1.onrender.com/download/ytaudio?url={u}', video: 'https://api-gohan-v1.onrender.com/download/ytvideo?url={u}' },
  ...(Array.isArray(cfg().extraYt) ? cfg().extraYt : [])
]

const fromTemplate = (tpl, link, kind) => async () => {
  const j = await getJson(tpl.replace(/\{u\}/g, enc(link)), 25000)
  if (j && (j.status === false || j.success === false || j.ok === false)) throw new Error('api-false')
  const url = pickUrl(j, kind)
  if (!url) throw new Error('no-url')
  return { title: pickText(j), thumbnail: pickThumb(j), url }
}

// مكتبات npm (تُحمَّل عند الحاجة فقط — غيابها لا يعطّل شيئاً)
async function libCall(mods, names, arg) {
  for (const mod of mods) {
    let m
    try { m = await import(mod) } catch { continue }
    for (const n of names) {
      const fn = m[n] || m.default?.[n]
      if (typeof fn !== 'function') continue
      try { const r = await fn(arg); if (r) return r } catch {}
    }
  }
  throw new Error('lib-miss')
}
const libTask = (mods, names, link, kind) => async () => {
  const r = await libCall(mods, names, link)
  const url = typeof r === 'string' ? r : pickUrl(r, kind)
  if (!url) throw new Error('lib-no-url')
  return { title: pickText(r), thumbnail: pickThumb(r), url }
}

// ───────────── yt-dlp المحلي (آخر احتياطي، يعمل إن كان مثبتاً على السيرفر) ─────────────
let ytdlpBin
async function findYtdlp() {
  if (ytdlpBin !== undefined) return ytdlpBin
  for (const cand of [['yt-dlp'], [path.resolve('./yt-dlp')], ['python3', '-m', 'yt_dlp']]) {
    const ok = await new Promise(res => {
      try { const p = spawn(cand[0], [...cand.slice(1), '--version']); p.on('error', () => res(false)); p.on('close', c => res(c === 0)) } catch { res(false) }
    })
    if (ok) return (ytdlpBin = cand)
  }
  return (ytdlpBin = null)
}
async function ytdlpDownload(link, audio) {
  const bin = await findYtdlp()
  if (!bin) throw new Error('yt-dlp غير مثبت')
  const id = Date.now() + '-' + Math.random().toString(36).slice(2)
  const base = path.join(os.tmpdir(), `yuta-dlp-${id}`)
  const args = [...bin.slice(1), '--no-playlist', '--no-warnings', '--max-filesize', '95M', '--print', 'title', '--no-simulate', '-o', base + '.%(ext)s',
    ...(audio ? ['-x', '--audio-format', 'mp3', '--audio-quality', '5'] : ['-f', 'b[ext=mp4][height<=480]/b[height<=480]/b', '--merge-output-format', 'mp4']), link]
  const stdout = await new Promise((res, rej) => {
    let out = ''
    const p = spawn(bin[0], args)
    const t = setTimeout(() => { try { p.kill('SIGKILL') } catch {} ; rej(new Error('yt-dlp timeout')) }, 180000)
    p.stdout.on('data', d => (out += d))
    p.on('error', rej)
    p.on('close', c => { clearTimeout(t); c === 0 ? res(out) : rej(new Error('yt-dlp code ' + c)) })
  })
  const file = fs.readdirSync(os.tmpdir()).map(f => path.join(os.tmpdir(), f)).find(f => f.startsWith(base + '.'))
  if (!file) throw new Error('yt-dlp لم ينتج ملفاً')
  return { title: stdout.trim().split('\n')[0], thumbnail: '', url: 'file://' + file }
}

async function validateYt(d, audio) {
  const buf = await toBuffer(d.url)
  if (audio) putCache('a:' + d.url, await normalizeAudio(buf))
  else {
    if (buf.length > MAX_VIDEO) throw new Error('الفيديو كبير جداً')
    if (!sniff(buf)) throw new Error('الملف ليس فيديو صالحاً')
    putCache(d.url, buf)
  }
  return d
}

/** يوتيوب: kind = 'audio' | 'video'  → { title, thumbnail, url } */
export async function ytDownload(link, kind = 'audio') {
  const a = kind === 'audio'
  const id = ytId(link)
  const watch = id ? `https://www.youtube.com/watch?v=${id}` : link
  const tasks = [
    ...YT_API_TEMPLATES().map(t => fromTemplate(a ? t.audio : t.video, watch, kind)),
    libTask(['btch-downloader'], ['youtube'], watch, kind),
    libTask(['@ruhend/scraper', 'ruhend-scraper'], a ? ['ytmp3', 'ytmp3v2'] : ['ytmp4'], watch, kind),
    libTask(['@hiudyy/ytdl'], a ? ['ytmp3', 'mp3', 'ytdl'] : ['ytmp4', 'mp4', 'ytdl'], watch, kind)
  ]
  let err
  try { return await firstValid(tasks, d => validateYt(d, a)) } catch (e) { err = e }
  try { return await validateYt(await ytdlpDownload(watch, a), a) } catch (e) { err = err || e }
  throw new Error('تعذر الحصول على ملف صالح من مصادر التحميل' + (err?.message ? ` (${err.message})` : ''))
}

// ───────────── تيك توك ─────────────
async function resolveShort(url) {
  if (!/\/\/(vt|vm)\.tiktok\.com/i.test(url)) return url
  try {
    const r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': UA } })
    return r.url || url
  } catch { return url }
}
const abs = (u, base) => (u && u.startsWith('/') ? base + u : u)

/** تيك توك → { video, audio, title, author } */
export async function tiktokDownload(link) {
  const url = await resolveShort(link)
  const tasks = [
    async () => {
      const j = await getJson(`https://www.tikwm.com/api/?url=${enc(url)}&hd=1`, 25000)
      const d = j?.data
      const v = abs(d?.hdplay || d?.play, 'https://www.tikwm.com')
      if (!v) throw new Error('tikwm')
      return { video: v, audio: abs(d.music, 'https://www.tikwm.com'), title: d.title, author: d.author?.nickname || d.author?.unique_id }
    },
    async () => {
      const j = await getJson(`${BASE_NEX()}/download/tiktok?url=${enc(url)}&apikey=${KEY()}`, 25000)
      const d = j?.result?.data
      const v = d?.hdplay || d?.play || d?.wmplay
      if (!(j?.status && v)) throw new Error('nex')
      return { video: v, audio: d.music, title: d.title, author: d.author?.nickname || d.author?.unique_id }
    },
    ...[`${BASE_DEL()}/download/tiktok?url=${enc(url)}`, `https://api.siputzx.my.id/api/d/tiktok?url=${enc(url)}`, `https://api.vreden.my.id/api/tiktok?url=${enc(url)}`, `https://api.ryzumi.vip/api/downloader/ttdl?url=${enc(url)}`].map(ep => async () => {
      const j = await getJson(ep, 25000)
      const v = pickUrl(j, 'video')
      if (!v) throw new Error('tt-api')
      return { video: v, audio: pickUrl(j, 'audio'), title: pickText(j), author: pickText(j, ['nickname', 'author', 'username', 'unique_id']) }
    }),
    async () => {
      const r = await libCall(['btch-downloader'], ['ttdl'], url)
      const v = pickUrl(r, 'video')
      if (!v) throw new Error('btch')
      return { video: v, audio: pickUrl(r?.audio ?? r, 'audio'), title: r?.title, author: r?.title_audio || r?.author }
    }
  ]
  return firstValid(tasks, async d => {
    const buf = await toBuffer(d.video)
    if (!sniff(buf)) throw new Error('الملف ليس فيديو صالحاً')
    putCache(d.video, buf)
    return d
  }).catch(() => { throw new Error('تعذر الحصول على الفيديو') })
}

async function scraper() {
  for (const n of ['ruhend-scraper', '@ruhend/scraper']) { try { return await import(n) } catch {} }
  return null
}

/** فيسبوك → رابط الفيديو أو null */
export async function facebookDownload(link) {
  const u = enc(link)
  const tasks = [
    async () => {
      const rs = await scraper()
      if (!rs) throw new Error('no-lib')
      for (const f of [rs.fbdl || rs.default?.fbdl, rs.fbdl2 || rs.default?.fbdl2]) {
        if (!f) continue
        try {
          const r = await f(link)
          const list = r?.data || r?.result || r
          const arr = Array.isArray(list) ? list : [list]
          const hit = arr.map(x => x?.url || x?.hd || x?.sd || x?.video || (typeof x === 'string' ? x : null)).find(Boolean)
          if (hit) return hit
        } catch {}
      }
      throw new Error('ruhend')
    },
    async () => { const r = await libCall(['btch-downloader'], ['fbdown'], link); const x = pickUrl(r, 'video'); if (!x) throw new Error('btch'); return x },
    ...[`${BASE_DEL()}/download/facebook?url=${u}`, `https://api.siputzx.my.id/api/d/facebook?url=${u}`, `https://api.vreden.my.id/api/fbdl?url=${u}`, `${BASE_FAA()}/faa/fbdownload?url=${u}`].map(ep => async () => {
      const x = pickUrl(await getJson(ep, 25000), 'video'); if (!x) throw new Error('fb-api'); return x
    })
  ]
  try { return await firstValid(tasks, async url => { const b = await toBuffer(url); if (!sniff(b)) throw new Error('bad'); putCache(url, b); return url }) } catch { return null }
}

/** انستغرام → مصفوفة روابط */
export async function instagramDownload(link) {
  const rs = await scraper()
  if (!rs) return []
  for (const f of [rs.igdl || rs.default?.igdl, rs.igdl2 || rs.default?.igdl2]) {
    if (!f) continue
    try {
      const r = await f(link)
      const list = r?.data || r?.result || r
      const urls = (Array.isArray(list) ? list : [list]).map(x => x?.url || (typeof x === 'string' ? x : null)).filter(Boolean)
      if (urls.length) return [...new Set(urls)]
    } catch {}
  }
  return []
}

/** انستغرام (عدة واجهات بالتوازي) → { type, url } أو null */
export async function instagramMedia(link) {
  const A = global.APIs || {}
  const yuki = A.yuki || { url: 'https://api.yuki-wabot.my.id', key: 'YukiBot-MD' }
  const oota = A.ootaizumi || { url: 'https://api.ootaizumi.web.id' }
  const deli = A.delirius || { url: 'https://api.delirius.store' }
  const zenz = A.zenzxz || { url: 'https://api.zenzxz.my.id' }
  const u = enc(link)
  const typeOf = (url, hint) => hint || (/\.(jpe?g|png|webp)(\?|$)/i.test(url) ? 'image' : 'video')
  const chain = [
    [`${yuki.url}/dl/instagram?url=${u}&key=${yuki.key}`, r => r?.status && r.data?.[0]?.url ? { type: 'video', url: r.data[0].url } : null],
    [`${oota.url}/downloader/instagram/v1?url=${u}`, r => { const m = r?.status && r.result?.media?.[0]; return m?.url ? { type: m.isVideo ? 'video' : 'image', url: m.url } : null }],
    [`${deli.url}/download/instagram?url=${u}`, r => { const m = r?.status && r.data?.[0]; return m?.url ? { type: m.type || typeOf(m.url), url: m.url } : null }],
    [`${deli.url.replace('.store', '.online')}/download/instagram?url=${u}`, r => { const m = r?.status && r.data?.[0]; return m?.url ? { type: m.type || typeOf(m.url), url: m.url } : null }],
    [`${zenz.url}/download/instagram?url=${u}`, r => r?.status && r.result?.url ? { type: r.result.is_video ? 'video' : 'image', url: r.result.url } : null],
    [`https://api.siputzx.my.id/api/d/igdl?url=${u}`, r => { const x = pickUrl(r, 'video'); return x ? { type: typeOf(x), url: x } : null }],
    [`https://api.vreden.my.id/api/igdownload?url=${u}`, r => { const x = pickUrl(r, 'video'); return x ? { type: typeOf(x), url: x } : null }]
  ]
  const tasks = chain.map(([ep, pick]) => async () => { const hit = pick(await getJson(ep, 25000)); if (!hit) throw new Error('ig'); return hit })
  tasks.push(async () => { const r = await libCall(['btch-downloader'], ['igdl'], link); const list = Array.isArray(r) ? r : (r?.result || r?.data || []); const x = list[0]?.url || pickUrl(r, 'video'); if (!x) throw new Error('btch'); return { type: typeOf(x), url: x } })
  try { return await firstValid(tasks, async hit => { const b = await toBuffer(hit.url); if (!b.length) throw new Error('empty'); putCache(hit.url, b); return hit }) } catch { return null }
}
