import assert from 'assert'
const { detectKind, buildMediaMessage } = await import('../lib/media-kind.js')
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
const pad = (b) => Buffer.concat([Buffer.from(b), Buffer.alloc(64)])
const JPG = pad([0xff, 0xd8, 0xff, 0xe0]), PNG = pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBPVP8 '), Buffer.alloc(40)])
const ftyp = (brand) => Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftyp'), Buffer.from(brand), Buffer.alloc(40)])
const GIF = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(40)]), WEBM = pad([0x1a, 0x45, 0xdf, 0xa3]), MP3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40)])

await ok('التعرف على الأنواع من البايتات', () => {
  assert.equal(detectKind(JPG).kind, 'image'); assert.equal(detectKind(PNG).kind, 'image'); assert.equal(detectKind(WEBP).kind, 'image'); assert.equal(detectKind(GIF).kind, 'gif')
  assert.equal(detectKind(ftyp('isom')).kind, 'video'); assert(detectKind(ftyp('mp42')).mp4); assert.equal(detectKind(ftyp('qt  ')).mime, 'video/quicktime'); assert.equal(detectKind(ftyp('M4A ')).kind, 'audio'); assert.equal(detectKind(ftyp('heic')).ext, 'heic')
  assert.equal(detectKind(WEBM).kind, 'video'); assert.equal(detectKind(MP3).kind, 'audio'); assert.equal(detectKind(Buffer.from('hello world, not media')).kind, 'unknown') })
await ok('الحالة المبلّغ عنها: صورة يسمّيها الـ API فيديو → تُرسل صورة', async () => {
  const r = await buildMediaMessage(JPG, { hint: 'video', caption: 'c' }); assert.equal(r.kind, 'image'); assert(r.content.image && !r.content.video); assert.equal(r.content.caption, 'c') })
await ok('فيديو يسمّيه الـ API صورة → يُرسل فيديو mp4', async () => {
  const r = await buildMediaMessage(ftyp('isom'), { hint: 'image' }); assert.equal(r.kind, 'video'); assert.equal(r.content.mimetype, 'video/mp4'); assert(r.content.video) })
await ok('webm/mov يُحوَّلان إلى mp4 عند توفر ffmpeg، وبدونه يُرسلان كما هما', async () => {
  let called = null; const convert = async (b, ext) => { called = ext; return ftyp('isom') }
  const r = await buildMediaMessage(WEBM, { hasFfmpeg: true, convert }); assert.equal(called, 'webm'); assert(detectKind(r.content.video).mp4)
  called = null; const r2 = await buildMediaMessage(ftyp('qt  '), { hasFfmpeg: true, convert }); assert.equal(called, 'mov')
  called = null; await buildMediaMessage(WEBM, { hasFfmpeg: false, convert }); assert.equal(called, null)
  called = null; await buildMediaMessage(ftyp('mp42'), { hasFfmpeg: true, convert }); assert.equal(called, null, 'mp4 لا يُحوَّل') })
await ok('gif ← فيديو gifPlayback، وفشل التحويل لا يكسر الإرسال', async () => {
  const r = await buildMediaMessage(GIF, { hasFfmpeg: true, convert: async () => ftyp('isom') }); assert.equal(r.kind, 'gif'); assert.equal(r.content.gifPlayback, true)
  const r2 = await buildMediaMessage(GIF, { hasFfmpeg: true, convert: async () => { throw new Error('x') } }); assert(r2.content.image) })
await ok('ملف غير معروف: يُعتمد التلميح، وملف ضخم يُرسل مستنداً', async () => {
  const u = Buffer.from('????????????????????'); assert.equal((await buildMediaMessage(u, { hint: 'image' })).kind, 'image'); assert.equal((await buildMediaMessage(u, { hint: 'video' })).kind, 'video')
  const big = Buffer.concat([ftyp('isom'), Buffer.alloc(96 * 1024 * 1024)]); assert.equal((await buildMediaMessage(big)).kind, 'document') })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
