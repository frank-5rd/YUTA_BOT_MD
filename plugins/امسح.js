import fs from 'fs'
import { pluginPath } from '../lib/devfiles.js'

// يحذف ملف بلجن باسمه.
const handler = async (m, { text }) => {
  if (!text) return m.reply(`〘 ❗ 〙 يرجى إدخال اسم الملف بعد الأمر`)
  const { full, rel } = pluginPath(text)
  if (!fs.existsSync(full)) throw `〘 ❗ 〙 الملف "${rel}" غير موجود لحذفه`
  fs.unlinkSync(full)
  m.reply(`〘 ✅ 〙 تم حذف الملف بنجاح: "${rel}"`)
}
handler.help = ['امسح']
handler.tags = ['owner']
handler.command = ['امسح']
handler.rowner = true

export default handler
