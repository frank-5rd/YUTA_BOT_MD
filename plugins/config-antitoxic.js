// قاموس الألفاظ المسيئة (عربي + أشهر الكلمات الأجنبية). الكلمات تُكتب بعد التوحيد: بدون تشكيل، (أ إ آ → ا) (ى → ي) (ة → ه)
const WORDS = [
  'كلب', 'كلبه', 'كلاب', 'ابن\\s*ال?كلب', 'ابن\\s*ال?حرام', 'ولد\\s*ال?حرام', 'ابن\\s*ال?زانيه', 'ابن\\s*ال?متناك[ه]?',
  'حمار', 'حماره', 'غبي', 'غبيه', 'احمق', 'تافه', 'تافهه', 'حقير', 'حقيره', 'وسخ', 'وسخه', 'قذر', 'قذره', 'حيوان', 'خنزير', 'زباله',
  'معفن', 'ابله', 'معتوه', 'لعين', 'ملعون',
  'منيوك', 'منيوكه', 'شرموط', 'شرموطه', 'عرص', 'قحبه', 'عاهره', 'ديوث', 'خول', 'لوطي', 'متناك', 'متناكه',
  'كس\\s*ام[كه]', 'كس\\s*اخت[كه]', 'كسمك', 'كسختك', 'طيزك', 'زبي', 'زبك', 'نيك\\s*ام[كه]',
  'fuck(ing|er)?', 'shit', 'bitch', 'cunt', 'dick', 'motherfucker', 'bastard', 'asshole'
]
const AR = '\\u0621-\\u064A'
const toxicRegex = new RegExp(`(?<![${AR}a-z])(?:${WORDS.join('|')})(?![${AR}a-z])`, 'i')
const normalizeAr = (t = '') => String(t).toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/(.)\1{2,}/g, '$1$1')
  .replace(/[\u200B-\u200F\u202A-\u202E]/g, '')

export async function before(m, {isAdmin, isOwner}) {
if (m.isBaileys && m.fromMe) return !0
if (!m.isGroup) return !1
let user = global.db.data.users[m.sender]
let chat = global.db.data.chats[m.chat]
const isToxic = toxicRegex.exec(normalizeAr(m.text))

if (isToxic && chat.antiToxic && !isOwner && !isAdmin) {
user.warn += 1
if (!(user.warn >= 4))
await m.reply(`${user.warn == 1 ? `لـا 😠 *@${m.sender.split`@`[0]}*` : `*@${m.sender.split`@`[0]}*`}, قـول الـكـلـمـة (${isToxic[0]}) مـمـنـوع *${user.warn}/4* تـحـذيـر`, false, {mentions: [m.sender]})
}

if (user.warn >= 4) {
user.warn = 0
await m.reply(`⭐ لـقـد حـذرتـك *@${m.sender.split`@`[0]}*، تـجـاوزت الـأـربـع تـحـذيـرات لـذلـك سـيـتـم حـذفـك مـن هـذه الـمـجـمـوعـة`, false, { mentions: [m.sender], })
user.banned = false
await this.groupParticipantsUpdate(m.chat, [m.key.participant || m.sender], "remove")
}
return !1

}
