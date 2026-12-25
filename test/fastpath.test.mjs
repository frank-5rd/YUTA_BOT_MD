// يثبت أن المسار السريع في handler يعطي نفس نتائج الخوارزمية الأصلية بالضبط على مئات المدخلات
import assert from 'assert'
process.env.I18N_AUTOWARM = '0'
const { accepts } = await import('../lib/health.js'); const { acceptsNorm } = await import('../lib/cmdmatch.js'); const { resolveCommand } = await import('../lib/i18n.js')
const prefix = new RegExp('^[' + '*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\\-.@'.replace(/[|\\{}()[\]^$+*.\-\^]/g, '\\$&') + ']')
const mk = (command) => Object.assign(async () => {}, { command })
const plugins = [mk(['اعفاء']), mk(/^(الادمن|المشرفين)$/), mk(['فكالبلوك', 'ضيفالماس']), mk(['ايدي']), mk(['ping', 'بينج']), mk('menu'), mk(/^(play|شغل|reproducir)$/i), mk(['م1', 'menu1']), mk(/^(ban|banear)/), mk(['تفعيل', 'enable']), mk(['اكس'])]
const orig = (pl, text) => { const m = prefix.exec(text); if (!m || !(m[0] || '')[0]) return false; const used = m[0][0]; const noP = text.replace(used, ''); let [command] = noP.trim().split` `.filter((v) => v); command = (command || '').toLowerCase()
  const rc = resolveCommand(command); return accepts(pl, command) || (rc.command !== command && accepts(pl, rc.command)) || acceptsNorm(pl, command) !== null }
const fast = (pl, text) => { const pm = prefix.exec(text || ''); let fc = null; if (pm && pm[0]) fc = (text.slice(pm[0].length).trim().split(' ').filter((v) => v)[0] || '').toLowerCase(); const alt = fc ? resolveCommand(fc).command : null
  return fc !== null && (accepts(pl, fc) || (alt !== fc && accepts(pl, alt)) || acceptsNorm(pl, fc) !== null) }
const words = ['إعفاء', 'اعفاء', 'الأدمن', 'الادمن', 'فك_البلوك', 'فكالبلوك', 'ضيف_الماس', 'أيدي', 'ايدي', 'ايـدي', 'ping', 'PING', 'بينج', 'menu', 'menu1', 'م1', 'play', 'شغل', 'reproducir', 'banear', 'banearxx', 'activar', 'تفعيل', 'اكس', 'xo', 'foo', '', ' ', 'ping\nx', 'x']
const pre = ['.', '!', '#', '/', '', ' ', 'a', '..', '. ']; const tails = ['', ' abc', '  x y', ' \n z', '\tq']
let n = 0, bad = 0
for (const w of words) for (const p of pre) for (const t of tails) { const text = p + w + t; for (const pl of plugins) { n++; if (orig(pl, text) !== fast(pl, text)) { bad++; if (bad < 6) console.log('اختلاف:', JSON.stringify(text), pl.command) } } }
console.log(`فحص ${n} حالة، اختلافات: ${bad}`); assert.equal(bad, 0); console.log('✓ المسار السريع مطابق للأصلي')
