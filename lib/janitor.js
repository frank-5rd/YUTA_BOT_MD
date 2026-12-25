// منظّف البوت: يحذف فقط ما هو مؤقت بالتأكيد، ولا يمس creds ولا قاعدة البيانات ولا مفاتيح الجلسات.
import fs from 'fs'
import path from 'path'

export const ensureDir = (d) => { try { fs.mkdirSync(d, { recursive: true }) } catch {} return d }

/** يحذف ملفات/مجلدات أقدم من maxAgeMs داخل dir (لا يتعدى dir). يرجع عدد المحذوف */
export function cleanDir(dir, maxAgeMs, filter = () => true) {
  let n = 0
  try {
    const now = Date.now()
    for (const f of fs.readdirSync(dir)) {
      const fp = path.join(dir, f)
      try { const st = fs.statSync(fp); if (now - st.mtimeMs > maxAgeMs && filter(f, st)) { fs.rmSync(fp, { recursive: true, force: true }); n++ } } catch {}
    }
  } catch {}
  return n
}
/** يحذف المجلدات الفارغة داخل dir (دون dir نفسه) */
export function pruneEmptyDirs(dir) {
  let n = 0
  try {
    for (const f of fs.readdirSync(dir)) {
      const fp = path.join(dir, f)
      try { if (fs.statSync(fp).isDirectory()) { n += pruneEmptyDirs(fp); if (!fs.readdirSync(fp).length) { fs.rmdirSync(fp); n++ } } } catch {}
    }
  } catch {}
  return n
}
/** يقصّ ملفات السجل الضخمة بدل تركها تنمو */
export function capLogs(dir, maxBytes = 2 * 1024 * 1024) {
  let n = 0
  try { for (const f of fs.readdirSync(dir)) { const fp = path.join(dir, f); try { const st = fs.statSync(fp); if (st.isFile() && st.size > maxBytes) { const buf = fs.readFileSync(fp); fs.writeFileSync(fp, buf.subarray(buf.length - Math.floor(maxBytes / 2))); n++ } } catch {} } } catch {}
  return n
}

/**
 * يبدأ التنظيف الدوري. root = مجلد المشروع.
 * يرجع { runOnce, stats } حيث stats تُظهر ما نُظِّف (يعرضه أمر .فحص).
 */
export function startJanitor({ root, sessionDirs = [], onClean = () => {}, everyMs = 4 * 60 * 1000, log = () => {} }) {
  const stats = { runs: 0, files: 0, dirs: 0, last: 0 }
  const runOnce = () => {
    let files = 0, dirs = 0
    files += cleanDir(path.join(root, 'tmp'), 3 * 60 * 1000)
    dirs += pruneEmptyDirs(path.join(root, 'tmp'))
    files += cleanDir(path.join(root, 'logs'), 24 * 3600 * 1000) + capLogs(path.join(root, 'logs'))
    for (const d of sessionDirs) {                                         // ملفات .tmp المتروكة من الكتابة الذرية فقط
      const base = path.join(root, d)
      files += cleanDir(base, 10 * 60 * 1000, (f, st) => st.isFile() && /\.tmp$/.test(f))
      try { for (const sub of fs.readdirSync(base)) files += cleanDir(path.join(base, sub), 10 * 60 * 1000, (f, st) => st.isFile() && /\.tmp$/.test(f)) } catch {}
    }
    try { onClean() } catch {}
    stats.runs++; stats.files += files; stats.dirs += dirs; stats.last = Date.now()
    if (files || dirs) log(files, dirs)
    return { files, dirs }
  }
  const t = setInterval(runOnce, everyMs); t.unref?.()
  const t0 = setTimeout(runOnce, 30 * 1000); t0.unref?.()
  return { runOnce, stats }
}

/** حارس الذاكرة: خطوتان قبل إعادة التشغيل (تنظيف+GC ثم ثلاث قراءات متتالية فوق الحد) ولا يعيد التشغيل قبل 10 دقائق من الإقلاع */
export function startMemoryGuard({ limitRssMB, onTrim = () => {}, onRestart, intervalMs = 60_000, minUptimeS = 600 }) {
  let over = 0
  const t = setInterval(async () => {
    const rss = process.memoryUsage().rss / 1048576
    if (rss < limitRssMB * 0.85) { over = 0; return }
    try { onTrim(); global.gc?.() } catch {}                              // تخفيف مبكر عند 85%
    const after = process.memoryUsage().rss / 1048576
    if (after < limitRssMB) { over = 0; return }
    if (++over >= 3 && process.uptime() > minUptimeS) { try { await onRestart(after) } catch {} }
  }, intervalMs); t.unref?.()
  return t
}
