// الفحص الذاتي للبوت + تقارير الأعطال للمطور في الخاص فقط.
//  • أي أمر يفشل أثناء التشغيل: المستخدم يرى رسالة قصيرة هادئة، والمطور يصله تقرير مفصل (مرة لكل خطأ مميز كل 30 دقيقة، وبحد أقصى 8 في الساعة).
//  • عند الإقلاع: يفحص كل البلجنات ولا يرسل شيئاً إلا إن وجد مشكلة.
import path from 'path'
import { fileURLToPath } from 'url'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

export const failures = new Map()        // مفتاح → { plugin, command, message, count, first, last, where }
const sentAt = new Map()                 // مفتاح → وقت آخر إرسال
const hourly = []                        // أوقات التقارير المرسلة
const userNotified = new Map()           // chat → وقت آخر رسالة اعتذار للمستخدم
const WINDOW = 30 * 60_000, HOURLY_CAP = 8

export const accepts = (plugin, c) => {
  const cmd = plugin?.command
  if (cmd instanceof RegExp) return cmd.test(c)
  if (Array.isArray(cmd)) return cmd.some((x) => (x instanceof RegExp ? x.test(c) : x === c))
  return typeof cmd === 'string' ? cmd === c : false
}
const stringCommands = (p) => (typeof p?.command === 'string' ? [p.command] : Array.isArray(p?.command) ? p.command.filter((x) => typeof x === 'string') : [])

