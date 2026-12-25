// ─────────────────────────────────────────────────────────────────────────────
//  i18n بحسب لغة الأمر (عربي ⇄ إسباني)
//  القاعدة الوحيدة: لغة الأمر الذي كتبه المستخدم = لغة كل ما يرسله البوت له.
//     .اوامر  → كل شيء بالعربية كما هو (لا يمرّ عبر أي ترجمة إطلاقاً)
//     .menu   → كل شيء بالإسبانية (القوائم، الأزرار، الرسائل، أسماء الأوامر داخل النص)
//  آلية العمل:
//   1) handler.js يحدد اللغة من الأمر ويشغّل البلجن داخل AsyncLocalStorage.
//   2) نقطة الإرسال الموحّدة (sendMessage / relayMessage) تستدعي localizeContent().
//   3) الترجمة: قاموس مراجَع يدوياً  ←  كاش تلقائي  ←  ترجمة آلية (اختيارية) ←  الأصل العربي.
// ─────────────────────────────────────────────────────────────────────────────
import { AsyncLocalStorage } from 'async_hooks'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dir = path.dirname(fileURLToPath(import.meta.url))
const LOCALES = path.join(__dir, '..', 'locales')
export const als = new AsyncLocalStorage()

const AR = /[\u0600-\u06FF]/
// نص ديناميكي لا يجوز ترجمته (ردود الذكاء الاصطناعي، أسماء، محتوى المستخدم): raw(x) يلفّه بعلامتين.
// كامل الرسالة raw ← تمرّ كما هي. وإن كان جزءاً من سطر ثابت ← يُترجم الثابت ويبقى الجزء الديناميكي كما هو. لا يدخل كاش الترجمة.
export const RAW_OPEN = '\u2060\u2063', RAW_CLOSE = '\u2063\u2060'
const RAW_RE = /\u2060\u2063([\s\S]*?)\u2063\u2060/g
const isWholeRaw = (s) => s.startsWith(RAW_OPEN) && s.endsWith(RAW_CLOSE) && s.indexOf(RAW_CLOSE) === s.length - RAW_CLOSE.length
export const raw = (x) => (als.getStore()?.lang === 'es' ? RAW_OPEN + x + RAW_CLOSE : x)
// علامة لغة غير مرئية تُلحق بمعرّفات الأزرار في الرسائل الإسبانية. تبقى الأوامر عربية كما هي (فتعمل كل البلجنات بلا تعديل)
// ويتولى _templateResponse نزع العلامة وتسجيل أن الرد إسباني.
export const LANG_MARK = '\u200B\u2063'
const forced = new Map()
export function forceLang(msgId, lang) { if (!msgId) return; forced.set(msgId, { lang, t: Date.now() }); if (forced.size > 500) for (const [k, v] of forced) if (Date.now() - v.t > 60000) forced.delete(k) }
export function peekForcedLang(msgId) { const v = msgId && forced.get(msgId); return v && Date.now() - v.t < 60000 ? v.lang : null }
const AR_G = /[\u0600-\u06FF]/g
export const hasArabic = (s) => typeof s === 'string' && AR.test(s)

// ── تطبيع ──────────────────────────────────────────────────────────────────
const strip = (s) => s.replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // تطويل + تشكيل
export const normKey = (s) => strip(String(s))
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim()
export const cmdKey = (s) => normKey(s).replace(/[_\-\s]/g, '').toLowerCase()

// ── تحميل البيانات ─────────────────────────────────────────────────────────
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(LOCALES, f), 'utf8')) } catch { return d } }
let arToEsCmd = new Map()   // مفتاح عربي مُطبَّع  → اسم الأمر بالإسبانية
let esToArCmd = new Map()   // أمر إسباني          → الأمر العربي الأصلي
let dict = new Map()        // سطر عربي مُطبَّع    → ترجمة إسبانية (يدوي)
let auto = new Map()        // كاش الترجمة الآلية
export function loadLocales() {
  arToEsCmd = new Map(); esToArCmd = new Map(); dict = new Map(); auto = new Map()
  for (const [ar, es] of Object.entries(readJSON('commands.es.json', {}))) {
    if (ar.startsWith('_')) continue
    const e = String(es).toLowerCase()
    arToEsCmd.set(cmdKey(ar), e)
    if (!esToArCmd.has(e)) esToArCmd.set(e, ar)     // أول مفتاح عربي يصبح الأصل
  }
  for (const [k, v] of Object.entries(readJSON('es.json', {}))) if (!k.startsWith('_')) dict.set(normKey(k), v)
  for (const [k, v] of Object.entries(readJSON('es.auto.json', {}))) auto.set(k, v)
}
loadLocales()

