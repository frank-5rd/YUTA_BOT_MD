// يختبر البلجنات التي فُصلت: كل أمر الآن ملف مستقل يعمل بمفرده
import assert from 'assert'; import fs from 'fs'
process.env.I18N_AUTOWARM = '0'; process.env.I18N_MT = '0'
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.stack?.split('\n').slice(0, 3).join(' | ')); process.exitCode = 1 } }
const load = async (f) => (await import(`../plugins/${f}.js`)).default
const mk = (over = {}) => { const out = []; return { out, m: { sender: 'a@s.whatsapp.net', chat: 'g@g.us', isGroup: true, mentionedJid: [], reply: async (t) => out.push(t), ...over } } }
global.db = { data: { users: {}, chats: { 'g@g.us': { welcome: true } } } }; global.owner = [['201000000001']]; global.fake = {}

await ok('فلوس: محفظه تقبل فلوس/رصيد/محفظه (كان فلوس ورصيد صامتين)', async () => {
  const h = await load('محفظه'); for (const c of ['فلوس', 'رصيد', 'محفظه']) assert(h.command.test(c)); const { m, out } = mk(); await h(m); assert.match(out[0], /الـكـاش:\* 5000/); assert.match(out[0], /الـبـنـك:\* 0/) })
await ok('ايداع ثم سحب ثم أخطاء المبالغ', async () => {
  const dep = await load('ايداع'), wd = await load('سحب'); let t = mk(); await dep(t.m, { text: '1000' }); const u = global.db.data.users['a@s.whatsapp.net']; assert.equal(u.money, 4000); assert.equal(u.bank, 1000)
  t = mk(); await wd(t.m, { text: '400' }); assert.equal(u.bank, 600); assert.equal(u.money, 4400)
  t = mk(); await wd(t.m, { text: '9999' }); assert.match(t.out[0], /لا يـوجـد هـذا الـمـبـلـغ/); t = mk(); await dep(t.m, { text: 'abc' }); assert.match(t.out[0], /حـدد مـبـلـغ/) })
await ok('يومي: مرة واحدة كل 24 ساعة', async () => {
  const h = await load('يومي-فلوس'); let t = mk(); await h(t.m); assert.match(t.out[0], /حـصـلـت عـلـى/); t = mk(); await h(t.m); assert.match(t.out[0], /عـد بـعـد/) })
await ok('تحويل: يخصم ويضيف، ويرفض بلا منشن أو بمبلغ أكبر', async () => {
  const h = await load('تحويل'); const me = global.db.data.users['a@s.whatsapp.net']; const before = me.money
  let t = mk({ mentionedJid: ['b@s.whatsapp.net'] }); await h(t.m, { text: '@b 500' }); assert.equal(me.money, before - 500); assert.equal(global.db.data.users['b@s.whatsapp.net'].money, 500)
  t = mk(); await h(t.m, { text: '@b 5' }); assert.match(t.out[0], /مـنـشـن/); t = mk({ mentionedJid: ['b@s.whatsapp.net'] }); await h(t.m, { text: '@b 99999999' }); assert.match(t.out[0], /فـلـوسـك مـا تـكـفـي/) })
await ok('سرقه: نجاح وفشل بحسب الاحتمال', async () => {
  const h = await load('سرقه'); global.db.data.users['v@s.whatsapp.net'] = { money: 10000, bank: 0 }; const me = global.db.data.users['a@s.whatsapp.net']; const r = Math.random
  Math.random = () => 0.9; let t = mk({ mentionedJid: ['v@s.whatsapp.net'] }); const m0 = me.money; await h(t.m); assert.equal(me.money, m0 - 1000); assert.match(t.out[0], /دفـعـت غـرامـة/)
  Math.random = () => 0.1; t = mk({ mentionedJid: ['v@s.whatsapp.net'] }); await h(t.m); assert(me.money > m0 - 1000); assert.match(t.out[0], /سـرقـة نـاجـحـة/); Math.random = r })
await ok('كتم / فك الكتم: ملفان مستقلان مع الحمايات', async () => {
  const mute = await load('كتم'), unmute = await load('فك-الكتم'); assert(mute.command.test('كتم') && !mute.command.test('فك_الكتم')); assert(unmute.command.test('فك_الكتم')); assert.equal(typeof mute.all, 'function')
  const conn = { user: { jid: 'bot@s.whatsapp.net' }, groupMetadata: async () => ({ owner: 'own@s.whatsapp.net', participants: [] }), reply: async (c, t) => conn.sent.push(t), sent: [] }
  let t = mk({ mentionedJid: ['x@s.whatsapp.net'] }); const send = async (h, extra) => h(t.m, { conn, isAdmin: true, ...extra }); globalThis.fetch = async () => { throw new Error('offline') }
  await send(mute); assert.equal(global.db.data.users['x@s.whatsapp.net'].muto, true); assert.match(conn.sent[0], /تم كتم/)
  await assert.rejects(send(mute), (e) => typeof e === 'string' && /تم كتمه بالفعل/.test(e)); await send(unmute); assert.equal(global.db.data.users['x@s.whatsapp.net'].muto, false)
  await assert.rejects(send(unmute), /غير مكتوم/); await assert.rejects(send(mute, { isAdmin: false }), /فقط المسؤولين/)
  t = mk({ mentionedJid: ['bot@s.whatsapp.net'] }); await assert.rejects(send(mute), /البوت/); t = mk({ mentionedJid: ['201000000001@s.whatsapp.net'] }); await assert.rejects(send(mute), /مطور/); t = mk({ mentionedJid: ['own@s.whatsapp.net'] }); await assert.rejects(send(mute), /صاحب المجموعة/) })