/** تلميح تشخيصي من نص الخطأ */
export function hintFor(err) {
  const msg = String(err?.message || err || '')
  let m
  if (/ENOSPC/.test(msg)) return 'امتلأت مساحة التخزين على السيرفر'
  if (/ffmpeg|ffprobe/i.test(msg) && /ENOENT|not found|spawn/i.test(msg)) return 'أداة ffmpeg غير مثبتة أو غير موجودة في PATH'
  if ((m = msg.match(/ENOENT[^']*'([^']+)'/))) return `ملف أو مجلد مفقود: ${m[1]}`
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|timeout|aborted/i.test(msg)) return 'تعذر الوصول إلى خدمة خارجية (متوقفة أو محجوبة أو بطيئة)'
  if (/\b(401|403)\b|unauthori[sz]ed|forbidden|invalid api key|api key/i.test(msg)) return 'الخدمة الخارجية رفضت الطلب (مفتاح أو صلاحية)'
  if (/\b429\b|rate.?limit|too many requests/i.test(msg)) return 'تجاوز حد طلبات خدمة خارجية'
  if ((m = msg.match(/Cannot read propert(?:y|ies) of (?:undefined|null) \(reading '([^']+)'\)/))) return `قيمة ناقصة «${m[1]}» (غالباً رد غير متوقع من خدمة خارجية أو وسيط لم يُرسَل)`
  if (/is not a function|is not defined|is not iterable/i.test(msg)) return 'خطأ برمجي: دالة أو متغير غير معرّف'
  if (/JSON|Unexpected token/i.test(msg)) return 'الخدمة أعادت رداً غير صالح (ليس JSON)'
  return null
}
/** أول إطار من المشروع في الـ stack: plugins/x.js:10:14 */
export function whereFrom(err) {
  const lines = String(err?.stack || '').split('\n')
  for (const l of lines) { const m = l.match(/\(?(?:file:\/\/)?([^()\s]+?\.(?:js|mjs)):(\d+):(\d+)\)?$/); if (m && !m[1].includes('node_modules') && !m[1].startsWith('node:')) { const rel = path.relative(ROOT, m[1].replace(/^\/\//, '/')); return `${rel.startsWith('..') ? m[1] : rel}:${m[2]}` } }
  return null
}
const ownerJid = () => { const o = (global.owner || [])[0]; const n = String(Array.isArray(o) ? o[0] : o || '').replace(/\D/g, ''); return n ? n + '@s.whatsapp.net' : null }

/** يسجّل فشلاً ويرجع { info, shouldReport } */
export function recordFailure({ plugin, command, error, text, sender, chat, isGroup }) {
  const msg = String(error?.message || error).slice(0, 200)
  const key = `${plugin}|${error?.name || 'Error'}:${msg.slice(0, 80)}`
  const now = Date.now(); let f = failures.get(key)
  if (!f) { f = { key, plugin, command, message: msg, name: error?.name || 'Error', count: 0, first: now, last: now, where: whereFrom(error), hint: hintFor(error) }; failures.set(key, f); if (failures.size > 200) failures.delete(failures.keys().next().value) }
  f.count++; f.last = now
  const info = { ...f, text: String(text || '').slice(0, 80), sender: String(sender || '').split('@')[0], chat, isGroup }
  const last = sentAt.get(key) || 0
  while (hourly.length && now - hourly[0] > 3600_000) hourly.shift()
  const shouldReport = now - last > WINDOW && hourly.length < HOURLY_CAP
  return { info, shouldReport }
}
export function formatReport(i, since = null) {
  const t = (d) => new Date(d).toLocaleString('ar-EG', { hour12: false })
  let s = `〘 ⚠️ 〙 *تقرير عطل في أمر*\n\n📦 البلجن: ${i.plugin}\n⌨️ الأمر: .${i.command}${i.text ? `\n📝 النص: ${i.text}` : ''}\n💥 الخطأ: ${i.name}: ${i.message}`
  if (i.where) s += `\n📍 الموضع: ${i.where}`
  if (i.hint) s += `\n💡 التشخيص: ${i.hint}`
  s += `\n👤 المستخدم: +${i.sender || '؟'}\n💬 المكان: ${i.isGroup ? 'قروب' : 'خاص'}`
  s += `\n🔁 التكرار: ×${i.count}${since ? ` منذ ${t(since)}` : ''}\n🕒 ${t(i.last)}`
  return s
}
/** يرسل التقرير للمطور في الخاص فقط (لا يُرسل أبداً إلى القروب) */
export async function reportToOwner(conn, info) {
  const jid = ownerJid(); if (!jid || !conn) return false
  const f = failures.get(info.key); const now = Date.now()
  try {
    await conn.sendMessage(jid, { text: formatReport(info, f?.first) })
    sentAt.set(info.key, now); hourly.push(now); return true
  } catch (e) { console.error('[health] تعذر إرسال التقرير:', e?.message); return false }
}
/** يستدعيه handler عند فشل أمر. يرد على المستخدم بهدوء ويبلغ المطور. */
export async function handleCommandFailure({ conn, m, plugin, command, error }) {
  // throw "نص": اصطلاح البلجنات لرسائل المستخدم المقصودة (لا صلاحية، مثال الاستخدام…). تُرسل له كما هي ولا تُعدّ عطلاً ولا يُبلَّغ بها المطور
  if (typeof error === 'string') { try { await m.reply(error) } catch {} return }
  console.error(`[خطأ] .${command} — ${plugin}: ${error?.message || error} @ ${whereFrom(error) || '؟'}`); if (process.env.DEBUG) console.error(error)
  const { info, shouldReport } = recordFailure({ plugin, command, error, text: m.text, sender: m.sender, chat: m.chat, isGroup: m.isGroup })
  const now = Date.now()
  if (now - (userNotified.get(m.chat) || 0) > 20_000) {                        // لا نزعج القروب بأكثر من رسالة كل 20 ثانية
    userNotified.set(m.chat, now); if (userNotified.size > 500) userNotified.delete(userNotified.keys().next().value)
    try { await m.reply('〘 ❗ 〙 تعذر تنفيذ الأمر حالياً، وتم إبلاغ المطور تلقائياً') } catch {}
  }
  if (shouldReport) await reportToOwner(global.conn || conn, info)
}

/** للبلجنات التي تعتذر للمستخدم برسالتها الخاصة: تبلّغ المطور فقط */
export async function reportError({ conn, m, plugin, command, error }) {
  console.error(`[خطأ] .${command} — ${plugin}: ${error?.message || error} @ ${whereFrom(error) || '؟'}`)
  const { info, shouldReport } = recordFailure({ plugin, command, error, text: m?.text, sender: m?.sender, chat: m?.chat, isGroup: m?.isGroup })
  if (shouldReport) await reportToOwner(global.conn || conn, info)
}

/** فشل في all/before: يُسجَّل ويُبلَّغ به المطور دون رسالة للمستخدم، ولا يوقف معالجة باقي الرسالة */
export async function handleHookFailure({ conn, m, plugin, hook, error }) {
  console.error(`[خطأ] ${hook} — ${plugin}: ${error?.message || error} @ ${whereFrom(error) || '؟'}`); if (process.env.DEBUG) console.error(error)
  const { info, shouldReport } = recordFailure({ plugin, command: `(${hook})`, error, text: m?.text, sender: m?.sender, chat: m?.chat, isGroup: m?.isGroup })
  if (shouldReport) await reportToOwner(global.conn || conn, info)
}

// ───── فحص هيكل البلجنات ─────
export function analyzePlugins(plugins, loadErrors = {}) {
  const problems = []; const names = Object.keys(plugins)
  for (const [f, e] of Object.entries(loadErrors)) problems.push({ file: f, msg: `فشل التحميل: ${String(e).slice(0, 120)}` })
  for (const f of names) {
    const p = plugins[f]
    if (typeof p !== 'function') { if (typeof p?.all !== 'function' && typeof p?.before !== 'function') problems.push({ file: f, msg: 'ليس دالة ولا يحتوي all/before' }); continue }
    const c = p.command
    const hasHook = typeof p.before === 'function' || typeof p.all === 'function'
    if (c === undefined || c === null) { if (!hasHook && !f.startsWith('_')) problems.push({ file: f, msg: 'لا يحتوي handler.command ولا before/all' }); continue }
    const ok = c instanceof RegExp || typeof c === 'string' || (Array.isArray(c) && c.length && c.every((x) => typeof x === 'string' || x instanceof RegExp))
    if (!ok) problems.push({ file: f, msg: 'handler.command بصيغة غير صالحة' })
  }
  // أوامر مكررة: البلجن الأقدم ترتيباً يستجيب والأحدث لا يعمل أبداً (break بعد أول أمر)
  const dead = []
  names.forEach((f, i) => {
    const p = plugins[f]; if (typeof p !== 'function' || p.disabled || p.customPrefix) return
    const strs = stringCommands(p); if (!strs.length) return
    const shadow = new Map()
    for (const c of strs) { const w = names.slice(0, i).find((g) => typeof plugins[g] === 'function' && !plugins[g].disabled && !plugins[g].customPrefix && accepts(plugins[g], c)); if (w) shadow.set(c, w) }
    if (shadow.size === strs.length) dead.push({ file: f, by: [...new Set(shadow.values())], cmds: strs })
  })
  return { problems, dead }
}
export function formatStartup({ problems, dead }, extra = []) {
  let s = '〘 🩺 〙 *فحص البوت عند التشغيل*\n'
  if (problems.length) s += `\n❗ مشاكل (${problems.length}):\n${problems.slice(0, 15).map((p) => `• ${p.file}: ${p.msg}`).join('\n')}`
  if (dead.length) s += `\n\n♻️ بلجنات لا تعمل أبداً لأن أوامرها مكررة (${dead.length}):\n${dead.slice(0, 10).map((d) => `• ${d.file} ← يغلبها ${d.by.join(' , ')}`).join('\n')}`
  if (extra.length) s += `\n\n⚠️ ${extra.join('\n⚠️ ')}`
  return s
}
let startupDone = false
export async function runStartupCheck(conn) {
  if (startupDone) return null; startupDone = true
  const r = analyzePlugins(global.plugins || {}, global.pluginLoadErrors || {})
  const extra = []
  if (global.support && !global.support.ffmpeg) extra.push('ffmpeg غير مثبت: أوامر الصوت والفيديو والملصقات المتحركة لن تعمل')
  const bad = r.problems.length || r.dead.length || extra.length
  console.log(`[فحص] بلجنات: ${Object.keys(global.plugins || {}).length} | مشاكل: ${r.problems.length} | معطّلة بالتكرار: ${r.dead.length}`)
  if (bad) { const jid = ownerJid(); if (jid && conn) { try { await conn.sendMessage(jid, { text: formatStartup(r, extra) }) } catch {} } }
  return r
}
export const failureSummary = (n = 5) => [...failures.values()].sort((a, b) => b.last - a.last).slice(0, n)
