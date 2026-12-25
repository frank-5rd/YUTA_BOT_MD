import assert from 'assert'
process.env.I18N_AUTOWARM = '0'; process.env.I18N_MT = '0'
const { uploadFile, nameFor } = await import('../lib/uploader.js'); const { normCmd, acceptsNorm } = await import('../lib/cmdmatch.js')
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
const R = (t, st = 200) => ({ ok: st < 300, status: st, text: async () => t })
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(60)])

await ok('رفع لرابط: catbox ينجح من أول مرة ويُرسل multipart باسم صحيح', async () => {
  let seen; const f = async (u, o) => { seen = { u, body: o.body }; return R('https://files.catbox.moe/abc.png\n') }
  const r = await uploadFile(PNG, 'صورة جميلة.jpg', { fetchImpl: f }); assert.equal(r.url, 'https://files.catbox.moe/abc.png'); assert.equal(r.host, 'catbox'); assert(seen.body instanceof FormData)
  assert.equal(nameFor(PNG, 'صورة جميلة.jpg').name, 'صورة_جميلة.png', 'الامتداد من البايتات لا من الاسم') })
await ok('سقوط تلقائي: catbox يفشل → uguu → 0x0', async () => {
  const f = async (u) => { if (u.includes('catbox')) throw new Error('down'); if (u.includes('uguu')) return R('<html>error</html>'); return R('https://0x0.st/Xy.png') }
  const r = await uploadFile(PNG, 'a', { fetchImpl: f }); assert.equal(r.host, '0x0') })
await ok('فشلهم كلهم: خطأ يحمل سبب كل موقع', async () => { await assert.rejects(uploadFile(PNG, 'a', { fetchImpl: async () => { throw new Error('fetch failed') } }), (e) => e.providers.length === 3) })
await ok('أمر .لرابط: بلا ملف → مثال، ومع ملف → رابط بنفس التنسيق', async () => {
  const h = (await import('../plugins/لرابط.js')).default; const out = []; const base = { reply: async (t) => out.push(t) }
  await h({ ...base }, { conn: {}, usedPrefix: '.', command: 'لرابط' }); assert.match(out[0], /رُدّ على صورة/)
  out.length = 0; globalThis.fetch = async () => R('https://files.catbox.moe/z.png')
  await h({ ...base, quoted: { msg: { mimetype: 'image/png', fileName: 'x.png' }, download: async () => PNG } }, { conn: {}, usedPrefix: '.', command: 'لرابط' })
  assert.match(out[1], /تم تحويل الملف إلى رابط/); assert.match(out[1], /https:\/\/files\.catbox\.moe\/z\.png/) })
await ok('توحيد الأوامر: همزة وشرطة سفلية وتطويل', () => {
  assert.equal(normCmd('إعفاء'), 'اعفاء'); assert.equal(normCmd('فك_البلوك'), 'فكالبلوك'); assert.equal(normCmd('الأدمن'), 'الادمن'); assert.equal(normCmd('ايـدي'), 'ايدي')
  const mk = (c) => Object.assign(async () => {}, { command: c })
  assert.equal(acceptsNorm(mk(['فكالبلوك']), 'فك_البلوك'), 'فكالبلوك'); assert.equal(acceptsNorm(mk(/^(تيك-صوت)$/), 'تيك_صوت'), 'تيك-صوت'); assert.equal(acceptsNorm(mk(['شغل']), 'شغل'), null) })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
