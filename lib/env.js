// قراءة ملف .env تلقائياً في كل عمليات البوت (بلا مكتبات). تُستورد أول شيء في index.js وmain.js.
// القاعدة: لا يستبدل متغيراً موجوداً أصلاً (متغيرات لوحة الاستضافة تتقدم). يدعم التعليقات والاقتباس و export وCRLF.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

export function parseEnv(text) {
  const out = {}
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim(); if (!line || line.startsWith('#')) continue
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/); if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"') && v.length >= 2) || (v.startsWith("'") && v.endsWith("'") && v.length >= 2)) v = v.slice(1, -1)
    else v = v.replace(/\s+#.*$/, '')                       // تعليق بعد القيمة
    out[m[1]] = v
  }
  return out
}

export function loadEnv(files) {
  const here = path.dirname(fileURLToPath(import.meta.url))
  const list = files || [path.resolve('.env'), path.join(here, '..', '.env')]
  const file = list.find((f) => { try { return fs.statSync(f).isFile() } catch { return false } })
  if (!file) return { file: null, loaded: [] }
  const loaded = []
  try {
    for (const [k, v] of Object.entries(parseEnv(fs.readFileSync(file, 'utf8')))) if (process.env[k] === undefined || process.env[k] === '') { process.env[k] = v; loaded.push(k) }
  } catch (e) { console.error('[env] تعذّرت قراءة .env:', e.message) }
  return { file, loaded }
}
export const envInfo = loadEnv()
