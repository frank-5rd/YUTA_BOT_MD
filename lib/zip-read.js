// قارئ zip صغير بلا اعتماديات (zlib فقط): يدعم stored/deflate، ويحمي من zip-bomb ومسارات الاختراق.
import zlib from 'zlib'

export class ZipError extends Error { constructor(code, msg) { super(msg || code); this.code = code } }

export function readZip(buf, { maxFiles = 800, maxTotal = 60 * 1024 * 1024, maxEntry = 25 * 1024 * 1024 } = {}) {
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new ZipError('not-a-zip', 'ليس ملف zip صالحاً')
  const count = buf.readUInt16LE(eocd + 10), cdOff = buf.readUInt32LE(eocd + 16)
  if (count === 0xffff || cdOff === 0xffffffff) throw new ZipError('zip64', 'ملفات zip64 غير مدعومة')
  if (count > maxFiles) throw new ZipError('too-many', `عدد الملفات (${count}) أكبر من الحد (${maxFiles})`)
  const out = []; let p = cdOff, total = 0
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new ZipError('corrupt', 'ملف zip تالف')
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10)
    const comp = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24)
    const nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42)
    const name = buf.toString('utf8', p + 46, p + 46 + nl)
    p += 46 + nl + el + cl
    if (name.endsWith('/')) continue                                       // مجلد
    if (flags & 1) throw new ZipError('encrypted', 'الملف مشفّر بكلمة سر')
    if (size > maxEntry) throw new ZipError('entry-too-big', `الملف ${name} أكبر من الحد`)
    if (buf.readUInt32LE(lo) !== 0x04034b50) throw new ZipError('corrupt', 'ملف zip تالف')
    const start = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28)
    const raw = buf.subarray(start, start + comp)
    let data
    if (method === 0) data = Buffer.from(raw)
    else if (method === 8) { try { data = zlib.inflateRawSync(raw, { maxOutputLength: maxEntry }) } catch { throw new ZipError('corrupt', `تعذر فك ${name}`) } }
    else throw new ZipError('method', `طريقة ضغط غير مدعومة (${method})`)
    if (data.length !== size) throw new ZipError('corrupt', `حجم غير مطابق للملف ${name}`)
    total += data.length; if (total > maxTotal) throw new ZipError('too-big', 'حجم المحتوى بعد الفك أكبر من الحد')
    out.push({ name, data })
  }
  return out
}

/** ينظّف مسارات الـ zip: يمنع .. والمسارات المطلقة، ويتجاهل ملفات النظام، ويزيل المجلد الجذري الوحيد إن وُجد. */
export function cleanZipEntries(entries, { stripRoot = true } = {}) {
  let list = []
  for (const e of entries) {
    let n = e.name.replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/^\/+/, '')
    const segs = n.split('/')
    if (!n || segs.some((s) => s === '..' || s === '' || s.includes('\0'))) continue
    if (segs[0] === '__MACOSX' || /(^|\/)(\.DS_Store|Thumbs\.db)$/.test(n)) continue
    list.push({ path: n, data: e.data })
  }
  if (stripRoot && list.length && list.every((f) => f.path.includes('/')) && new Set(list.map((f) => f.path.split('/')[0])).size === 1)
    list = list.map((f) => ({ path: f.path.split('/').slice(1).join('/'), data: f.data }))
  return list
}
