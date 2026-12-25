// توحيد كتابة اسم الأمر: الهمزات (أإآ→ا) والتاء المربوطة والألف المقصورة والتشكيل والتطويل والشرطات السفلية والعلوية.
// فيعمل .إعفاء و.اعفاء و.فك_البلوك و.فكالبلوك على نفس البلجن دون تعديل كل بلجن.
const RE_STRIP = /[\u0640\u064B-\u065F\u0670_\-]/g
export const normCmd = (s) => String(s).replace(RE_STRIP, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase()
// صيغ المرشّحة للتعابير النمطية: توحيد الحروف مع الإبقاء على الفواصل أو تبديلها أو حذفها (فالتعبير قد يكتب «تيك-صوت» والمستخدم «تيك_صوت»)
const variants = (typed) => { const k = String(typed).replace(/[\u0640\u064B-\u065F\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); return [...new Set([k, k.replace(/_/g, '-'), k.replace(/-/g, '_'), k.replace(/[_-]/g, '')])] }
export const _variants = variants
const isRe = (v) => Object.prototype.toString.call(v) === '[object RegExp]'

const cache = new WeakMap()
function metaOf(plugin) {
  let m = cache.get(plugin)
  if (!m || m.src !== plugin.command) {
    const list = Array.isArray(plugin.command) ? plugin.command : plugin.command === undefined ? [] : [plugin.command]
    const strs = new Map(); const res = []
    for (const c of list) { if (typeof c === 'string') strs.set(normCmd(c), c); else if (isRe(c)) res.push(c) }
    m = { src: plugin.command, strs, res }; cache.set(plugin, m)
  }
  return m
}
/** يرجع الاسم الذي يقبله البلجن (الأصلي إن تطابقت النصوص بعد التوحيد، وإلا الاسم الموحّد للتعابير النمطية) أو null */
export function acceptsNorm(plugin, typed) {
  const n = normCmd(typed); if (!n || n === typed) return null          // لا جديد: الكتابة موحّدة أصلاً وفُحصت قبلاً
  const m = metaOf(plugin)
  if (m.strs.has(n)) return m.strs.get(n)
  if (m.res.length) for (const v of variants(typed)) for (const r of m.res) { r.lastIndex = 0; if (r.test(v)) return v }
  return null
}
