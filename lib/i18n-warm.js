// تجهيز الترجمة الإسبانية مسبقاً لكل نصوص البوت (من داخل السيرفر، بلا حاجة لجهازك).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'
import { warm, getStats, _lineStatus } from './i18n.js'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const STR = /`(?:[^`\\]|\\[\s\S])*`|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g
const AR = /[\u0600-\u06FF]/

// ملفات للمطور فقط (يقرؤها بالعربية) ومقاطع كود وتعليقات التقطها المسح: لا تُحتسب ولا تُترجم
const DEV_ONLY = /^(?:lib\/(?:health|github|github-upload|zip-read|devfiles|i18n|i18n-warm|ai|env|telegram-installer|safeauth|resources|janitor|siteurl|uploader|media-kind|cmdmatch|webrpc|tg-shim|pairing)\.js|plugins\/(?:فحص|جيتهاب|احفظ|امسح|لغة-القروب|تحضير-الترجمة|\$|telegram-installer|المطور[_-].*|jadibot-.*)\.js)$/
// ملفات فيها قوائم بيانات داخلية (كلمات كشف السب، أسماء بديلة للخيارات): الكلمات المفردة فيها ليست رسائل
const DATA_FILES = /plugins\/config-(?:antitoxic|nable)\.js$/
const isCodeNoise = (l) => (l.match(/[\u0621-\u064A]/g) || []).length < 2 || /^\s*\/\//.test(l) || /[\\?\[\]]/.test(l) && !/\s/.test(l.trim()) || /^\s*[{}]?\s*(title|description|id|rowId|buttonId)\s*:/.test(l) || /\bid:\s*$/.test(l) || /^\s*(let|const|var|if|return|await)\b/.test(l)
export function collectLines(root = ROOT) {
  const files = ['handler.js']
  for (const d of ['plugins', 'lib']) { try { for (const f of fs.readdirSync(path.join(root, d))) if (f.endsWith('.js')) files.push(d + '/' + f) } catch {} }
  const lines = new Set()
  for (const f of files) {
    if (DEV_ONLY.test(f)) continue
    let src; try { src = fs.readFileSync(path.join(root, f), 'utf8') } catch { continue }
    for (const m of src.matchAll(STR)) {
      if (!AR.test(m[0])) continue
      // ${usedPrefix}x تصبح «.x» كما في الرسالة الفعلية (فيُستبدل اسم الأمر بالإسباني ولا يحتاج ترجمة)، وأي تعبير آخر يصبح رقماً (متغيّر)
      const s = m[0].slice(1, -1).replace(/\$\{\s*(?:usedPrefix|usedprefix|_p|prefix)\s*\}/g, '.').replace(/\$\{[^}]*\}/g, '1').replace(/\\n/g, '\n').replace(/\\(['"`\\])/g, '$1')
      for (const ln of s.split('\n')) if (AR.test(ln) && ln.length > 2 && ln.length < 600 && !isCodeNoise(ln) && !(DATA_FILES.test(f) && !/\s/.test(ln.trim()))) lines.add(ln)
    }
  }
  return [...lines]
}
let running = null
/** يشغّل التجهيز مرة واحدة في الخلفية. يرجع Promise بنتيجة {total, learned, secs}. */
export function warmAll({ delay = 600, onProgress } = {}) {
  if (running) return running
  const t0 = Date.now()
  running = warm(collectLines(), { delay, onProgress }).then((r) => ({ ...r, secs: Math.round((Date.now() - t0) / 1000), stats: getStats() })).finally(() => { running = null })
  return running
}
export const isWarming = () => !!running

/** نسبة الأسطر العربية في المصدر التي لها ترجمة إسبانية جاهزة (قاموس أو كاش) */
export function coverage(root = ROOT) {
  const lines = collectLines(root); const missing = []
  for (const l of lines) if (_lineStatus(l) === 'missing') missing.push(l)
  return { total: lines.length, translated: lines.length - missing.length, missing }
}
