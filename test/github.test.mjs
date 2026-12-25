import assert from 'assert'; import fs from 'fs'; import crypto from 'crypto'
const { readZip, cleanZipEntries } = await import('../lib/zip-read.js')
const { uploadToGithub } = await import('../lib/github-upload.js')
const { isSecretPath, parseRepo, GhError } = await import('../lib/github.js')
const sha = (b) => crypto.createHash('sha1').update(b).digest('hex')

// ── GitHub وهمي في الذاكرة يحاكي الواجهات المستخدمة ──
function mockGitHub({ user = 'me', repos = {} } = {}) {
  const S = { user, repos, calls: [] }
  const mk = (init) => { const r = { default_branch: 'main', files: new Map(), commits: {}, ref: null, blobs: {}, trees: {}, empty: !init }; if (init) commit(r, 'init', new Map([['README.md', Buffer.from('# hi')]])); return r }
  const treeSha = (files) => sha(JSON.stringify([...files].map(([p, b]) => [p, sha(b)]).sort()))
  function commit(r, msg, files) { const t = treeSha(files); const c = sha(msg + t + Math.random()); r.commits[c] = { tree: t, files: new Map(files), msg }; r.trees[t] = new Map(files); r.ref = c; r.empty = false; return c }
  for (const k of Object.keys(repos)) repos[k] = repos[k] === 'empty' ? mk(false) : mk(true)
  S.repos = repos
  S.fetch = async (url, o = {}) => {
    const u = new URL(url); const p = u.pathname; const m = o.method || 'GET'; const body = o.body ? JSON.parse(o.body) : null
    S.calls.push(`${m} ${p}`)
    const res = (st, d) => ({ status: st, ok: st < 300, text: async () => (d === undefined ? '' : JSON.stringify(d)), headers: { get: () => '100' } })
    if (!/^Bearer good$/.test(o.headers?.Authorization || '')) return res(401, { message: 'Bad credentials' })
    if (p === '/user') return res(200, { login: S.user })
    if (m === 'GET' && p === '/user/repos') return res(200, Object.keys(S.repos).filter((k) => !(S.hidden || []).includes(k)).map((k) => ({ full_name: k })))
    if (m === 'POST' && p === '/user/repos') { if (S.noCreate) return res(403, { message: 'no' }); if (S.repos[`${S.user}/${body.name}`]) return res(422, { message: 'name already exists on this account' }); S.repos[`${S.user}/${body.name}`] = mk(true); return res(201, { default_branch: 'main' }) }
    let x = p.match(/^\/repos\/([^/]+)\/([^/]+)(\/.*)?$/); if (!x) return res(404, {})
    const r = S.repos[`${x[1]}/${x[2]}`]; const rest = x[3] || ''
    if (!r || (S.hidden || []).includes(`${x[1]}/${x[2]}`)) return res(404, { message: 'Not Found' })
    if (!rest) return res(200, { default_branch: r.default_branch })
    let y
    if ((y = rest.match(/^\/contents\/(.+)$/))) {
      const path = decodeURIComponent(y[1])
      if (m === 'GET') { const f = r.files.size ? r.files : (r.commits[r.ref]?.files || new Map()); const b = f.get(path); return b ? res(200, { sha: sha(b) }) : res(404, {}) }
      const cur = new Map(r.commits[r.ref]?.files || []); const old = cur.get(path)
      if (old && body.sha !== sha(old)) return res(422, { message: 'sha missing' })
      cur.set(path, Buffer.from(body.content, 'base64')); const c = commit(r, body.message, cur); return res(200, { commit: { sha: c } })
    }
    if (rest === `/git/ref/heads/${r.default_branch}`) return r.ref ? res(200, { object: { sha: r.ref } }) : res(404, { message: 'Not Found' })
    if ((y = rest.match(/^\/git\/commits\/(\w+)$/))) return res(200, { tree: { sha: r.commits[y[1]].tree } })
    if (rest === '/git/blobs') { const b = Buffer.from(body.content, 'base64'); r.blobs[sha(b)] = b; return res(201, { sha: sha(b) }) }
    if (rest === '/git/trees') { const f = new Map(r.trees[body.base_tree]); for (const e of body.tree) f.set(e.path, r.blobs[e.sha]); const t = treeSha(f); r.trees[t] = f; return res(201, { sha: t }) }
    if (rest === '/git/commits') { const files = r.trees[body.tree]; const c = sha(body.message + body.tree + Math.random()); r.commits[c] = { tree: body.tree, files: new Map(files), msg: body.message }; return res(201, { sha: c }) }
    if (m === 'PATCH' && rest === `/git/refs/heads/${r.default_branch}`) { r.ref = body.sha; return res(200, {}) }
    return res(404, { message: 'unhandled ' + m + ' ' + rest })
  }
  S.files = (name) => r2(S, name)
  return S
}
const r2 = (S, name) => new Map(S.repos[name].commits[S.repos[name].ref].files)
const env = (o = {}) => ({ GITHUB_TOKEN: 'good', GITHUB_REPO: 'me/site', ...o })
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
const zip = fs.readFileSync(new URL('./fixtures/site.zip', import.meta.url))

