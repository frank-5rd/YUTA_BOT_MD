// حفظ/حذف ملفات البلجنات من واتساب (للمطور فقط): تنظيف الاسم ومنع الخروج من مجلد plugins، وفحص صياغة الكود قبل حفظه.
import fs from 'fs'
import os from 'os'
import path from 'path'
import { spawnSync } from 'child_process'

const DIR = 'plugins'
export function pluginPath(name) {
  const base = String(name || '').trim().replace(/\.js$/i, '')
  if (!base || base.length > 80 || !/^[\w\u0600-\u06FF][\w\u0600-\u06FF.-]*$/.test(base) || base.includes('..')) throw '〘 ❗ 〙 اسم الملف غير صالح (حروف وأرقام وشرطات فقط)'
  const full = path.resolve(DIR, `${base}.js`)
  if (path.dirname(full) !== path.resolve(DIR)) throw '〘 ❗ 〙 اسم الملف غير صالح'
  return { full, rel: path.join(DIR, `${base}.js`) }
}
/** يفحص صياغة ESM دون تشغيلها. يرجع null إن سليم أو نص الخطأ */
export function syntaxError(code) {
  const tmp = path.join(os.tmpdir(), `yuta-check-${process.pid}-${Date.now()}.mjs`)
  try { fs.writeFileSync(tmp, code, 'utf8'); const r = spawnSync(process.execPath, ['--check', tmp], { timeout: 8000, encoding: 'utf8' }); return r.status === 0 ? null : String(r.stderr || '').split('\n').find((l) => /Error/.test(l)) || 'خطأ في الصياغة' } finally { try { fs.unlinkSync(tmp) } catch {} }
}
export const ensurePluginsDir = () => fs.mkdirSync(DIR, { recursive: true })
