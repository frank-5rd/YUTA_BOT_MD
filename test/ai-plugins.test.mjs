// تشغيل فعلي لبلجنات الذكاء الاصطناعي بـ m/conn وهميين وبشبكة وهمية
import assert from 'assert'
process.env.I18N_AUTOWARM = '0'; process.env.I18N_MT = '0'
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(60)])
const J = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o), arrayBuffer: async () => (Buffer.isBuffer(o) ? o : Buffer.from('x')) })
globalThis.fetch = async (url, o = {}) => {
  if (url.includes('translate.googleapis.com')) return J([[['a cyberpunk cat', 'قطة']]])
  if (url.includes('text.pollinations.ai/openai')) return J({ choices: [{ message: { content: 'الفضاء هو كل ما يوجد خارج الغلاف الجوي' } }] })
  if (url.includes('image.pollinations.ai')) return J(PNG)
  if (url.includes('files.catbox.moe')) return J(Buffer.from('thumb'))
  throw new Error('unrouted ' + url)
}
global.fake = {}
const i18n = await import('../lib/i18n.js'); const ai = await import('../lib/ai.js')
const mkM = (lang = 'ar') => { const sent = [], replies = []; return { sent, replies, lang, m: { chat: 'c@s.whatsapp.net', lang, reply: async (t) => replies.push(t) }, conn: { sendMessage: async (c, content, o) => sent.push(content), reply: async (c, t) => replies.push(t), sendPresenceUpdate() {} } } }
let n = 0; const ok = async (name, fn) => { try { ai.resetHealth(); await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.stack?.split('\n').slice(0, 3).join(' | ')); process.exitCode = 1 } }
const run = (lang, fn) => i18n.als.run({ lang, names: [] }, fn)

await ok('.ذكاء: يرد بنص الذكاء الاصطناعي (عربي)', async () => { const h = (await import('../plugins/ai-bard.js')).default; const t = mkM('ar'); await run('ar', () => h(t.m, { conn: t.conn, text: 'ما هو الفضاء؟', usedPrefix: '.', command: 'ذكاء' })); assert.match(t.replies[0], /الفضاء هو/) })
await ok('.ذكاء بلا نص: رسالة المثال كما كانت', async () => { const h = (await import('../plugins/ai-bard.js')).default; const t = mkM(); await run('ar', () => h(t.m, { conn: t.conn, text: '', usedPrefix: '.', command: 'ذكاء' })); assert.match(t.replies[0], /يـجـب إدخـال طـلـب/) })
await ok('.جبتي: صندوق العنوان + الصورة المصغرة + نص الجواب', async () => {
  const h = (await import('../plugins/جبتي.js')).default; const t = mkM(); await run('ar', () => h(t.m, { conn: t.conn, text: 'q' }))
  const c = t.sent[0]; assert.match(c.text, /الفضاء/); assert.equal(c.contextInfo.externalAdReply.title, '🧠 الذكاء الاصطناعي'); assert(Buffer.isBuffer(c.contextInfo.externalAdReply.thumbnail)) })
await ok('الأوامر المنفصلة: كابلود / كوبيلوت-عميق / جيبتي-5 كل منها ملف وأمر مستقل وتعمل', async () => {
  for (const [f, cmd] of [['كابلود', 'كابلود'], ['كوبيلوت-عميق', 'copilot-think'], ['جيبتي-5', 'gpt-5']]) {
    const h = (await import(`../plugins/${f}.js`)).default; assert(h.command.includes(cmd) || h.command.includes(f)); const t = mkM(); await run('ar', () => h(t.m, { conn: t.conn, command: cmd, text: 'q' })); assert.match(t.sent[0].text, /الفضاء/) } })
await ok('.ارسم: يرسل صورة حقيقية (Buffer) مع الكابشن بنفس التنسيق', async () => {
  const h = (await import('../plugins/توليد.js')).default; const t = mkM(); await run('ar', () => h(t.m, { conn: t.conn, text: 'قطة', usedPrefix: '.', command: 'ارسم' }))
  assert.equal(t.replies.length, 2); assert(Buffer.isBuffer(t.sent[0].image)); assert.match(t.sent[0].caption, /تم توليد الصورة بنجاح/); assert.match(t.sent[0].caption, /الوصف: قطة/) })
await ok('في الوضع الإسباني: الكابشن الثابت يُترجم ووصف المستخدم يبقى كما كتبه', async () => {
  const h = (await import('../plugins/توليد.js')).default; const t = mkM('es'); await run('es', () => h(t.m, { conn: t.conn, text: 'قطة جميلة', usedPrefix: '.', command: 'ارسم' }))
  const out = await run('es', () => i18n.localizeContent(t.sent[0])); assert.match(out.caption, /Descripción: قطة جميلة/); assert.match(out.caption, /Imagen generada con éxito/); assert(!out.caption.includes('\u2060')) })
await ok('فشل كل المزودين: الخطأ يصعد (ليتولاه المعالج المركزي) ويحمل أسباب كل مزود', async () => {
  const keep = globalThis.fetch; globalThis.fetch = async () => { throw new Error('fetch failed') }
  const h = (await import('../plugins/ai-bard.js')).default; const t = mkM(); await assert.rejects(run('ar', () => h(t.m, { conn: t.conn, text: 'q', usedPrefix: '.', command: 'ذكاء' })), (e) => e.providers?.length >= 3); globalThis.fetch = keep })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
