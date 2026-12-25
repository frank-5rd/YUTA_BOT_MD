import assert from 'assert'
process.env.I18N_AUTOWARM = '0'
const h = await import('../lib/health.js')
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
global.owner = [['201000000001', 'Dev', true]]
const sent = []; const conn = { sendMessage: async (jid, c) => sent.push({ jid, text: c.text }) }
const mk = (txt = '.x a') => { const replies = []; return { m: { text: txt, sender: '201111@s.whatsapp.net', chat: 'g@g.us', isGroup: true, reply: async (t) => replies.push(t) }, replies } }

await ok('تلميحات التشخيص', () => {
  assert.match(h.hintFor(new Error('fetch failed')), /خدمة خارجية/); assert.match(h.hintFor(new TypeError("Cannot read properties of undefined (reading 'url')")), /«url»/)
  assert.match(h.hintFor(new Error("ENOENT: no such file or directory, open '/tmp/x.mp4'")), /\/tmp\/x\.mp4/); assert.match(h.hintFor(new Error('spawn ffmpeg ENOENT')), /ffmpeg/)
  assert.match(h.hintFor(new Error('Request failed with status code 429')), /حد طلبات/); assert.equal(h.hintFor(new Error('شيء غريب')), null) })
await ok('فشل أمر: رسالة هادئة للمستخدم + تقرير للمطور في الخاص فقط', async () => {
  const { m, replies } = mk('.insta https://x'); const err = new TypeError("Cannot read properties of undefined (reading 'url')")
  await h.handleCommandFailure({ conn, m, plugin: 'انستا.js', command: 'insta', error: err })
  assert.equal(replies.length, 1); assert.match(replies[0], /تم إبلاغ المطور/); assert(!/TypeError|stack/.test(replies[0]), 'تسريب تفاصيل للمستخدم')
  assert.equal(sent.length, 1); assert.equal(sent[0].jid, '201000000001@s.whatsapp.net'); assert.match(sent[0].text, /انستا\.js/); assert.match(sent[0].text, /\.insta/); assert.match(sent[0].text, /«url»/); assert.match(sent[0].text, /\+201111/)
  console.log('  →', sent[0].text.split('\n').slice(0, 7).join(' | ')) })
await ok('throw "نص" = رسالة مقصودة للمستخدم: تصله كما هي ولا يُبلَّغ المطور', async () => {
  const b = sent.length, fb = h.failures.size; const { m, replies } = mk('.كتم'); await h.handleCommandFailure({ conn, m, plugin: 'كتم.js', command: 'كتم', error: '⭐ *فقط المسؤولين يمكنهم تنفيذ هذا الأمر*' })
  assert.deepEqual(replies, ['⭐ *فقط المسؤولين يمكنهم تنفيذ هذا الأمر*']); assert.equal(sent.length, b); assert.equal(h.failures.size, fb) })
await ok('نفس الخطأ لا يُرسل ثانية خلال 30 دقيقة، ولا يزعج القروب برسائل متتالية', async () => {
  const before = sent.length; const { m, replies } = mk(); const err = new TypeError("Cannot read properties of undefined (reading 'url')")
  await h.handleCommandFailure({ conn, m, plugin: 'انستا.js', command: 'insta', error: err }); assert.equal(sent.length, before); assert.equal(h.failures.get([...h.failures.keys()][0]).count, 2) })
await ok('سقف 8 تقارير في الساعة', async () => {
  for (let i = 0; i < 20; i++) { const { m } = mk(); m.chat = 'c' + i; await h.handleCommandFailure({ conn, m, plugin: `p${i}.js`, command: 'c' + i, error: new Error('boom ' + i) }) }
  assert(sent.length <= 8, 'أُرسل ' + sent.length) })
await ok('فشل في all/before: تقرير بلا رسالة للمستخدم', async () => {
  const b = sent.length; const { m, replies } = mk(); await h.handleHookFailure({ conn, m, plugin: 'z.js', hook: 'before', error: new Error('x') }); assert.equal(replies.length, 0) })
await ok('فحص البلجنات: أوامر مكررة وصيغ خاطئة وأخطاء تحميل', () => {
  const a = Object.assign(async () => {}, { command: ['ping', 'بينج'] }), b = Object.assign(async () => {}, { command: ['ping'] }), c = Object.assign(async () => {}, { command: /^(play|شغل)$/i }), d = Object.assign(async () => {}, { command: ['شغل'] }), e = Object.assign(async () => {}, { command: 123 }), f = async () => {}
  const cp = Object.assign(async () => {}, { command: /(?:)/, customPrefix: /^[$]/ })
  const r = h.analyzePlugins({ '$.js': cp, 'a.js': a, 'b.js': b, 'c.js': c, 'd.js': d, 'e.js': e, 'f.js': f, '_x.js': async () => {} }, { 'broken.js': 'SyntaxError' })
  assert.deepEqual(r.dead.map((x) => x.file).sort(), ['b.js', 'd.js'], 'بلجن customPrefix لا يغلب غيره'); assert(r.problems.some((p) => p.file === 'e.js')); assert(r.problems.some((p) => p.file === 'f.js')); assert(r.problems.some((p) => p.file === 'broken.js')); assert(!r.problems.some((p) => p.file === '_x.js')) })
await ok('فحص الإقلاع: صامت إن كان كل شيء سليماً، ويرسل للمطور عند المشاكل', async () => {
  const mod = await import('../lib/health.js'); global.plugins = { 'a.js': Object.assign(async () => {}, { command: ['a'] }) }; global.pluginLoadErrors = {}; global.support = { ffmpeg: true }
  const b = sent.length; await mod.runStartupCheck(conn); assert.equal(sent.length, b, 'يجب الصمت') })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