await ok('قارئ zip: stored + deflate + مجلدات، وتنظيف المسارات', () => {
  const e = readZip(zip); assert(e.find((x) => x.name === 'yuta-site/netlify.toml').data.toString().includes('publish'))
  assert.equal(e.find((x) => x.name.endsWith('logo.bin')).data.length, 10240)
  const c = cleanZipEntries(e).map((x) => x.path).sort()
  assert(c.includes('public/index.html') && c.includes('netlify.toml') && c.includes('.env'), c.join()); assert(!c.some((p) => p.includes('..') || p.includes('MACOSX') || p.includes('.DS_Store')))
})
await ok('zip تالف أو ليس zip → خطأ واضح', () => { assert.throws(() => readZip(Buffer.from('hello world not a zip')), /zip/); const bad = Buffer.from(zip); bad.writeUInt32LE(0, bad.length - 22 + 16); assert.throws(() => readZip(bad)) })
await ok('ملفات الأسرار', () => { for (const p of ['.env', 'a/.env.local', 'creds.json', 'node_modules/x.js', 'YutaBotSession/a.json', 'k.pem', 'database.json', '.git/config']) assert(isSecretPath(p), p); for (const p of ['.env.example', 'public/index.html', 'netlify.toml']) assert(!isSecretPath(p), p) })
await ok('parseRepo', () => { assert.deepEqual(parseRepo('me/site'), { owner: 'me', repo: 'site' }); assert.deepEqual(parseRepo('https://github.com/me/site.git'), { owner: 'me', repo: 'site' }); assert.equal(parseRepo('x'), null) })

await ok('ملف واحد جديد داخل GITHUB_DIR ثم تحديثه (sha)', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } })
  const r = await uploadToGithub({ buffer: Buffer.from('v1'), fileName: 'a b.txt', env: env({ GITHUB_DIR: 'docs' }), fetchImpl: gh.fetch })
  assert.equal(r.count, 1); assert.equal(r.names[0], 'docs/a b.txt'); assert(r.commitUrl.includes('/commit/')); assert.equal(r.updated, false)
  const r2_ = await uploadToGithub({ buffer: Buffer.from('v2'), fileName: 'a b.txt', env: env({ GITHUB_DIR: 'docs' }), fetchImpl: gh.fetch })
  assert.equal(r2_.updated, true); assert.equal(gh.files('me/site').get('docs/a b.txt').toString(), 'v2') })
