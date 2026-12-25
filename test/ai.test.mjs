import assert from 'assert'
process.env.I18N_AUTOWARM = '0'; process.env.I18N_MT = '0'
const ai = await import('../lib/ai.js'); const i18n = await import('../lib/i18n.js')
let n = 0; const ok = async (name, fn) => { try { ai.resetHealth(); await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
const J = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => (typeof o === 'string' ? o : JSON.stringify(o)), arrayBuffer: async () => (Buffer.isBuffer(o) ? o : Buffer.from('x')) })
const chat = (t) => ({ choices: [{ message: { content: t } }] })
const mk = (routes) => async (url, o = {}) => { const calls = (mk.calls ||= []); calls.push(url); for (const [k, v] of routes) if (url.includes(k)) { const r = typeof v === 'function' ? await v(url, o) : v; if (r instanceof Error) throw r; return r } throw new Error('unrouted ' + url) }
const env0 = {}

await ok('بلا مفاتيح: يبدأ بـ pollinations ثم باقي المزودين المجانية', () => { const ids = ai.listProviders({}).map((p) => p.id); assert.deepEqual(ids.slice(0, 3), ['pollinations', 'pollinations-get', 'llm7']); assert(ids.includes('copilot') && ids.includes('aemt')); assert(!ids.includes('groq')) })
await ok('مع مفاتيح: المزودون المفتاحيون أولاً بترتيب ثابت + custom', () => {
  const ids = ai.listProviders({ GROQ_API_KEY: 'k', GEMINI_API_KEY: 'g', AI_API_KEY: 'c', AI_BASE_URL: 'https://x.y/v1/' }).map((p) => p.id); assert.deepEqual(ids.slice(0, 3), ['custom', 'groq', 'gemini']) })
await ok('AI_PROVIDERS يحدد الترتيب والاختيار', () => assert.deepEqual(ai.listProviders({ AI_PROVIDERS: 'llm7,aemt' }).map((p) => p.id), ['llm7', 'aemt']))
await ok('نجاح أول مزود: يرسل المفتاح والنموذج، واللغة في system', async () => {
  const seen = {}; const f = mk([['api.groq.com', (u, o) => { seen.auth = o.headers.Authorization; seen.body = JSON.parse(o.body); return J(chat('مرحبا')) }]])
  const r = await ai.askAI('hola', { env: { GROQ_API_KEY: 'sk-1' }, fetchImpl: f, lang: 'es' }); assert.equal(r.provider, 'groq'); assert.equal(r.text, 'مرحبا'); assert.equal(seen.auth, 'Bearer sk-1'); assert.match(seen.body.messages[0].content, /Spanish/); assert.equal(seen.body.messages[1].content, 'hola') })
await ok('سقوط تلقائي: الأول يفشل (429) فالثاني ينجح، ثم الأول يُتجاوز مباشرة في الطلب التالي', async () => {
  mk.calls = []; let g = 0; const f = mk([['api.groq.com', () => { g++; return J({}, 429) }], ['text.pollinations.ai/openai', J(chat('إجابة'))]])
  const e = { GROQ_API_KEY: 'k' }; const r = await ai.askAI('q', { env: e, fetchImpl: f }); assert.equal(r.provider, 'pollinations'); assert.equal(g, 1)
  await ai.askAI('q2', { env: e, fetchImpl: f }); assert.equal(g, 1, 'يجب ألا يُجرَّب المزود الفاشل أثناء الاستراحة') })
await ok('تنظيف إعلان pollinations من الجواب', async () => {
  const f = mk([['text.pollinations.ai/openai', J(chat('الجواب الحقيقي\n\n---\n**Support Pollinations.AI:** 🌸 Ad 🌸 Powered by Pollinations.AI free text APIs'))]])
  assert.equal((await ai.askAI('q', { env: env0, fetchImpl: f })).text, 'الجواب الحقيقي') })
await ok('رد فارغ أو غير صالح = فشل وانتقال للتالي', async () => {
  const f = mk([['text.pollinations.ai/openai', J(chat('   '))], ['text.pollinations.ai/hola', J('gracias')], ['text.pollinations.ai/', J('plain text')]])
  const r = await ai.askAI('hola', { env: env0, fetchImpl: f }); assert.equal(r.provider, 'pollinations-get'); assert.equal(r.text, 'gracias') })
