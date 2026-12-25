// ═══════════ قسم المضادات والإعدادات — تفعيل / تعطيل ═══════════
// الأوامر:  .تفعيل <الخاصية>   |   .تعطيل <الخاصية>
// (الأسماء الإنجليزية القديمة ما زالت تعمل كاختصارات: .enable antilink  /  .on antilink ...)

// توحيد الكتابة: يتجاهل الشرطة السفلية والمسافات وفروق الهمزة والتاء المربوطة
const norm = (s = '') => String(s).toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[_\-\s]/g, '')

// perm:  admin2 = مشرف (أو المالك) في المجموعة / المالك في الخاص
//        admin  = مشرف أو مالك داخل المجموعة   |  adminRow = مشرف أو مالك
//        owner / rowner = المالك / المالك الأساسي
const OPTIONS = [
  { id: 'welcome', label: 'الترحيب', perm: 'admin2', show: 'group',
    names: ['welcome', 'ترحيب', 'الترحيب'], apply: (c, on) => { c.chat.welcome = on } },
  { id: 'antilink', label: 'مضاد_الروابط', perm: 'admin', show: 'group',
    names: ['antilink', 'مضاد_الروابط', 'انتي_لينك'], apply: (c, on) => { c.chat.antiLink = on } },
  { id: 'antilink2', label: 'مضاد_الروابط2', perm: 'admin', show: 'group',
    names: ['antilink2', 'مضاد_الروابط2', 'مضاد_الروابط_2'], apply: (c, on) => { c.chat.antiLink2 = on } },
  { id: 'antifake', label: 'مضاد_الوهمي', perm: 'admin', show: 'group',
    names: ['antifake', 'sololatinos', 'sololatino', 'onlylatinos', 'onlylat', 'antiarabe', 'مضاد_الوهمي', 'مضاد_الارقام'], apply: (c, on) => { c.chat.onlyLatinos = on } },
  { id: 'antitraba', label: 'مضاد_التخريب', perm: 'admin', show: 'group',
    names: ['antitraba', 'مضاد_التخريب'], apply: (c, on) => { c.chat.antiTraba = on } },
  { id: 'antitoxic', label: 'مضاد_السب', perm: 'admin', show: 'group',
    names: ['antitoxic', 'مضاد_السب', 'مضاد_الشتائم', 'انتي_سبام'], apply: (c, on) => { c.chat.antiToxic = on } },
  { id: 'antistatus', label: 'مضاد_الحالات', perm: 'admin', show: 'group',
    names: ['antistatus', 'anti_status', 'مضاد_الحالات', 'انتي_حالة'], apply: (c, on) => { c.chat.antiStatus = on } },
  { id: 'antisticker', label: 'مضاد_الملصقات', perm: 'admin', show: 'group',
    names: ['antisticker', 'antistickers', 'antipegatina', 'مضاد_الملصقات', 'مضاد_الستيكر'], apply: (c, on) => { c.chat.antiSticker = on } },
  { id: 'antidelete', label: 'مضاد_الحذف', perm: 'admin', show: 'group',
    names: ['antidelete', 'مضاد_الحذف'], apply: (c, on) => { c.chat.delete = !on } },
  { id: 'antiviewonce', label: 'مضاد_الاخفاء', perm: 'admin', show: 'group',
    names: ['antiviewonce', 'مضاد_الاخفاء', 'مضاد_المشاهدة_الواحدة'], apply: (c, on) => { c.chat.viewonce = on } },
  { id: 'autolevelup', label: 'الترقية_التلقائية', perm: 'admin2', show: 'group',
    names: ['autolevelup', 'levelup', 'لفل', 'المستوى', 'ترقية', 'اللفل', 'الترقية_التلقائية', 'الترقية', 'الترقيه'],
    // الإعداد يُحفظ على المجموعة نفسها فيشمل كل الأعضاء (كان يُحفظ على المستخدم الذي كتب الأمر فقط)
    apply: (c, on) => { c.chat.autolevelup = on; if (!c.isGroup) c.user.autolevelup = on } },
  { id: 'nsfw', label: 'محتوى_البالغين', perm: 'admin', show: 'group',
    names: ['nsfw', '+18', 'محتوى_البالغين', 'بالغين'], apply: (c, on) => { c.chat.nsfw = on } },
  { id: 'simi', label: 'الشات_بوت', perm: 'admin', show: 'group',
    names: ['simi', 'simsimi', 'chatbot', 'الشات_بوت', 'شات_بوت', 'سيمي'], apply: (c, on) => { c.chat.simi = on } },
  { id: 'detect', label: 'كشف_التغييرات', perm: 'admin2', show: 'group',
    names: ['detect', 'كشف_التغييرات', 'الكشف'], apply: (c, on) => { c.chat.detect = on } },
  { id: 'detect2', label: 'كشف_التغييرات2', perm: 'admin2', show: false,
    names: ['detect2', 'كشف_التغييرات2'], apply: (c, on) => { c.chat.detect2 = on } },
  { id: 'modoadmin', label: 'وضع_المشرفين', perm: 'admin', show: 'group',
    names: ['modoadmin', 'وضع_المشرفين', 'المشرفين_فقط'], apply: (c, on) => { c.chat.modoadmin = on } },
  { id: 'autosticker', label: 'ملصق_تلقائي', perm: 'admin', show: 'group',
    names: ['autosticker', 'ملصق_تلقائي', 'ستيكر_تلقائي'], apply: (c, on) => { c.chat.autosticker = on } },
  { id: 'delete', label: 'الحذف', perm: 'admin', show: false,
    names: ['delete', 'الحذف'], apply: (c, on) => { c.chat.delete = on } },
  { id: 'reaction', label: 'التفاعل', perm: 'admin', show: 'group',
    names: ['reaction', 'reaccion', 'emojis', 'antiemojis', 'reacciones', 'reaciones', 'التفاعل', 'تفاعل'], apply: (c, on) => { c.chat.reaction = on } },
  { id: 'audios', label: 'الصوتيات', perm: 'adminRow', show: false,
    names: ['audios', 'الصوتيات', 'صوتيات'], apply: (c, on) => { c.chat.audios = on } },
  { id: 'game', label: 'الالعاب', perm: 'admin', show: 'group',
    names: ['game', 'juegos', 'fun', 'ruleta', 'الالعاب', 'العاب'], apply: (c, on) => { c.chat.game = on } },
  { id: 'salawat', label: 'الصلاة_على_النبي', perm: 'admin', show: 'group',
    names: ['salawat', 'salawatreminder', 'الصلاة_على_النبي', 'صلاة_النبي', 'صلاةالنبي'], apply: (c, on) => { c.chat.salawatReminder = on } },
  { id: 'athan', label: 'الاذان', perm: 'admin', show: 'group',
    names: ['athan', 'prayer', 'prayerreminder', 'الاذان', 'اذان', 'مواقيت_الصلاة', 'مواقيتالصلاة'], apply: (c, on) => { c.chat.prayerReminder = on } },
  { id: 'modohorny', label: 'modohorny', perm: 'admin', show: false,
    names: ['modohorny'], apply: (c, on) => { c.chat.modohorny = on } },
  { id: 'antibule', label: 'antibule', perm: 'admin', show: false,
    names: ['antibule'], apply: (c, on) => { c.chat.antibule = !on } },

  // ── خيارات المالك ──
  { id: 'restrict', label: 'الاوامر_المقيدة', perm: 'owner', all: true, show: 'owner',
    names: ['restrict', 'الاوامر_المقيدة', 'تقييد'], apply: (c, on) => { c.bot.restrict = on } },
  { id: 'public', label: 'عام', perm: 'rowner', all: true, show: 'owner',
    names: ['public', 'عام', 'وضع_عام'], apply: (c, on) => { global.opts['self'] = !on } },
  { id: 'pconly', label: 'خاص_فقط', perm: 'rowner', all: true, show: 'owner',
    names: ['pconly', 'privateonly', 'خاص_فقط'], apply: (c, on) => { global.opts['pconly'] = on } },
  { id: 'gconly', label: 'جروبات_فقط', perm: 'rowner', all: true, show: 'owner',
    names: ['gconly', 'grouponly', 'جروبات_فقط'], apply: (c, on) => { global.opts['gconly'] = on } },
  { id: 'autoread', label: 'القراءة_التلقائية', perm: 'rowner', all: true, show: 'owner',
    names: ['autoread', 'القراءة_التلقائية', 'قراءة_تلقائية'], apply: (c, on) => { global.opts['autoread'] = on } },
  { id: 'modejadibot', label: 'وضع_التنصيب', perm: 'rowner', all: true, show: 'owner',
    names: ['modejadibot', 'وضع_التنصيب', 'وضع_البوتات'], apply: (c, on) => { c.bot.modejadibot = on } },
  { id: 'antiprivado', label: 'مضاد_الخاص', perm: 'rowner', all: true, show: 'owner',
    names: ['antiprivado', 'مضاد_الخاص', 'منع_الخاص'], apply: (c, on) => { c.bot.antiPrivate = on } },
  { id: 'autobio', label: 'البايو_التلقائي', perm: 'ownerR', all: true, show: false,
    names: ['autobio', 'البايو_التلقائي', 'بايو_تلقائي'], apply: (c, on) => { c.bot.autoBio = on } },
  { id: 'nyimak', label: 'nyimak', perm: 'rowner', all: true, show: false,
    names: ['nyimak'], apply: (c, on) => { global.opts['nyimak'] = on } },
  { id: 'swonly', label: 'الحالات_فقط', perm: 'rowner', all: true, show: false,
    names: ['swonly', 'statusonly', 'الحالات_فقط'], apply: (c, on) => { global.opts['swonly'] = on } },
]

