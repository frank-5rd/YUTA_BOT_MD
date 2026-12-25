import fetch from 'node-fetch'
import FormData from 'form-data'

let handler = async (m, { conn, usedPrefix, command }) => {
  const quoted = m.quoted ? m.quoted : m
  const mime = quoted.mimetype || quoted.msg?.mimetype || ''

  // التحقق من أن الملف صورة JPG أو PNG
  if (!/image\/(jpe?g|png)/i.test(mime)) {
    await conn.sendMessage(m.chat, { react: { text: '❗', key: m.key } })
    return m.reply(
      `*🏮 قم بإرسال أو الرد على صورة*\n\n📌 *الاستخدام:*\n${usedPrefix + command}`
    )
  }

  try {
    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

    const media = await quoted.download()
    const ext = mime.split('/')[1]
    const filename = `محسنة_${Date.now()}.${ext}`

    const form = new FormData()
    form.append('image', media, { filename, contentType: mime })
    form.append('scale', '2')

    const headers = {
      ...form.getHeaders(),
      'accept': 'application/json',
      'x-client-version': 'web',
      'x-locale': 'ar'
    }

    const res = await fetch('https://api2.pixelcut.app/image/upscale/v1', {
      method: 'POST',
      headers,
      body: form
    })

    const json = await res.json()

    if (!json?.result_url || !json.result_url.startsWith('http')) {
      throw new Error('لم يتم الحصول على الصورة المحسّنة من السيرفر.')
    }

    const resultBuffer = await (await fetch(json.result_url)).buffer()

    await conn.sendMessage(
      m.chat,
      {
        image: resultBuffer,
        caption: `━━━╄━✾ 「🥂」 ✾━╃━━━
✨ *تم تحسين جودة الصورة بنجاح*
📈 دقة أعلى وتفاصيل أوضح  
🖼️ *مناسبة للصور غير الواضحة أو القديمة*
━━━╄━✾ 「🥂」 ✾━╃━━━
`.trim()
      },
      { quoted: m }
    )

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } })
  } catch (err) {
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } })
    console.error(err)
    m.reply(`❌ *فشل تحسين الصورة، جـرّب بـصـورة أخـرى*`)
  }
}

handler.help = ['hd']
handler.tags = ['tools', 'image']
handler.command = ['mejorar', 'hd', 'تحسين', 'جودة', 'جوده']

export default handler