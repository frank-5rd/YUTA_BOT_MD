import assert from 'assert'; import http from 'http'
const srv = http.createServer((q, s) => { s.setHeader('content-type', 'application/json'); s.end('{"online":true,"bots":1}') }).listen(0)
await new Promise((r) => srv.once('listening', r)); const port = srv.address().port
const reset = () => { for (const k of Object.keys(process.env)) if (/^(SITE_URL|SERVER_IP|RENDER_|RAILWAY_|KOYEB_|FLY_|HEROKU_|REPL|PROJECT_DOMAIN|VERCEL|CODESPACE|APP_URL|PUBLIC_URL|WEBSITE_)/.test(k)) delete process.env[k]; process.env.WEB_PORT = String(port) }
const real = globalThis.fetch; let n = 0
const ok = async (name, fn) => { try { reset(); await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
const { resolveSiteUrl, _clearIpCache } = await import('../lib/siteurl.js')

await ok('Pterodactyl/OptikLink: SERVER_IP عام + SERVER_PORT', async () => { process.env.SERVER_IP = '5.39.63.207'; process.env.SERVER_PORT = '5937'; delete process.env.WEB_PORT; const r = await resolveSiteUrl(); assert.equal(r.url, 'http://5.39.63.207:5937'); assert.equal(r.running, false) })
await ok('SERVER_IP داخلي → يكتشف IP العام من الإنترنت', async () => {
  process.env.SERVER_IP = '10.0.0.5'; globalThis.fetch = async () => ({ text: async () => '203.0.113.9\n' })
  const r = await resolveSiteUrl(); globalThis.fetch = real; assert.equal(r.url, `http://203.0.113.9:${port}`); assert(r.running) })
await ok('لا شيء متاح → url=null مع المنفذ (لا ينهار)', async () => {
  _clearIpCache(); const f = globalThis.fetch; globalThis.fetch = async () => { throw new Error('offline') }
  const r = await resolveSiteUrl(); globalThis.fetch = f; assert.equal(r.url, null); assert.equal(r.port, port) })

await ok('startSiteLink: يضع global.siteLink عندما يعمل الموقع فقط', async () => {
  const { startSiteLink } = await import('../lib/siteurl.js')
  process.env.SERVER_IP = '5.39.63.207'; delete global.siteLink
  const run = startSiteLink({ delayMs: 3600_000, everyMs: 3600_000 }); await run(); assert.equal(global.siteLink, `http://5.39.63.207:${port}`)
  process.env.WEB_PORT = '1'; await run(); assert.equal(global.siteLink, null, 'لا رابط إن لم يعمل الموقع') })
console.log(n, 'اختبارات'); srv.close(); process.exit(process.exitCode || 0)