// ── أوامر ──────────────────────────────────────────────────────────────────
/** يحدد لغة الأمر والأمر الأصلي. المكتوب بحروف لاتينية = إسباني، بحروف عربية = عربي. */
/** BOT_LANG=ar|es في .env: بوت مخصص للغة واحدة (كل الردود بها مهما كان الأمر). بدونه: لغة الأمر. */
export const forcedBotLang = () => { const v = String(process.env.BOT_LANG || '').toLowerCase(); return v === 'ar' || v === 'es' ? v : null }
/** وضع لغة القروب الذي يضبطه المطور بـ .اسبانيه / .العربيه (يتقدم على لغة الأمر). BOT_LANG يتقدم عليه. */
export const chatMode = (chat) => (!forcedBotLang() && (chat?.langMode === 'es' || chat?.langMode === 'ar') ? chat.langMode : null)
export function resolveCommand(typed) {
  const c = String(typed || '').toLowerCase(); const f = forcedBotLang()
  if (esToArCmd.has(c)) return { lang: f || 'es', command: esToArCmd.get(c), typed: c }
  return { lang: f || (AR.test(c) ? 'ar' : 'es'), command: c, typed: c }
}
export const spanishAlias = (arCmd) => arToEsCmd.get(cmdKey(arCmd))
export const listSpanishAliases = () => [...esToArCmd.keys()]

