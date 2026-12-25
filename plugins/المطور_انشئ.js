import fs from 'fs'
import path from 'path'

let handler = async (m, { text }) => {
  if (!text) {
    return m.reply(`
❌ استخدم الأمر هكذا:

.انشئ مجلد tmp
.انشئ ملف test.js
.انشئ ملف test.txt مرحبا
    `.trim())
  }

  const args = text.split(' ')
  const type = args.shift()
  const name = args.shift()
  const content = args.join(' ') || ''

  if (!type || !name) {
    return m.reply('❌ لازم تحدد النوع والاسم')
  }

  const targetPath = path.join(process.cwd(), name)

  try {
    // 📁 إنشاء مجلد
    if (type === 'مجلد') {
      if (fs.existsSync(targetPath)) {
        return m.reply('⚠️ المجلد موجود مسبقًا')
      }
      fs.mkdirSync(targetPath, { recursive: true })
      return m.reply(`✅ تم إنشاء المجلد: ${name}`)
    }

    // 📄 إنشاء ملف
    if (type === 'ملف') {
      if (fs.existsSync(targetPath)) {
        return m.reply('⚠️ الملف موجود مسبقًا')
      }
      fs.writeFileSync(targetPath, content || '')
      return m.reply(`✅ تم إنشاء الملف: ${name}`)
    }

    return m.reply('❌ النوع غير معروف (استخدم: مجلد / ملف)')
  } catch (e) {
    return m.reply('❌ خطأ:\n' + e.message)
  }
}

handler.help = ['انشئ']
handler.tags = ['owner']
handler.command = /^انشئ$/i
handler.owner = true

export default handler