const INDEX = new Map()
for (const o of OPTIONS) for (const n of o.names) INDEX.set(norm(n), o)

var handler = async (m, { conn, usedPrefix, command, args, isOwner, isAdmin, isROwner }) => {
  const isEnable = /^(true|enable|(turn)?on|1|تفعيل|فعل|تشغيل)$/i.test(command)

  // الخاصية قد تُكتب بكلمة واحدة (مضاد_الروابط) أو كلمتين (مضاد الروابط)
  const a0 = args[0] || '', a1 = args[1] || ''
  const opt = INDEX.get(norm(a0)) || (a1 && INDEX.get(norm(a0 + a1))) || null

  if (!opt) {
    return conn.reply(m.chat, menuText(usedPrefix), m, global.fake)
  }

  // ── الصلاحيات ──
  const deny = (k) => { global.dfail(k, m, conn); throw false }
  switch (opt.perm) {
    case 'admin2':
      if (!m.isGroup) { if (!isOwner) deny('group') }
      else if (!(isAdmin || isOwner)) deny('admin')
      break
    case 'admin':
      if (m.isGroup && !(isAdmin || isOwner)) deny('admin')
      break
    case 'adminRow':
      if (m.isGroup && !(isAdmin || isROwner || isOwner)) deny('admin')
      break
    case 'owner': if (!isOwner) deny('owner'); break
    case 'rowner': if (!isROwner) deny('rowner'); break
    case 'ownerR': if (!isOwner) deny('rowner'); break
  }

  const ctx = {
    chat: global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {}),
    user: global.db.data.users[m.sender],
    bot: global.db.data.settings[conn.user.jid] || (global.db.data.settings[conn.user.jid] = {}),
    isGroup: m.isGroup
  }
  opt.apply(ctx, isEnable)

  conn.reply(m.chat, `*${isEnable ? '🛎️' : '🔐'} الـوظـيـفـة ${opt.label} تـم ${isEnable ? 'تـفـعـيـلـهـا' : 'تـعـطـيـلـهـا'} فـي ${opt.all ? 'الـبـوت' : 'هـذه الـدردشـة'}*`, m, global.fake)
}

function menuText(p) {
  const line = (o) => `_${p}تفعيل *${o.label}*_`
  const grp = OPTIONS.filter(o => o.show === 'group').map(line).join('\n')
  const own = OPTIONS.filter(o => o.show === 'owner').map(line).join('\n')
  return `*🧃 خـيـارات الـمـجـمـوعـة*\n\n${grp}\n\n*🍧 خـيـارات الـمـالـك*\n\n${own}\n\n_لـلـتـعـطـيـل اسـتـبـدل *تفعيل* بـ *تعطيل*_\n⭐ *𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃*`
}

handler.help = ['تفعيل', 'تعطيل']
handler.tags = ['nable', 'owner']
handler.command = /^((en|dis)able|(tru|fals)e|(turn)?o(n|ff)|[01]|تفعيل|تعطيل|فعل|عطل|تشغيل|ايقاف|اغلاق)$/i

export default handler