await ok('بلوك / فك بلوك منفصلان ويدعمان فك_البلوك', async () => {
  const b = await load('owner-block'), u = await load('owner-unblock'); assert(b.rowner && u.rowner); assert(b.command.test('بلوك') && b.command.test('block') && !b.command.test('فكالبلوك')); assert(u.command.test('فكالبلوك') && u.command.test('unblock'))
  const calls = []; const conn = { updateBlockStatus: async (w, a) => calls.push([w, a]), reply: async () => {} }
  await b(mk({ mentionedJid: ['z@s.whatsapp.net'] }).m, { text: '', conn, usedPrefix: '.', command: 'بلوك' }); await u(mk({ mentionedJid: ['z@s.whatsapp.net'] }).m, { text: '', conn, usedPrefix: '.', command: 'فكالبلوك' })
  assert.deepEqual(calls, [['z@s.whatsapp.net', 'block'], ['z@s.whatsapp.net', 'unblock']]); const rep = []; await b(mk().m, { text: '', conn: { reply: async (c, t) => rep.push(t) }, usedPrefix: '.', command: 'بلوك' }); assert.equal(rep.length, 1, 'رسالة واحدة لا اثنتان') })
await ok('قفل / فتح', async () => { const l = await load('قفل'), o = await load('فتح'); const calls = []; const conn = { groupSettingUpdate: async (c, s) => calls.push(s), reply: async () => {} }; await l(mk().m, { conn }); await o(mk().m, { conn }); assert.deepEqual(calls, ['announcement', 'not_announcement']); assert(l.command.test('قفل') && !l.command.test('فتح')) })
await ok('أشباح: القائمة، وحذف-الأشباح يحذف فعلاً الأشباح ويتجنب المشرفين والبوت (كان لا يحذف أحداً)', async () => {
  const { findGhosts } = await import('../lib/ghosts.js'); const parts = [{ id: 'g1@s.whatsapp.net' }, { id: 'g2@s.whatsapp.net' }, { id: 'adm@s.whatsapp.net', admin: 'admin' }, { id: 'bot@s.whatsapp.net' }, { id: 'act@s.whatsapp.net' }]
  global.db.data.users['act@s.whatsapp.net'] = { chat: 9, whitelist: false }
  const g = findGhosts({ isGroup: true }, parts, ''); assert.deepEqual(g.sider.sort(), ['bot@s.whatsapp.net', 'g1@s.whatsapp.net', 'g2@s.whatsapp.net'])
  const list = await load('اشباح'); const t = mk(); await list(t.m, { conn: { reply: async () => {} }, text: '', participants: parts }); assert.match(t.out[0], /قـائـمـة الأشـبـاح/)
  const del = await load('حذف-الاشباح'); const removed = []; const conn = { user: { id: 'bot@s.whatsapp.net', jid: 'bot@s.whatsapp.net' }, groupParticipantsUpdate: async (c, u, a) => removed.push(u[0]), reply: async () => {} }
  const realSetTimeout = global.setTimeout; global.setTimeout = (f) => realSetTimeout(f, 0)
  await del(mk().m, { conn, text: '', participants: parts }); global.setTimeout = realSetTimeout
  assert.deepEqual(removed.sort(), ['g1@s.whatsapp.net', 'g2@s.whatsapp.net']); assert.equal(global.db.data.chats['g@g.us'].welcome, true, 'يعيد الترحيب لحالته') })
await ok('احفظ / امسح: اسم آمن + رفض كود بخطأ صياغة + حذف', async () => {
  const save = await load('احفظ'), del = await load('امسح'); assert(save.rowner && del.rowner); const { pluginPath } = await import('../lib/devfiles.js')
  for (const bad of ['../../.env', '/etc/passwd', 'a/b', '.hidden', 'x..y', '']) assert.throws(() => pluginPath(bad), /غير صالح/, bad)
  fs.mkdirSync('plugins', { recursive: true }); const name = '_tmp_test_plugin'
  let t = mk({ quoted: { text: 'export default async () => {}\nhandler.command = ' } }); await assert.rejects(save(t.m, { text: name }), /خطأ في الصياغة/); assert(!fs.existsSync(`plugins/${name}.js`))
  t = mk({ quoted: { text: 'let handler = async () => {}\nhandler.command = ["x"]\nexport default handler' } }); await save(t.m, { text: name }); assert(fs.existsSync(`plugins/${name}.js`)); assert.match(t.out[0], /تم حفظ الملف/)
  t = mk(); await del(t.m, { text: name }); assert(!fs.existsSync(`plugins/${name}.js`)); await assert.rejects(del(mk().m, { text: name }), /غير موجود/) })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
