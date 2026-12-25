// للمطور فقط: ارسل ملفاً (أو رُدّ على ملف) مع الأمر فيُرفع إلى مستودع GitHub الخاص بحسابك.
//   .جيتهاب                 ← يرفع الملف إلى جذر المستودع (أو GITHUB_DIR)
//   .جيتهاب مجلد/           ← داخل مجلد      |  .جيتهاب مجلد/اسم.txt ← بمسار واسم محددين
//   ملف zip يُفكّ ويُرفع محتواه في commit واحد (أضف كلمة «خام» لرفعه كما هو). الأسرار (.env, creds.json…) تُتجاهل دائماً.
// الإعداد في .env: GITHUB_TOKEN  GITHUB_REPO=owner/name  [GITHUB_BRANCH]  [GITHUB_DIR]
// المستودع غير الموجود يُنشأ تلقائياً (خاص؛ GITHUB_PRIVATE=0 لعام، GITHUB_AUTOCREATE=0 للتعطيل). الإنشاء يحتاج توكن classic بصلاحية repo.
import { uploadToGithub, githubConfig, GhError, ZipError } from '../lib/github-upload.js'
import { envInfo } from '../lib/env.js'

const MSG = {
  'no-token': 'لم تضبط GITHUB_TOKEN في ملف .env',
  'no-repo': 'لم تضبط GITHUB_REPO في ملف .env (الصيغة: owner/repo)',
  'bad-token': 'التوكن غير صالح أو منتهي، أنشئ توكناً جديداً',
  forbidden: 'ليس للتوكن صلاحية الكتابة على هذا المستودع (Contents: Read and write)',
  'not-found': 'المستودع غير موجود أو لا صلاحية للتوكن عليه',
  'cannot-create': 'المستودع غير موجود وهذا التوكن لا يملك صلاحية إنشاء مستودعات. أنشئ توكن classic بصلاحية repo',
  'exists-invisible': 'المستودع موجود لكن هذا التوكن لا يراه. أنشئ توكن classic بصلاحية repo، أو امنح التوكن الوصول إليه',
  rate: 'تجاوزت حد طلبات GitHub، حاول بعد قليل',
  network: 'تعذر الاتصال بـ GitHub الآن',
  'too-big': 'الملف أكبر من الحد المسموح',
  secret: 'هذا الملف حساس ولن يُرفع',
  empty: 'لا توجد ملفات صالحة للرفع داخل الـ zip',
  'bad-path': 'مسار غير صالح',
  rejected: 'رفض GitHub الطلب',
}
const fmtErr = (e) => (e instanceof GhError || e instanceof ZipError) ? (MSG[e.code] || e.message) : 'حدث خطأ غير متوقع'

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m
  const msg = q.msg || q
  const mime = msg.mimetype || q.mimetype || ''
  const cfg = githubConfig()

  if (!mime || typeof q.download !== 'function') {
    const ok = (b) => (b ? '✅' : '❌')
    return m.reply(`〘 📤 〙 *الرفع إلى GitHub*\n\nأرسل ملفاً (أو رُدّ عليه) مع الأمر:\n${usedPrefix}${command}  ← إلى جذر المستودع\n${usedPrefix}${command} مجلد/  ← داخل مجلد\n${usedPrefix}${command} مجلد/اسم.txt  ← بمسار واسم محددين\nملف zip يُفكّ ويُرفع محتواه في commit واحد (أضف كلمة خام لرفعه كما هو)\n\n⚙️ *الإعداد*\nالتوكن: ${ok(cfg.hasToken)}\nالمستودع: ${cfg.repo ? cfg.repo.owner + '/' + cfg.repo.repo : '❌'}\nالفرع: ${cfg.branch || 'main'}${!cfg.hasToken || !cfg.repo ? `\n\n🔎 ملف .env: ${envInfo.file ? 'تمت قراءته' : 'غير موجود بجانب البوت'}\nإن عدّلته فأعد تشغيل البوت (Restart) ليقرأ التغييرات` : ''}`)
  }

  const raw = args.some((a) => /^(raw|خام)$/i.test(a))
  const target = args.filter((a) => !/^(raw|خام)$/i.test(a)).join(' ').trim()
  const fileName = msg.fileName || q.fileName || `file-${Date.now()}.${(mime.split('/')[1] || 'bin').split(';')[0]}`

  try {
    await m.reply('〘 ⏳ 〙 جارٍ الرفع إلى GitHub، انتظر قليلاً...')
    const buffer = await q.download()
    if (!buffer?.length) return m.reply('〘 ❗ 〙 تعذر تحميل الملف من واتساب، أعد إرساله وحاول مرة أخرى')
    const r = await uploadToGithub({ buffer, fileName, target, raw })

    let t = `〘 ✅ 〙 *تم الرفع إلى GitHub*\n\n📦 المستودع: ${r.owner}/${r.repo}\n🌿 الفرع: ${r.branch}\n📄 عدد الملفات: ${r.count}`
    if (r.created) t += '\n🆕 تم إنشاء المستودع تلقائياً'
    if (r.unchanged) t += '\n🟰 لا توجد تغييرات، المحتوى مطابق لما في المستودع'
    else if (r.updated) t += '\n♻️ تم تحديث ملف موجود'
    if (r.wasZip) t += '\n🗜️ تم فك الـ zip ورفع محتواه'
    t += `\n\n${r.names.map((n) => '• ' + n).join('\n')}${r.count > r.names.length ? `\n• ... +${r.count - r.names.length}` : ''}`
    if (r.skipped.length) t += `\n\n🔒 تم تجاهل ${r.skipped.length} ملف حساس: ${r.skipped.slice(0, 5).join(' , ')}`
    t += `\n\n🔗 ${r.repoUrl}${r.commitUrl ? '\n🔗 ' + r.commitUrl : ''}`
    await m.reply(t)
  } catch (e) {
    console.error('[github]', e?.code || '', e?.message)
    let t = `〘 ❗ 〙 *فشل الرفع*\n${fmtErr(e)}`
    const x = e?.extra
    if (x?.want) {
      t += `\n\nالمطلوب: ${x.want}\nحساب التوكن: ${x.me}`
      if (x.suggest?.length) t += `\n\n💡 هل تقصد:\n${x.suggest.map((n) => '• ' + n).join('\n')}\nصحّح GITHUB_REPO في .env ثم أعد التشغيل`
      else if (x.accessible?.length) t += `\n\nالمستودعات التي يراها التوكن:\n${x.accessible.map((n) => '• ' + n).join('\n')}`
      else t += '\n\nالتوكن لا يرى أي مستودع. الحل الأسهل: توكن classic من github.com/settings/tokens/new بصلاحية repo'
    }
    await m.reply(t)
  }
}
handler.help = ['جيتهاب']
handler.tags = ['owner']
handler.command = /^(جيتهاب|github|subirgithub)$/i
handler.rowner = true
export default handler