await ok('zip: يُفك ويُرفع في commit واحد، ويُتجاهل السري', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } })
  const r = await uploadToGithub({ buffer: zip, fileName: 'site.zip', env: env(), fetchImpl: gh.fetch })
  const f = gh.files('me/site'); assert(r.wasZip)
  for (const p of ['public/index.html', 'netlify.toml', 'public/assets/logo.bin', '.env.example', 'README.md']) assert(f.has(p), 'ناقص ' + p)
  for (const p of ['.env', 'node_modules/x/y.js', 'db/creds.json']) assert(!f.has(p), 'تسرّب ' + p)
  assert(r.skipped.length === 3, r.skipped.join()); assert.equal(Object.keys(gh.repos['me/site'].commits).length, 2, 'يجب commit واحد جديد')
  assert.equal(f.get('public/assets/logo.bin').length, 10240) })
await ok('رفع نفس الـ zip مرتين → «لا تغييرات» بلا commit جديد', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } }); const e = env()
  await uploadToGithub({ buffer: zip, fileName: 's.zip', env: e, fetchImpl: gh.fetch }); const before = Object.keys(gh.repos['me/site'].commits).length
  const r = await uploadToGithub({ buffer: zip, fileName: 's.zip', env: e, fetchImpl: gh.fetch }); assert(r.unchanged); assert.equal(Object.keys(gh.repos['me/site'].commits).length, before) })
await ok('مجلد وجهة + خام', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } })
  await uploadToGithub({ buffer: zip, fileName: 's.zip', target: 'web/', env: env(), fetchImpl: gh.fetch }); assert(gh.files('me/site').has('web/public/index.html'))
  const r = await uploadToGithub({ buffer: zip, fileName: 'my site.zip', raw: true, env: env(), fetchImpl: gh.fetch }); assert.equal(r.names[0], 'my site.zip'); assert(!r.wasZip) })
await ok('مستودع فارغ: يعمل (أول ملف بـ Contents ثم الباقي)', async () => {
  const gh = mockGitHub({ repos: { 'me/site': 'empty' } })
  const r = await uploadToGithub({ buffer: zip, fileName: 's.zip', env: env(), fetchImpl: gh.fetch }); assert(gh.files('me/site').has('public/index.html') && gh.files('me/site').has('netlify.toml')); assert(r.count >= 3) })
await ok('الافتراضي: ينشئ المستودع ثم يرفع الملف', async () => {
  const gh = mockGitHub(); const r = await uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a.txt', env: env(), fetchImpl: gh.fetch }); assert(r.created); assert(gh.files('me/site').has('a.txt')) })
await ok('إنشاء ثم رفع zip كامل', async () => {
  const gh = mockGitHub(); const r = await uploadToGithub({ buffer: zip, fileName: 's.zip', env: env(), fetchImpl: gh.fetch }); assert(r.created && r.wasZip); const f = gh.files('me/site'); assert(f.has('public/index.html') && f.has('netlify.toml') && !f.has('.env')) })
await ok('GITHUB_AUTOCREATE=0 يعطّل الإنشاء ويعرض ما يراه التوكن', async () => {
  const gh = mockGitHub({ repos: { 'me/other': true } })
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env({ GITHUB_AUTOCREATE: '0' }), fetchImpl: gh.fetch }), (e) => e.code === 'not-found' && e.extra.accessible.includes('me/other')); assert(!gh.repos['me/site']) })
await ok('المستودع موجود لكن التوكن لا يراه → رسالة exists-invisible (حالتك)', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } }); gh.hidden = ['me/site']
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env(), fetchImpl: gh.fetch }), (e) => e.code === 'exists-invisible' && e.extra.accessible.length === 0) })
await ok('خطأ إملائي قريب من مستودع موجود → لا ينشئ جديداً ويقترح الصحيح (إلا مع force)', async () => {
  const gh = mockGitHub({ repos: { 'me/Yuta-Web': true } })
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env({ GITHUB_REPO: 'me/Yuta-Wep' }), fetchImpl: gh.fetch }), (e) => e.code === 'not-found' && e.extra.suggest.includes('me/Yuta-Web')); assert(!gh.repos['me/Yuta-Wep'])
  const r = await uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env({ GITHUB_REPO: 'me/Yuta-Wep', GITHUB_AUTOCREATE: 'force' }), fetchImpl: gh.fetch }); assert(r.created) })