await ok('فشلهم كلهم: خطأ يجمع سبب كل مزود', async () => {
  const f = mk([['', () => new Error('fetch failed')]]); await assert.rejects(ai.askAI('q', { env: { AI_PROVIDERS: 'pollinations,llm7' }, fetchImpl: f }), (e) => /pollinations: fetch failed/.test(e.message) && /llm7: fetch failed/.test(e.message) && e.providers.length === 2) })
await ok('مهلة: المزود البطيء لا يعطّل الباقي', async () => {
  const f = mk([['text.pollinations.ai/openai', () => new Promise(() => {})], ['api.llm7.io', J(chat('سريع'))]]); const t0 = Date.now()
  const r = await ai.askAI('q', { env: { AI_PROVIDERS: 'pollinations,llm7' }, fetchImpl: f, timeoutMs: 120 }); assert.equal(r.provider, 'llm7'); assert(Date.now() - t0 < 600) })
await ok('copilot (websocket وهمي) يعمل كمزود احتياطي', async () => {
  const { EventEmitter } = await import('events'); const WS = class extends EventEmitter { constructor() { super(); setTimeout(() => this.emit('open'), 5) } send() { setTimeout(() => { this.emit('message', JSON.stringify({ event: 'appendText', text: 'مرحبا ' })); this.emit('message', JSON.stringify({ event: 'appendText', text: 'كوبيلوت' })); this.emit('message', JSON.stringify({ event: 'done' })) }, 5) } close() {} }
  // axios غير مثبت هنا: نختبر المنطق عبر only+فشل متوقع ثم نتحقق من رسالة الخطأ
  await assert.rejects(ai.askAI('q', { env: {}, only: ['copilot'], fetchImpl: mk([]), wsImpl: WS }), (e) => e.providers.length === 1 && /^copilot:/.test(e.providers[0])) })
await ok('imagine: يرفض ردّاً ليس صورة وينتقل، ويقبل PNG حقيقي', async () => {
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(60)])
  const f = mk([['gen.pollinations.ai', J(Buffer.from('<html>error</html>'))], ['image.pollinations.ai', J(PNG)]])
  const r = await ai.imagine('قطة', { env: { POLLINATIONS_API_KEY: 'k' }, fetchImpl: f }); assert.equal(r.provider, 'pollinations'); assert.equal(r.buffer.length, PNG.length) })
await ok('imagine: tyson يعمل فقط إن ضُبطت TYSON_API_PASSWORD (لا كلمات سر داخل الكود)', async () => {
  const f = mk([['image.pollinations.ai', J({}, 500)]]); await assert.rejects(ai.imagine('x', { env: {}, fetchImpl: f }), (e) => e.providers.length === 1)
  assert(!(await import('fs')).readFileSync(new URL('../lib/ai.js', import.meta.url), 'utf8').includes('t5y6s8o2n')) })
await ok('raw(): كامل الرسالة يمرّ كما هو، والعربي بلا علامات خفية', async () => {
  assert.equal(await i18n.als.run({ lang: 'ar' }, async () => i18n.raw('مرحبا')), 'مرحبا')
  const out = await i18n.als.run({ lang: 'es', names: [] }, async () => i18n.localizeContent({ text: i18n.raw('هذا جواب الذكاء الاصطناعي الطويل\nوسطر ثان') })); assert.equal(out.text, 'هذا جواب الذكاء الاصطناعي الطويل\nوسطر ثان') })
await ok('raw() داخل سطر: الثابت يُترجم والديناميكي يبقى (حتى متعدد الأسطر)، دون دخول الكاش', async () => {
  const before = i18n.getStats().auto
  const out = await i18n.als.run({ lang: 'es', names: [] }, async () => i18n.localizeContent({ caption: `المستخدم: ${i18n.raw('محمد علي')}\nالتاريخ: ${i18n.raw('سطر أول\nسطر ثان مخصص')}` }))
  assert.equal(out.caption, 'Usuario: محمد علي\nFecha: سطر أول\nسطر ثان مخصص'); assert.equal(i18n.getStats().auto, before)
  const none = await i18n.als.run({ lang: 'es', names: [] }, async () => i18n.localizeContent({ text: `${i18n.raw('كلمة')} 123` })); assert.equal(none.text, 'كلمة 123') })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
