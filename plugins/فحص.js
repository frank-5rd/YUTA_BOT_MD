// للمطور فقط: فحص صحة البوت — البلجنات، الأعطال المسجّلة، الذاكرة، التنظيف، الترجمة. الأمر: .فحص  |  .chequeo
import { analyzePlugins, failureSummary } from '../lib/health.js'
import { budgets } from '../lib/resources.js'
import { getStats } from '../lib/i18n.js'
import { coverage } from '../lib/i18n-warm.js'
import { testProviders, providerHealth } from '../lib/ai.js'

const dur = (s) => `${Math.floor(s / 3600)}س ${Math.floor((s % 3600) / 60)}د`

let handler = async (m, { conn, args }) => {
  if (/^(ذكاء|ai|ia)$/i.test(args[0] || '')) {                               // فحص حيّ لمزودي الذكاء الاصطناعي
    await conn.reply(m.chat, '〘 ⏳ 〙 جارٍ اختبار مزودي الذكاء الاصطناعي...', m)
    const res = await testProviders()
    let t = '〘 🤖 〙 *فحص الذكاء الاصطناعي*\n\n' + res.map((r) => `${r.ok ? '✅' : '❌'} ${r.id} — ${r.ms}ms${r.ok ? '' : ' — ' + (r.err || '')}`).join('\n')
    t += res.some((r) => r.ok) ? '' : '\n\n⚠️ لا يعمل أي مزود. أضف مفتاحاً مجانياً في .env (GROQ_API_KEY أو GEMINI_API_KEY أو OPENROUTER_API_KEY)'
    return conn.reply(m.chat, t, m)
  }
  const r = analyzePlugins(global.plugins || {}, global.pluginLoadErrors || {})
  const cov = coverage()
  if (/^(ترجمه|ترجمة|idioma)$/i.test(args[0] || '')) return conn.reply(m.chat, `〘 🌐 〙 *تغطية الترجمة الإسبانية*\n\n${cov.translated}/${cov.total} سطر (${Math.round((cov.translated / Math.max(1, cov.total)) * 100)}%)\n\n${cov.missing.length ? 'أمثلة غير مترجمة:\n' + cov.missing.slice(0, 12).map((x) => '• ' + x.slice(0, 70)).join('\n') + '\n\nأرسل .تحضير_الترجمة لإكمالها' : '✅ كل النصوص مترجمة'}`, m)
  const mem = process.memoryUsage(); const b = budgets(); const tr = getStats(); const j = global.janitor?.stats
  const fails = failureSummary(5)
  let t = '〘 🩺 〙 *فحص البوت*\n\n'
  t += `⏱️ مدة التشغيل: ${dur(process.uptime())}\n`
  t += `💾 الذاكرة: ${(mem.rss / 1048576).toFixed(0)}MB من ${b.limitMB}MB (حد إعادة التشغيل ${b.restartRssMB}MB)\n`
  t += `🔌 البلجنات: ${Object.keys(global.plugins || {}).length} · مشاكل: ${r.problems.length} · معطّلة بالتكرار: ${r.dead.length}\n`
  if (j) t += `🧹 التنظيف: ${j.runs} دورة، ${j.files} ملف، ${j.dirs} مجلد فارغ\n`
  t += `🌐 تغطية الإسبانية: ${cov.translated}/${cov.total} (${Math.round((cov.translated / Math.max(1, cov.total)) * 100)}%)\n`
  t += `🌐 الترجمة: قاموس ${tr.dict} · محفوظ ${tr.auto} · ${tr.mtDown ? 'الترجمة الآلية متوقفة مؤقتاً' : 'الترجمة الآلية تعمل'}\n`
  t += `🎞️ ffmpeg: ${global.support?.ffmpeg ? '✅' : '❌'}\n`
  if (fails.length) t += `\n❌ آخر أعطال الأوامر:\n${fails.map((f) => `• .${f.command} (${f.plugin}) ×${f.count}${f.hint ? ' — ' + f.hint : ''}`).join('\n')}\n`
  else t += '\n✅ لا توجد أعطال أوامر منذ التشغيل\n'
  if (r.problems.length) t += `\n⚠️ مشاكل البلجنات:\n${r.problems.slice(0, 8).map((p) => `• ${p.file}: ${p.msg}`).join('\n')}\n`
  if (r.dead.length) t += `\n♻️ بلجنات لا تعمل بسبب تكرار الأوامر:\n${r.dead.slice(0, 8).map((d) => `• ${d.file} ← ${d.by.join(' , ')}`).join('\n')}\n`
  await conn.reply(m.chat, t.trim(), m)
}
handler.help = ['فحص']
handler.tags = ['owner']
handler.command = /^(فحص|chequeo)$/i
handler.rowner = true
export default handler