await ok('توكن بلا صلاحية إنشاء → cannot-create، ولحساب آخر → not-found', async () => {
  const gh = mockGitHub(); gh.noCreate = true; await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env(), fetchImpl: gh.fetch }), (e) => e.code === 'cannot-create')
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env({ GITHUB_REPO: 'other/site' }), fetchImpl: gh.fetch }), (e) => e.code === 'not-found') })
await ok('توكن خاطئ / ناقص / مستودع ناقص', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } })
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env({ GITHUB_TOKEN: 'bad' }), fetchImpl: gh.fetch }), (e) => e.code === 'bad-token')
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: { GITHUB_REPO: 'me/site' }, fetchImpl: gh.fetch }), (e) => e.code === 'no-token')
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: { GITHUB_TOKEN: 'good' }, fetchImpl: gh.fetch }), (e) => e.code === 'no-repo') })
await ok('مسارات خطرة وملفات سرية مرفوضة', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } })
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', target: '../x', env: env(), fetchImpl: gh.fetch }), (e) => e.code === 'bad-path')
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: '.env', env: env(), fetchImpl: gh.fetch }), (e) => e.code === 'secret')
  await assert.rejects(uploadToGithub({ buffer: Buffer.from('x'), fileName: 'a', env: env({ GITHUB_DIR: 'a/../b' }), fetchImpl: gh.fetch }), (e) => e.code === 'bad-path') })

await ok('الأمر داخل البوت: للمطور فقط، شرح عند غياب ملف، ورد النجاح/الخطأ', async () => {
  const gh = mockGitHub({ repos: { 'me/site': true } }); const real = globalThis.fetch; globalThis.fetch = gh.fetch
  Object.assign(process.env, { GITHUB_TOKEN: 'good', GITHUB_REPO: 'me/site' })
  const h = (await import('../plugins/جيتهاب.js')).default; assert(h.rowner); for (const c of ['جيتهاب', 'github', 'subirgithub']) assert(h.command.test(c))
  const out = []; const m = { reply: async (t) => out.push(t) }
  await h(m, { conn: {}, args: [], usedPrefix: '.', command: 'جيتهاب' }); assert.match(out[0], /الرفع إلى GitHub/); assert.match(out[0], /التوكن: ✅/); assert.match(out[0], /me\/site/)
  out.length = 0; const m2 = { quoted: { msg: { mimetype: 'application/zip', fileName: 'site.zip' }, download: async () => zip }, reply: async (t) => out.push(t) }
  await h(m2, { conn: {}, args: [], usedPrefix: '.', command: 'github' }); assert.match(out[0], /جارٍ الرفع/); assert.match(out[1], /تم الرفع إلى GitHub/); assert.match(out[1], /netlify\.toml/); assert.match(out[1], /تجاهل 3 ملف حساس/); console.log('  →', out[1].split('\n').slice(0, 6).join(' | '))
  out.length = 0; process.env.GITHUB_TOKEN = 'bad'; await h(m2, { conn: {}, args: [], usedPrefix: '.', command: 'github' }); assert.match(out[1], /فشل الرفع[\s\S]*التوكن غير صالح/)
  assert(!JSON.stringify(out).includes('good') && !JSON.stringify(out).includes('Bearer'), 'تسريب توكن'); out.length = 0; process.env.GITHUB_TOKEN = 'good'; process.env.GITHUB_REPO = 'me/missing'; process.env.GITHUB_AUTOCREATE = '0'; await h(m2, { conn: {}, args: [], usedPrefix: '.', command: 'github' })
  assert.match(out[1], /المطلوب: me\/missing/); assert.match(out[1], /حساب التوكن: me/); assert.match(out[1], /المستودعات التي يراها التوكن[\s\S]*me\/site/); console.log('  →', out[1].split('\n').join(' | ')); globalThis.fetch = real })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
