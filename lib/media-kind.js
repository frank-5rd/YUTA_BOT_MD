// يحدد نوع الملف من بايتاته الحقيقية (وليس من اسم الرابط أو تخمين الـ API) ويجهّز رسالة واتساب الصحيحة:
// صورة ← image · فيديو ← video (mp4 قابل للتشغيل) · gif ← فيديو gifPlayback · صوت ← audio. بلا أي مكتبة خارجية.
const eq = (b, off, s) => b.length >= off + s.length && b.toString('latin1', off, off + s.length) === s

export function detectKind(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return { kind: 'unknown', mime: '', ext: '' }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { kind: 'image', mime: 'image/jpeg', ext: 'jpg' }
  if (buf[0] === 0x89 && eq(buf, 1, 'PNG')) return { kind: 'image', mime: 'image/png', ext: 'png' }
  if (eq(buf, 0, 'GIF8')) return { kind: 'gif', mime: 'image/gif', ext: 'gif' }
  if (eq(buf, 0, 'RIFF') && eq(buf, 8, 'WEBP')) return { kind: 'image', mime: 'image/webp', ext: 'webp' }
  if (eq(buf, 0, 'RIFF') && eq(buf, 8, 'WAVE')) return { kind: 'audio', mime: 'audio/wav', ext: 'wav' }
  if (eq(buf, 4, 'ftyp')) {
    const brand = buf.toString('latin1', 8, 12)
    if (/^(heic|heix|hevc|mif1|msf1)$/.test(brand)) return { kind: 'image', mime: 'image/heic', ext: 'heic' }
    if (brand === 'M4A ' || brand === 'M4B ') return { kind: 'audio', mime: 'audio/mp4', ext: 'm4a' }
    return { kind: 'video', mime: brand === 'qt  ' ? 'video/quicktime' : 'video/mp4', ext: brand === 'qt  ' ? 'mov' : 'mp4', mp4: brand !== 'qt  ' }
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return { kind: 'video', mime: 'video/webm', ext: 'webm' }
  if (eq(buf, 0, 'ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' }
  if (eq(buf, 0, 'OggS')) return { kind: 'audio', mime: 'audio/ogg', ext: 'ogg' }
  return { kind: 'unknown', mime: '', ext: '' }
}

const MAX_VIDEO = 95 * 1024 * 1024
const defaultConvert = async (buf, ext, gif = false) => {
  const { ffmpeg } = await import('./converter.js')
  const args = gif
    ? ['-movflags', 'faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-an']
    : ['-c:v', 'libx264', '-c:a', 'aac', '-pix_fmt', 'yuv420p', '-movflags', 'faststart', '-crf', '28', '-preset', 'veryfast']
  const r = await ffmpeg(buf, args, ext, 'mp4'); const data = r.data; await r.delete().catch(() => {}); return data
}

/**
 * يرجع { content, kind } جاهزاً لـ conn.sendMessage.
 * @param hint  تلميح من الـ API (image|video|audio) يُستعمل فقط إن تعذّر التعرف على الملف
 */
export async function buildMediaMessage(buf, { hint = '', caption = '', fileName = 'media', hasFfmpeg = !!global.support?.ffmpeg, convert = defaultConvert } = {}) {
  let info = detectKind(buf)
  if (info.kind === 'unknown') info = { kind: hint === 'image' ? 'image' : hint === 'audio' ? 'audio' : 'video', mime: '', ext: hint === 'image' ? 'jpg' : 'mp4', guessed: true }
  const cap = caption ? { caption } : {}
  if (info.kind === 'image') {
    if (info.ext === 'heic' && hasFfmpeg) { try { const r = await (await import('./converter.js')).ffmpeg(buf, ['-frames:v', '1'], 'heic', 'jpg'); const d = r.data; await r.delete().catch(() => {}); return { kind: 'image', content: { image: d, ...cap } } } catch {} }
    return { kind: 'image', content: { image: buf, ...cap } }
  }
  if (info.kind === 'audio') return { kind: 'audio', content: { audio: buf, mimetype: info.mime || 'audio/mpeg' } }
  if (info.kind === 'gif') {
    if (hasFfmpeg) { try { return { kind: 'gif', content: { video: await convert(buf, 'gif', true), mimetype: 'video/mp4', gifPlayback: true, ...cap } } } catch {} }
    return { kind: 'gif', content: { image: buf, ...cap } }
  }
  // فيديو: mp4 يُرسل كما هو، غير ذلك (webm/mov/mkv) يُحوَّل إلى mp4 قابل للتشغيل
  let data = buf
  if (!info.mp4 && !info.guessed && hasFfmpeg) { try { data = await convert(buf, info.ext || 'mp4') } catch {} }
  if (data.length > MAX_VIDEO) return { kind: 'document', content: { document: data, mimetype: 'video/mp4', fileName: `${fileName}.mp4`, ...cap } }
  return { kind: 'video', content: { video: data, mimetype: 'video/mp4', fileName: `${fileName}.mp4`, ...cap } }
}
