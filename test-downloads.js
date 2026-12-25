// فحص مصادر التحميل على سيرفرك الحقيقي:  npm run testdl
// يطبع أي المصادر تعمل الآن وأيها ميت، لتعرف بالضبط ما الذي يحمّل فعلاً.
try { await import('./config.js') } catch (e) { console.log('(تعذّر تحميل config.js، سيُستخدم الإعداد الافتراضي)') }
const api = await import('./lib/shizuka-api.js')

const YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
const TT = process.argv[2] && /tiktok/.test(process.argv[2]) ? process.argv[2] : 'https://www.tiktok.com/@tiktok/video/7106594312292453675'
const line = (ok, name, info = '') => console.log(`${ok ? '✅' : '❌'} ${name.padEnd(22)} ${info}`)
const t = async (name, fn) => {
  const t0 = Date.now()
  try { const r = await fn(); line(true, name, `${((Date.now() - t0) / 1000).toFixed(1)}s ${r || ''}`) ; return true }
  catch (e) { line(false, name, `${((Date.now() - t0) / 1000).toFixed(1)}s ${e.message}`); return false }
}
console.log('\n── اختبار التحميل (كل اختبار يجرّب كل المصادر معاً) ──\n')
await t('يوتيوب صوت (mp3)', async () => { const d = await api.ytDownload(YT, 'audio'); const b = await api.toAudioBuffer(d.url); return `${(b.length / 1024).toFixed(0)}KB  ${d.url.slice(0, 60)}` })
await t('يوتيوب فيديو (mp4)', async () => { const d = await api.ytDownload(YT, 'video'); const b = await api.toBuffer(d.url); return `${(b.length / 1024).toFixed(0)}KB  ${d.url.slice(0, 60)}` })
await t('تيك توك', async () => { const d = await api.tiktokDownload(TT); const b = await api.toBuffer(d.video); return `${(b.length / 1024).toFixed(0)}KB` })
await t('فيسبوك', async () => { const u = await api.facebookDownload(process.argv[3] || 'https://www.facebook.com/watch?v=1393572814172251'); if (!u) throw new Error('لا نتيجة (جرّب رابطاً عاماً: node test-downloads.js <tiktok> <facebook>)'); return u.slice(0, 60) })
await t('انستغرام', async () => { const r = await api.instagramMedia(process.argv[4] || 'https://www.instagram.com/reel/C-lWdUDtGy8/'); if (!r) throw new Error('لا نتيجة (جرّب رابطاً عاماً: ... <instagram>)'); return r.type })

console.log('\nملاحظة: إن فشل كل شيء فتأكد من وجود ffmpeg (ffmpeg -version) ومن اتصال السيرفر بالإنترنت.')
console.log('يمكنك إضافة أي API جديدة في global.api.extraYt (config.js) بصيغة: { audio: "https://.../ytmp3?url={u}", video: "https://.../ytmp4?url={u}" }\n')
process.exit(0)
