import fetch from 'node-fetch'
import { instagramDownload, instagramMedia, toBuffer } from '../lib/shizuka-api.js'
import { buildMediaMessage } from '../lib/media-kind.js'
import { reportError } from '../lib/health.js'
const handler = async (m, { args, conn, usedPrefix, command }) => {
  try {

    if (!args[0]) {
      return conn.reply(
        m.chat,
        `🔗 يـجـب إدخـال رابـط إنـسـتـغـرام صـالـح

مـثـال: ${usedPrefix + command} https://www.instagram.com/...`,
        m
      )
    }

    let data = []

    if (m.react) await m.react('🕒')

    const media = await instagramMedia(args[0]).catch(() => null)
    if (media) data = [media]

    // احتياطي: المكتبات/الواجهات القديمة
    if (!data.length) {
      try { data = (await instagramDownload(args[0])).map(url => ({ type: /\.(jpe?g|png|webp)/i.test(url) ? 'image' : 'video', url })) } catch {}
    }

    if (!data.length) {
      if (m.react) await m.react('✖️')
      return conn.reply(
        m.chat,
        `❌ لا يـمـكـن الـحـصـول عـلـى مـحـتـوى الـرابـط
تـأكـد مـن صـحـة الـرابـط`,
        m
      )
    }

    // النوع يُحدَّد من بايتات الملف الحقيقية لا من اسم الرابط: الصورة تُرسل صورة والفيديو فيديو (ويُحوَّل إلى mp4 إن لزم)
    let sent = 0
    for (const item of data) {
      try {
        const buf = await toBuffer(item.url)
        const { content } = await buildMediaMessage(buf, { hint: item.type, caption: '✅ تـم الـتـحـمـيـل', fileName: 'instagram' })
        await conn.sendMessage(m.chat, content, { quoted: m })
        sent++
      } catch (e) { console.error('[instagram] تعذر إرسال عنصر:', e?.message) }
    }
    if (!sent) throw new Error('فشل تحميل كل عناصر الرابط')
    if (m.react) await m.react('✔️')

  } catch (error) {
    if (m.react) await m.react('✖️')
    await reportError({ conn, m, plugin: 'dls-ig.js', command, error })   // المطور يعرف السبب، والمستخدم يرى رسالته المعتادة
    await m.reply(`❌ تـعـذّر الـتـحـمـيـل حـالـيـاً، جـرّب مـرة أخـرى بـعـد قـلـيـل`)
  }
}

handler.command = ['instagram', 'ig', 'انستا', 'انستغرام']
handler.tags = ['descargas']
handler.help = ['instagram', 'ig']

export default handler