// ── حماية الأجزاء التي لا تُترجم ───────────────────────────────────────────
const CMD_RE = /(?<![\u0600-\u06FFA-Za-z0-9_])([.!#\/$])([\u0600-\u06FF][\u0600-\u06FF\u0640_0-9]*(?:-[\u0600-\u06FF\u0640_0-9]+)*)/g
const VAR_RE = /\uE000\d+\uE001|https?:\/\/\S+|`[^`\n]*`|@\d{5,}|(?<!\{)[\d\u0660-\u0669]+(?:[.,:\/\-][\d\u0660-\u0669]+)*(?!\})/g
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const nameRe = new Map()
function protect(line, names) {
  const vars = []
  const put = (v) => { vars.push(v); return `{${vars.length - 1}}` }
  let t = line.replace(CMD_RE, (all, p, w) => { const es = arToEsCmd.get(cmdKey(w)); return es ? put(p + es) : all })
  t = t.replace(VAR_RE, (v) => put(v))
  for (const n of names || []) {
    if (!n || n.length < 2) continue
    let re = nameRe.get(n); if (!re) { if (nameRe.size > 500) nameRe.clear(); re = new RegExp(escRe(n), 'g'); nameRe.set(n, re) }
    t = t.replace(re, (v) => put(v))
  }
  return { t, vars }
}
const restore = (t, vars) => t.replace(/\{\s*(\d+)\s*\}/g, (a, i) => (vars[i] !== undefined ? vars[i] : a))

// ── الترجمة الآلية: لا تؤخّر الرد أبداً ────────────────────────────────────
// المبدأ: الرد لا ينتظر الشبكة أكثر من ميزانية قصيرة (I18N_MT_BUDGET_MS، الافتراضي 1200ms).
// ما لم يصل في الميزانية يبقى بالعربية هذه المرة، ويكمل في الخلفية ويُحفظ، فتأتي المرة التالية بالإسبانية فوراً.
// قاطع دائرة: بعد فشلين متتاليين تتوقف الآلة 5 دقائق فلا يُنتظر شيء إطلاقاً.
const MT_TIMEOUT = 6000
let mtFails = 0, mtDownUntil = 0
const negative = new Map()      // مفتاح فشل → وقت انتهاء المنع (لا نعيد المحاولة فوراً)
const pending = new Map()       // مفتاح قيد الترجمة → Promise (يمنع تكرار الطلب نفسه)
const stats = { dictHits: 0, memoHits: 0, mtOk: 0, mtFail: 0, mtSkipped: 0, late: 0 }
/** مفتاح القاموس لسطر عربي كما يظهر في الرسالة (للأدوات) */
export const keyFor = (line, names = []) => { const { t } = protect(line, names); const p = splitCore(t); return p ? normKey(p.core) : null }
export const _lineStatus = (line, names = []) => { const p = prepare(line, names); return p.need ? 'missing' : 'ok' }
export const getStats = () => ({ ...stats, auto: auto.size, dict: dict.size, mtDown: Date.now() < mtDownUntil })
const mtAvailable = () => (typeof global.i18nTranslator === 'function' || process.env.I18N_MT !== '0') && Date.now() >= mtDownUntil
const withTimeout = (p, ms) => { let t; return Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(new Error('timeout')), ms); t.unref?.() })]).finally(() => clearTimeout(t)) }
function raceBudget(job, ms) { let t; return Promise.race([job, new Promise((r) => { t = setTimeout(r, ms); t.unref?.() })]).finally(() => clearTimeout(t)) }
const budget = () => Number(process.env.I18N_MT_BUDGET_MS) || 1200

// ── سلسلة مزودي الترجمة: يجرَّب التالي تلقائياً إن فشل السابق (حجب IP، حد طلبات…) ──
async function pool(items, limit, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]) } })); return out }
const MT_PROVIDERS = [
  ['gtx', (lines) => pool(lines, 6, async (l) => { const r = await withTimeout(fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=es&dt=t&q=${encodeURIComponent(l)}`), MT_TIMEOUT); if (!r.ok) throw new Error('gtx ' + r.status); const d = await r.json(); return d[0].map((x) => x[0]).join('') })],
  ['library', async (lines) => {
    const mod = await import('@vitalets/google-translate-api'); const translate = mod.translate || mod.default
    const r = await withTimeout(translate(lines.join('\n'), { from: 'ar', to: 'es' }), MT_TIMEOUT); const out = String(r.text).split('\n'); if (out.length === lines.length) return out
    return pool(lines, 4, async (l) => String((await withTimeout(translate(l, { from: 'ar', to: 'es' }), MT_TIMEOUT)).text)) }],
  ['mymemory', (lines) => pool(lines, 3, async (l) => { const r = await withTimeout(fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(l)}&langpair=ar|es`), MT_TIMEOUT); const d = await r.json(); const t = d?.responseData?.translatedText; if (!t || d.responseStatus !== 200) throw new Error('mymemory ' + d?.responseStatus); return t })],
]
export const mtProviderStats = {}
async function mtChunk(lines) {
  if (typeof global.i18nTranslator === 'function')                       // خطّاف مخصص: async (text, 'es') => string
    return Promise.all(lines.map((l) => withTimeout(Promise.resolve(global.i18nTranslator(l, 'es')), MT_TIMEOUT)))
  const errs = []
  for (const [id, run] of MT_PROVIDERS) {
    try { const out = await run(lines); if (out.length === lines.length && out.every((x) => typeof x === 'string' && x.trim())) { mtProviderStats[id] = (mtProviderStats[id] || 0) + 1; return out } throw new Error('رد ناقص') } catch (e) { errs.push(`${id}: ${String(e?.message || e).slice(0, 40)}`) }
  }
  throw new Error(errs.join(' | '))
}
function chunkify(items) {      // دفعات صغيرة (≤ 1400 حرف و30 سطراً) تعمل بالتوازي فتقصر زمن الانتظار
  const out = []; let cur = [], len = 0
  for (const n of items) { if (cur.length && (len + n.core.length > 1400 || cur.length >= 30)) { out.push(cur); cur = []; len = 0 } cur.push(n); len += n.core.length + 1 }
  if (cur.length) out.push(cur); return out
}
let saveTimer = null
function persistAuto() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => { flushAuto() }, 2500); saveTimer.unref?.()
}
export function flushAuto() {
  try { const f = path.join(LOCALES, 'es.auto.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(Object.fromEntries(auto), null, 1)); fs.renameSync(f + '.tmp', f) } catch {}
}
/** يبدأ ترجمة المفاتيح الناقصة. Promise لا يُرفض أبداً. */
function learn(needs) {
  const waits = []; const todo = []
  for (const n of needs.values()) pending.has(n.key) ? waits.push(pending.get(n.key)) : todo.push(n)
  for (const ch of chunkify(todo)) {
    const p = (async () => {
      try {
        const res = await mtChunk(ch.map((n) => n.core.replace(/\u0640/g, '')))
        mtFails = 0
        ch.forEach((n, i) => {
          const es = res[i]; const phs = [...n.core.matchAll(/\{(\d+)\}/g)].map((x) => x[1])
          const ok = es && String(es).trim() && phs.every((q) => new RegExp(`\\{\\s*${q}\\s*\\}`).test(es))      // نرفض ترجمة أضاعت المتغيرات
          if (ok) { auto.set(n.key, String(es).replace(/\{\s*(\d+)\s*\}/g, '{$1}').trim()); stats.mtOk++; if (auto.size > 8000) for (const k of auto.keys()) { auto.delete(k); if (auto.size <= 7500) break } } else negative.set(n.key, Date.now() + 10 * 60_000)
        })
        persistAuto()
      } catch (e) {
        stats.mtFail++; if (++mtFails >= 2) { mtDownUntil = Date.now() + 5 * 60_000; mtFails = 0 }
        ch.forEach((n) => negative.set(n.key, Date.now() + 2 * 60_000))
      } finally { ch.forEach((n) => pending.delete(n.key)) }
    })()
    ch.forEach((n) => pending.set(n.key, p)); waits.push(p)
  }
  return Promise.all(waits)
}

// ── ترجمة سطر واحد ─────────────────────────────────────────────────────────
function splitCore(t) {  // يفصل الزخرفة الأمامية/الخلفية عن النص العربي
  const first = t.search(AR); if (first < 0) return null
  let last = t.length - 1; while (last > first && !AR.test(t[last])) last--
  let start = first, end = last + 1
  let m
  while ((m = t.slice(end).match(/^\s*\{\d+\}/))) end += m[0].length          // متغيرات ملاصقة بعد النص تدخل في المفتاح
  while ((m = t.slice(0, start).match(/\{\d+\}\s*$/))) start -= m[0].length   // وقبله
  return { pre: t.slice(0, start), core: t.slice(start, end), post: t.slice(end) }
}
const memo = new Map()          // سطر مترجم بالكامل → نتيجته (القوائم تتكرر كثيراً فتصبح شبه مجانية)
function memoSet(k, v) { if (memo.size >= 4000) memo.delete(memo.keys().next().value); memo.set(k, v) }
function prepare(line, names) {
  const mk = names?.length ? line + '\u0001' + names.join('|') : line
  const m = memo.get(mk); if (m !== undefined) { stats.memoHits++; return { done: m } }
  const { t, vars } = protect(line, names)
  const parts = splitCore(t)
  if (!parts) { const d = restore(t, vars); memoSet(mk, d); return { done: d } }
  const key = normKey(parts.core)
  const hit = dict.get(key) ?? auto.get(key)
  if (hit !== undefined) { stats.dictHits++; const d = restore(parts.pre + hit + parts.post, vars); memoSet(mk, d); return { done: d } }
  return { need: { key, core: parts.core, pre: parts.pre, post: parts.post, vars, mk } }
}
const finish = (n, es) => restore(n.pre + es + n.post, n.vars)

/** يترجم مجموعة نصوص دفعة واحدة. يرجع Map(original → translated) */
export async function translateTexts(texts, names = []) {
  const out = new Map(); const needs = new Map(); const plan = []; const now = Date.now()
  for (const text of texts) {
    if (out.has(text)) continue
    if (!AR.test(text) && !text.includes(RAW_OPEN)) { out.set(text, text); continue }
    out.set(text, null)
    const rawVals = []; const t1 = text.includes(RAW_OPEN) ? text.replace(RAW_RE, (m, inner) => '\uE000' + (rawVals.push(inner) - 1) + '\uE001') : text
    const lines = t1.split('\n'); const slots = []
    for (const line of lines) {
      if (!AR.test(line)) { slots.push({ done: line }); continue }
      const p = prepare(line, names); slots.push(p)
      if (p.need) {
        const neg = negative.get(p.need.key)
        if ((neg && neg > now) || p.need.core.length > 300) { stats.mtSkipped++; continue }
        if (!needs.has(p.need.key)) needs.set(p.need.key, p.need)
      }
    }
    plan.push({ text, lines, slots, rawVals })
  }
  if (needs.size && mtAvailable()) {
    const t0 = Date.now(); const job = learn(needs)
    await raceBudget(job, budget())                      // ننتظر الميزانية فقط؛ الباقي يكمل في الخلفية
    if (Date.now() - t0 >= budget()) stats.late++
    if (process.env.I18N_DEBUG) console.log(`[i18n] ${needs.size} سطراً جديداً، انتظار ${Date.now() - t0}ms`, getStats())
  }
  for (const { text, lines, slots, rawVals } of plan) {
    const joined = slots.map((s, i) => {
      if (s.done !== undefined) return s.done
      const es = dict.get(s.need.key) ?? auto.get(s.need.key)
      if (es === undefined) return lines[i]              // لم تصل بعد → العربي هذه المرة، وإسباني في المرة القادمة
      const d = finish(s.need, es); memoSet(s.need.mk, d); return d
    }).join('\n')
    out.set(text, rawVals.length ? joined.replace(/\uE000(\d+)\uE001/g, (m, k) => rawVals[k]) : joined)
  }
  return out
}

/** تسخين الكاش مسبقاً (يستخدمه tools/i18n-build.mjs): يترجم الأسطر على دفعات بلا ميزانية. */
export async function warm(lines, { delay = 300, onProgress } = {}) {
  const needs = new Map()
  for (const line of lines) { if (!AR.test(line)) continue; const p = prepare(line, []); if (p.need && !needs.has(p.need.key)) needs.set(p.need.key, p.need) }
  const arr = [...needs.values()]; const chunks = chunkify(arr); let i = 0
  for (const ch of chunks) {
    mtDownUntil = 0; negative.clear()
    await learn(new Map(ch.map((n) => [n.key, n])))
    onProgress?.(++i, chunks.length); if (delay) await new Promise((r) => setTimeout(r, delay))
  }
  flushAuto(); return { total: arr.length, learned: arr.filter((n) => auto.has(n.key)).length }
}

// ── المشي على محتوى الرسالة ────────────────────────────────────────────────
const TEXT_KEYS = new Set(['text', 'caption', 'contentText', 'footerText', 'footer', 'displayText', 'title', 'description', 'body',
  'hydratedContentText', 'hydratedFooterText', 'hydratedTitleText', 'buttonText', 'subtitle', 'header', 'name', 'values', 'selectedDisplayText', 'conversation', 'label', 'sectionTitle', 'display_text'])
const ID_KEYS = new Set(['id', 'buttonId', 'rowId', 'selectedId', 'selectedButtonId', 'selectedRowId', 'copy_code_dummy'])
const SKIP_KEYS = new Set(['quoted', 'quotedMessage', 'forward', 'contextInfo_quoted', 'mentionedJid', 'jpegThumbnail', 'thumbnail', 'url', 'image', 'video', 'audio', 'document', 'sticker'])
const isPlain = (o) => Array.isArray(o) || Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null
const PFX = /^[.!#\/$]/
const mapId = (s) => { s = String(s); return PFX.test(s) && !s.endsWith(LANG_MARK) ? s + LANG_MARK : s }

function collect(node, acc, depth = 0, key = '') {
  if (!node || depth > 12) return
  if (typeof node === 'string') { if (TEXT_KEYS.has(key) && node.includes(RAW_OPEN)) { if (isWholeRaw(node)) acc.hasRaw = true; else acc.add(node) } else if (TEXT_KEYS.has(key) && AR.test(node)) acc.add(node); else if (ID_KEYS.has(key) && PFX.test(node)) acc.hasId = true; return }
  if (typeof node !== 'object' || Buffer.isBuffer(node) || ArrayBuffer.isView(node)) return
  if (Array.isArray(node)) { if (key === 'values' || TEXT_KEYS.has(key) || key === '') for (const x of node) collect(x, acc, depth + 1, key); else for (const x of node) collect(x, acc, depth + 1, key); return }
  for (const [k, v] of Object.entries(node)) {
    if (SKIP_KEYS.has(k)) continue
    if ((k === 'paramsJson' || k === 'buttonParamsJson') && typeof v === 'string') { try { collect(JSON.parse(v), acc, depth + 1) } catch {} ; continue }
    collect(v, acc, depth + 1, k)
  }
}
function rebuild(node, map, depth = 0, key = '') {
  if (!node || depth > 12) return node
  if (typeof node === 'string') {
    if (TEXT_KEYS.has(key) && isWholeRaw(node)) return node.slice(RAW_OPEN.length, node.length - RAW_CLOSE.length)
    if (TEXT_KEYS.has(key) && map.has(node)) return map.get(node)
    if (ID_KEYS.has(key) && PFX.test(node)) return mapId(node)
    return node
  }
  if (typeof node !== 'object' || Buffer.isBuffer(node) || ArrayBuffer.isView(node)) return node
  const plain = isPlain(node)
  const target = plain ? (Array.isArray(node) ? [] : {}) : node
  if (Array.isArray(node)) { node.forEach((x, i) => { target[i] = rebuild(x, map, depth + 1, key) }); return target }
  for (const [k, v] of Object.entries(node)) {
    if (SKIP_KEYS.has(k)) { if (plain) target[k] = v; continue }
    if ((k === 'paramsJson' || k === 'buttonParamsJson') && typeof v === 'string') {
      let nv = v; try { nv = JSON.stringify(rebuild(JSON.parse(v), map, depth + 1)) } catch {}
      target[k] = nv; continue
    }
    const nv = rebuild(v, map, depth + 1, k)
    if (plain || nv !== v) { try { target[k] = nv } catch {} }
  }
  return target
}

/** نقطة الدخول من sendMessage/relayMessage. تمرّ فوراً إن كانت اللغة عربية. */
export async function localizeContent(content) {
  const ctx = als.getStore()
  if (!ctx || ctx.lang !== 'es' || !content || typeof content !== 'object') return content
  try {
    const acc = new Set(); collect(content, acc)
    if (!acc.size && !acc.hasId && !acc.hasRaw) return content
    const map = acc.size ? await translateTexts([...acc], ctx.names || []) : new Map()
    return rebuild(content, map)
  } catch (e) { console.error('[i18n]', e?.message); return content }
}

/** ترجمة نص مباشرة (للاستخدام داخل البلجنات إن احتاج) */
export async function t(text, lang = als.getStore()?.lang) {
  if (lang !== 'es' || !hasArabic(text)) return text
  return (await translateTexts([text], als.getStore()?.names || [])).get(text) ?? text
}
export const runWithLang = (lang, fn, extra = {}) => als.run({ lang, ...extra }, fn)
export const currentLang = () => als.getStore()?.lang || 'ar'
export const _internals = { dict: () => dict, auto: () => auto, arToEsCmd: () => arToEsCmd, esToArCmd: () => esToArCmd }

// تجهيز تلقائي هادئ (مرة واحدة): بعد دقيقة من الإقلاع إن كان الكاش شبه فارغ. تعطيله: I18N_AUTOWARM=0
if (process.env.I18N_AUTOWARM !== '0' && forcedBotLang() !== 'ar' && process.env.I18N_MT !== '0' && /main\.js$/.test(process.argv[1] || '')) {   // العملية الرئيسية فقط
  const t = setTimeout(async () => {
    if (auto.size > 1000) return
    try { const w = await import('./i18n-warm.js'); const r = await w.warmAll({ delay: 1500 }); console.log(`[i18n] تجهيز الترجمة تم: ${r.learned}/${r.total} في ${r.secs}s`) } catch (e) { console.log('[i18n] تعذر التجهيز التلقائي:', e.message) }
  }, 60_000); t.unref?.()
}
