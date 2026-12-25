// طبقة الذكاء الاصطناعي الموحّدة: عدة مزودين بالترتيب مع سقوط تلقائي عند الفشل.
// المزودون المعتمدون (الأحدث من قوائم GitHub: cheahjs/free-llm-api-resources و awesome-free-llm-apis):
//   مفتاح مطلوب (مجاني): GROQ_API_KEY · CEREBRAS_API_KEY · OPENROUTER_API_KEY · GEMINI_API_KEY · POLLINATIONS_API_KEY · AI_API_KEY (+AI_BASE_URL) لأي خدمة OpenAI-متوافقة
//   بلا مفتاح: Pollinations (text.pollinations.ai) · LLM7 (api.llm7.io) · Copilot (websocket) · aemt (قديم)
// المزود الذي يفشل يُوضع في «استراحة» متصاعدة فلا يُنتظر في الطلبات التالية، والناجح يُجرَّب أولاً.
import { detectKind } from './media-kind.js'

const DEF = {
  groq: { base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  cerebras: { base: 'https://api.cerebras.ai/v1', model: 'llama-3.3-70b' },
  openrouter: { base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-oss-20b:free' },
  gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-flash-latest' },
  pollinationsKey: { base: 'https://gen.pollinations.ai/v1', model: 'openai' },
  pollinationsFree: { base: 'https://text.pollinations.ai/openai', model: 'openai' },
  llm7: { base: 'https://api.llm7.io/v1', model: 'gpt-4o-mini' },
}
const UP = (id) => id.toUpperCase()

/** قائمة المزودين المتاحة بحسب ما هو مضبوط في env */
export function listProviders(env = process.env) {
  const P = []
  const oa = (id, base, model, key, label) => P.push({ id, label: label || id, kind: 'openai', base, model, key })
  if (env.AI_API_KEY && env.AI_BASE_URL) oa('custom', env.AI_BASE_URL.replace(/\/+$/, ''), env.AI_MODEL || 'gpt-4o-mini', env.AI_API_KEY, 'مخصص')
  for (const id of ['groq', 'cerebras', 'openrouter', 'gemini']) if (env[`${UP(id)}_API_KEY`]) oa(id, DEF[id].base, env[`${UP(id)}_MODEL`] || DEF[id].model, env[`${UP(id)}_API_KEY`])
  if (env.POLLINATIONS_API_KEY) oa('pollinations-key', DEF.pollinationsKey.base, env.POLLINATIONS_MODEL || DEF.pollinationsKey.model, env.POLLINATIONS_API_KEY, 'pollinations (مفتاح)')
  oa('pollinations', DEF.pollinationsFree.base, env.POLLINATIONS_MODEL || DEF.pollinationsFree.model, '', 'pollinations')
  P.push({ id: 'pollinations-get', label: 'pollinations (GET)', kind: 'pollinations-get' })
  oa('llm7', DEF.llm7.base, env.LLM7_MODEL || DEF.llm7.model, env.LLM7_API_KEY || 'unused', 'llm7')
  P.push({ id: 'copilot', label: 'copilot', kind: 'copilot' })
  P.push({ id: 'aemt', label: 'aemt (قديم)', kind: 'aemt' })
  const order = String(env.AI_PROVIDERS || '').split(',').map((s) => s.trim()).filter(Boolean)
  return order.length ? order.map((id) => P.find((p) => p.id === id)).filter(Boolean) : P
}

// ── صحة المزودين (استراحة متصاعدة عند الفشل) ──
const health = new Map()
const hs = (id) => { let h = health.get(id); if (!h) { h = { fails: 0, until: 0, lastOk: 0, ms: 0, err: '' }; health.set(id, h) } return h }
export const providerHealth = () => Object.fromEntries([...health].map(([k, v]) => [k, { ...v }]))
export const resetHealth = () => health.clear()

const withTimeout = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(new Error(`timeout ${what || ''}`)), ms) })]).finally(() => clearTimeout(t)) }

/** ينظّف إعلانات/تذييلات المزودين المجانية */
export function cleanAnswer(t) {
  let s = String(t || '').replace(/\r/g, '').trim()
  s = s.replace(/\n*[-–—*_\s]*(\*{0,2}\s*)?(support|powered by|sponsor)[^\n]*pollinations[^\n]*$/gi, '').replace(/\n*[^\n]*pollinations\.ai[^\n]*$/gi, '')
  return s.trim()
}

