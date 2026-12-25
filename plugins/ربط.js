// رمز دخول لوحة التحكم على الموقع. الأمر بالعربي أو بالإسبانية (vincular / link) والرد بلغة الأمر.
import { issueOtp } from '../lib/webrpc.js'
let handler = async (m, { conn, usedPrefix }) => {
  const number = String(m.sender).split('@')[0].split(':')[0]
  const code = issueOtp(number)
  const site = global.siteUrl ? `\n🌐 ${global.siteUrl}` : ''
  await conn.reply(m.chat, `🔐 *رمز دخول لوحة التحكم*\n\n\`${code}\`\n\nصالح لمدة 5 دقائق ولمرة واحدة. لا تشاركه مع أحد.${site}`, m)
}
handler.help = ['ربط', 'link']
handler.tags = ['tools']
handler.command = /^(ربط|link|vincular)$/i
handler.private = true
export default handler
