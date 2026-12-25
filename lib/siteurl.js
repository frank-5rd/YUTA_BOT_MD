// رابط موقع البوت = http://IP-السيرفر:المنفذ فقط.
// IP: من SERVER_IP إن كان عاماً (لوحات Pterodactyl/OptikLink)، وإلا يُكتشف IP السيرفر العام من الإنترنت.
import http from 'http'

export const webPort = () => Number(process.env.WEB_PORT || process.env.SERVER_PORT || process.env.PORT || 3000)
const isPrivate = (ip) => !ip || /^(0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|::|localhost)/.test(ip)

let ipCache = { v: null, t: 0 }
export const _clearIpCache = () => { ipCache = { v: null, t: 0 } }
async function publicIp() {
  if (ipCache.v && Date.now() - ipCache.t < 10 * 60_000) return ipCache.v
  for (const u of ['https://api.ipify.org', 'https://ifconfig.me/ip', 'https://icanhazip.com']) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(3500) }); const ip = (await r.text()).trim()
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) { ipCache = { v: ip, t: Date.now() }; return ip }
    } catch {}
  }
  return null
}
function localCheck(port) {   // هل الموقع يعمل فعلاً داخل السيرفر؟
  return new Promise((res) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/api/stats', timeout: 2000 }, (r) => { r.resume(); res(r.statusCode === 200) })
    req.on('timeout', () => { req.destroy(); res(false) }); req.on('error', () => res(false))
  })
}

function portInfo() {
  for (const k of ['WEB_PORT', 'SERVER_PORT', 'PORT']) if (process.env[k]) return { port: Number(process.env[k]), source: k }
  return { port: 3000, source: 'default' }
}
function openUrl(url) {   // يجرب فتح الرابط العام من داخل السيرفر نفسه
  return new Promise((res) => {
    try { const req = http.get(url + '/api/stats', { timeout: 3000 }, (r) => { r.resume(); res(r.statusCode === 200) }); req.on('timeout', () => { req.destroy(); res(false) }); req.on('error', () => res(false)) } catch { res(false) }
  })
}

/** يرجع { url|null, ip, ipSource, port, portSource, running, selfCheck, alts[] } */
export async function resolveSiteUrl() {
  const { port, source: portSource } = portInfo(); const running = await localCheck(port)
  const envIp = !isPrivate(process.env.SERVER_IP) ? process.env.SERVER_IP : null
  const netIp = envIp ? null : await publicIp()
  const ip = envIp || netIp; const ipSource = envIp ? 'SERVER_IP' : netIp ? 'internet' : null
  const url = ip ? `http://${ip}:${port}` : null
  // بدائل للتجربة: كل IP ممكن × كل منفذ ممكن
  const ips = new Set([envIp, netIp || (envIp ? await publicIp() : null)].filter(Boolean))
  const ports = new Set(['WEB_PORT', 'SERVER_PORT', 'PORT'].map((k) => Number(process.env[k])).filter(Boolean))
  const alts = []; for (const i of ips) for (const q of ports) { const u = `http://${i}:${q}`; if (u !== url) alts.push(u) }
  return { url, ip, ipSource, port, portSource, running, selfCheck: url ? await openUrl(url) : false, alts }
}

/** يحسب رابط الموقع في الخلفية ويضعه في global.siteLink ليظهر في قائمة الأوامر (بعد أن يعمل الموقع فعلاً). لا يؤخّر أي رد. */
export function startSiteLink({ delayMs = 20_000, everyMs = 20 * 60_000 } = {}) {
  const run = async () => { try { const r = await resolveSiteUrl(); global.siteLink = r.url && r.running ? r.url : null } catch {} }
  const t0 = setTimeout(run, delayMs); t0.unref?.(); const t = setInterval(run, everyMs); t.unref?.()
  return run
}