async function callOpenAI(p, messages, { fetchImpl, timeoutMs }) {
  const r = await withTimeout(fetchImpl(`${p.base}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(p.key ? { Authorization: `Bearer ${p.key}` } : {}) }, body: JSON.stringify({ model: p.model, messages, max_tokens: 1200, temperature: 0.7 }) }), timeoutMs, p.id)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const j = await r.json(); const t = j?.choices?.[0]?.message?.content
  if (!t || !String(t).trim()) throw new Error('رد فارغ'); return String(t)
}
async function callGet(p, messages, { fetchImpl, timeoutMs }) {
  const sys = messages.find((m) => m.role === 'system')?.content || ''; const user = messages.filter((m) => m.role !== 'system').map((m) => m.content).join('\n')
  const r = await withTimeout(fetchImpl(`https://text.pollinations.ai/${encodeURIComponent(user)}?model=openai&system=${encodeURIComponent(sys)}`), timeoutMs, p.id)
  if (!r.ok) throw new Error(`HTTP ${r.status}`); const t = await r.text(); if (!t.trim()) throw new Error('رد فارغ'); return t
}
async function callAemt(p, messages, { fetchImpl, timeoutMs }) {
  const user = messages.filter((m) => m.role === 'user').map((m) => m.content).join('\n')
  const r = await withTimeout(fetchImpl(`https://aemt.me/gemini?text=${encodeURIComponent(user)}`), timeoutMs, p.id)
  if (!r.ok) throw new Error(`HTTP ${r.status}`); const j = await r.json(); if (!j?.result) throw new Error('رد فارغ'); return String(j.result)
}
async function callCopilot(p, messages, { timeoutMs, mode = 'chat', wsImpl }) {
  const user = messages.filter((m) => m.role === 'user').map((m) => m.content).join('\n')
  const WebSocket = wsImpl || (await import('ws')).default; const headers = { origin: 'https://copilot.microsoft.com', 'user-agent': 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36' }
  const axios = (await import('axios')).default
  const { data } = await withTimeout(axios.post('https://copilot.microsoft.com/c/api/conversations', null, { headers }), timeoutMs, 'copilot')
  return withTimeout(new Promise((resolve, reject) => {
    const ws = new WebSocket('wss://copilot.microsoft.com/c/api/chat?api-version=2&features=-,ncedge,edgepagecontext&setflight=-,ncedge,edgepagecontext&ncedge=1', { headers }); let out = ''
    ws.on('open', () => ws.send(JSON.stringify({ event: 'send', mode, conversationId: data.id, content: [{ type: 'text', text: user }], context: {} })))
    ws.on('message', (c) => { try { const j = JSON.parse(c.toString()); if (j.event === 'appendText') out += j.text || ''; if (j.event === 'done') { resolve(out); ws.close() } if (j.event === 'error') { reject(new Error(j.message)); ws.close() } } catch (e) { reject(e) } })
    ws.on('error', reject)
  }), timeoutMs * 2, 'copilot-ws')
}
const CALL = { openai: callOpenAI, 'pollinations-get': callGet, aemt: callAemt, copilot: callCopilot }

/**
 * يسأل الذكاء الاصطناعي. يرجع { text, provider }. يرمي خطأ بتفاصيل كل مزود فشل إن فشلوا كلهم.
 * @param opts.lang  'es' | 'ar' | undefined  لغة الرد المطلوبة
 * @param opts.mode  لمزود copilot: chat | reasoning | smart
 * @param opts.only  قائمة معرّفات مزودين لحصر المحاولة (للاختبار)
 */
export async function askAI(prompt, { system, lang, mode, only, env = process.env, fetchImpl = globalThis.fetch, timeoutMs = 14000, wsImpl, history = [] } = {}) {
  const sys = system || `You are Yuta, a smart and friendly assistant inside a WhatsApp bot. ${lang === 'es' ? 'Always answer in Spanish.' : lang === 'ar' ? 'Always answer in Arabic.' : 'Answer in the same language as the user message (Arabic or Spanish); if unclear use Arabic.'} Be clear and reasonably concise.`
  const messages = [{ role: 'system', content: sys }, ...history, { role: 'user', content: String(prompt) }]
  const now = Date.now(); const errors = []
  let list = listProviders(env); if (only) list = list.filter((p) => only.includes(p.id))
  // الناجح مؤخراً أولاً، ثم الباقي بترتيبه، والموضوعون في استراحة آخراً (لا نتجاوزهم كلياً إن لم يبقَ غيرهم)
  const ready = list.filter((p) => hs(p.id).until <= now).sort((a, b) => (hs(b.id).lastOk > hs(a.id).lastOk ? 1 : hs(b.id).lastOk < hs(a.id).lastOk ? -1 : 0))
  const resting = list.filter((p) => hs(p.id).until > now)
  for (const p of [...ready, ...(ready.length ? [] : resting)]) {
    const h = hs(p.id); const t0 = Date.now()
    try {
      const text = cleanAnswer(await CALL[p.kind](p, messages, { fetchImpl, timeoutMs, mode, wsImpl }))
      if (!text) throw new Error('رد فارغ')
      h.fails = 0; h.until = 0; h.lastOk = Date.now(); h.ms = Date.now() - t0; h.err = ''
      return { text, provider: p.id }
    } catch (e) {
      h.fails++; h.err = String(e?.message || e).slice(0, 80); h.until = Date.now() + Math.min(15 * 60_000, 30_000 * 2 ** Math.min(h.fails, 5))
      errors.push(`${p.id}: ${h.err}`)
    }
  }
  const err = new Error(errors.length ? errors.join(' | ') : 'لا يوجد مزود ذكاء اصطناعي متاح'); err.providers = errors; throw err
}

/** فحص حيّ لكل مزود (يستعمله .فحص ذكاء): ينفّذ طلباً صغيراً على كل واحد ويرجع النتائج */
export async function testProviders({ env = process.env, fetchImpl = globalThis.fetch, wsImpl } = {}) {
  const out = []
  for (const p of listProviders(env)) {
    const t0 = Date.now()
    try { const r = await CALL[p.kind](p, [{ role: 'user', content: 'Reply with the single word: ok' }], { fetchImpl, timeoutMs: 12000, wsImpl }); out.push({ id: p.id, ok: !!String(r).trim(), ms: Date.now() - t0 }) } catch (e) { out.push({ id: p.id, ok: false, ms: Date.now() - t0, err: String(e?.message || e).slice(0, 60) }) }
  }
  return out
}

// ───────── توليد الصور ─────────
const looksImage = (b) => Buffer.isBuffer(b) && detectKind(b).kind === 'image'
/** يرجع { buffer, provider }. المزودون: HF (HF_TOKEN) ← pollinations (مفتاح) ← pollinations مجاني ← خدمة قديمة (TYSON_API_PASSWORD) */
export async function imagine(prompt, { env = process.env, fetchImpl = globalThis.fetch, timeoutMs = 45000, size = 1024 } = {}) {
  const enc = encodeURIComponent(prompt); const seed = Math.floor(Math.random() * 1e9)
  const jobs = []
  if (env.HF_TOKEN) jobs.push(['huggingface', () => fetchImpl(`https://router.huggingface.co/hf-inference/models/${env.HF_IMAGE_MODEL || 'black-forest-labs/FLUX.1-schnell'}`, { method: 'POST', headers: { Authorization: `Bearer ${env.HF_TOKEN}`, 'Content-Type': 'application/json', Accept: 'image/png' }, body: JSON.stringify({ inputs: prompt }) })])
  if (env.POLLINATIONS_API_KEY) jobs.push(['pollinations-key', () => fetchImpl(`https://gen.pollinations.ai/image/${enc}?width=${size}&height=${size}&nologo=true&seed=${seed}&key=${encodeURIComponent(env.POLLINATIONS_API_KEY)}`)])
  jobs.push(['pollinations', () => fetchImpl(`https://image.pollinations.ai/prompt/${enc}?width=${size}&height=${size}&nologo=true&model=flux&seed=${seed}`)])
  if (env.TYSON_API_PASSWORD) jobs.push(['tyson', async () => { const r = await fetchImpl(`https://api-tyson-md.vercel.app/api/ai/imagine?prompt=${enc}&model=img&password=${encodeURIComponent(env.TYSON_API_PASSWORD)}`); const j = await r.json(); const u = j?.url || j?.result || j?.data?.url; if (!u) throw new Error('بلا رابط'); return fetchImpl(u) }])
  const errors = []
  for (const [id, run] of jobs) {
    try { const r = await withTimeout(run(), timeoutMs, id); if (!r.ok) throw new Error(`HTTP ${r.status}`); const buf = Buffer.from(await r.arrayBuffer()); if (!looksImage(buf)) throw new Error('الرد ليس صورة'); return { buffer: buf, provider: id } } catch (e) { errors.push(`${id}: ${String(e?.message || e).slice(0, 60)}`) }
  }
  const err = new Error(errors.join(' | ')); err.providers = errors; throw err
}
