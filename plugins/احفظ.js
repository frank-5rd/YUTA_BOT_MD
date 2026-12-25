import fs from 'fs'
import { pluginPath, syntaxError } from '../lib/devfiles.js'

// يحفظ نص الرسالة المردود عليها (أو ملف .js) كبلجن باسم تحدده. يرفض الكود الذي فيه خطأ صياغة فلا يكسر البوت.
const handler = async (m, { text }) => {
  if (!text) return m.reply(`〘 ❗ 〙 يرجى إدخال اسم الملف بعد الأمر`)
  const { full, rel } = pluginPath(text)
  const q = m.quoted || m
  const mime = q.mimetype || ''
  let content
  if (q.text) content = q.text.trim()
  else if (mime === 'application/javascript' && q.download) content = (await q.download()).toString('utf8').trim()
  else if (!mime) throw `〘 ❗ 〙 يرجى الرد على رسالة نصية أو مستند ليتم حفظه كملف`
  else throw `〘 ❗ 〙 الملف المرفق غير مدعوم.`
  if (!content) throw `〘 ❗ 〙 النص المستلم فارغ.`
  const err = syntaxError(content)
  if (err) throw `〘 ❗ 〙 لم يُحفظ الملف: خطأ في الصياغة\n${err}`
  fs.writeFileSync(full, content, 'utf8')
  m.reply(`〘 ✅ 〙 تم حفظ الملف بنجاح: "${rel}"`)
}
handler.help = ['احفظ']
handler.tags = ['owner']
handler.command = ['احفظ']
handler.rowner = true

export default handler
