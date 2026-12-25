// بوت تيليجرام مخصص للتنصيب فقط (بدون أي مكتبات خارجية) + اشتراك إجباري بالقناة + أزرار
import { config, db, touch, installSubBot, botsOf, stopSubBot, bots, countActive, UserError, sleep, TTLCache, fmtTime } from './tg-shim.js'

const cfg = config.telegram
const API = `https://api.telegram.org/bot${cfg.token}`
const waiting = new TTLCache(5 * 60 * 1000, 2000)    // userId -> انتظار رقم
const lastInstall = new TTLCache(60 * 1000, 2000)
let warnedChannel = false
let running = false

// أزرار ملونة (Bot API 9.4+): primary=أزرق، success=أخضر، danger=أحمر
const B = (text, callback_data, style) => ({ text, callback_data, ...(style ? { style } : {}) })
const U = (text, url, style) => ({ text, url, ...(style ? { style } : {}) })
const blue = (t, d) => B(t, d, 'primary'), green = (t, d) => B(t, d, 'success'), red = (t, d) => B(t, d, 'danger')
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const isOwnerTg = (id) => String(id) === String(cfg.ownerId)

async function tg(method, body = {}, timeout = 15000) {
  const r = await fetch(`${API}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Connection: 'keep-alive' }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) })
  const j = await r.json().catch(() => ({}))
  if (!j.ok) {
    // لو الخادم لا يدعم 'style' بعد، نعيد المحاولة بدونها تلقائياً
    if (body.reply_markup && /style|BUTTON|unknown field/i.test(j.description || '') ) {
      const clean = JSON.parse(JSON.stringify(body, (k, v) => (k === 'style' ? undefined : v)))
      return tg(method, clean, timeout)
    }
    const e = new Error(j.description || `HTTP ${r.status}`); e.code = j.error_code; throw e
  }
  return j.result
}
const send = (chat_id, text, extra = {}) => tg('sendMessage', { chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra }).catch((e) => console.error('[tg] send:', e.message))
const edit = (chat_id, message_id, text, extra = {}) => tg('editMessageText', { chat_id, message_id, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra }).catch(() => {})
// يعدّل الرسالة نفسها عند الضغط على زر (أسرع وأنظف)، وإن فشل يرسل رسالة جديدة
const show = async (ctx, text, extra = {}) => {
  if (ctx?.mid) { try { return await tg('editMessageText', { chat_id: ctx.chatId, message_id: ctx.mid, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra }) } catch (e) { if (/not modified/i.test(e.message)) return } }
  return send(ctx.chatId, text, extra)
}

function mainKeyboard() {
  const rows = [
    [green('📥 تنصيب بوت جديد', 'install')],
    [blue('🤖 بوتاتي', 'mybots'), blue('📊 الحالة', 'status')],
  ]
  const links = []
  if (cfg.channelUrl) links.push(U('📢 القناة', cfg.channelUrl, 'primary'))
  links.push(U('👑 المطور', `t.me/D_R0_V`, 'success'))
  rows.push(links)
  return { inline_keyboard: rows }
}
const backKb = () => ({ inline_keyboard: [[blue('⬅️ رجوع', 'home')]] })

async function subscribed(userId) {
  if (!cfg.channel || isOwnerTg(userId)) return true
  try {
    const r = await tg('getChatMember', { chat_id: cfg.channel, user_id: userId })
    return ['member', 'administrator', 'creator'].includes(r.status)
  } catch (e) {
    if (!warnedChannel) {
      warnedChannel = true
      console.error('[tg] تعذّر فحص الاشتراك:', e.message, '— تأكد أن البوت مشرف في القناة', cfg.channel)
      if (cfg.ownerId) send(cfg.ownerId, `⚠️ <b>تنبيه:</b> لا أستطيع فحص الاشتراك في القناة <code>${esc(cfg.channel)}</code>.\nاجعلني مشرفاً في القناة. (الاشتراك الإجباري معطّل مؤقتاً)`)
    }
    return true
  }
}

const subKeyboard = () => ({
  inline_keyboard: [
    ...(cfg.channelUrl || cfg.channel ? [[U('📢 اشترك في القناة', cfg.channelUrl || `https://t.me/${cfg.channel.replace('@', '')}`, 'primary')]] : []),
    [green('✅ تحققت من اشتراكي', 'check_sub')],
  ],
})

async function guard(chatId, userId) {
  if (await subscribed(userId)) return true
  await send(chatId, '🔒 <b>الاشتراك إجباري</b>\n\nاشترك في القناة أولاً ثم اضغط «تحققت من اشتراكي» لاستخدام البوت.', { reply_markup: subKeyboard() })
  return false
}

function track(from) {
  if (!from) return
  const u = (db.data.tgUsers[from.id] ||= { first: Date.now() })
  u.name = [from.first_name, from.last_name].filter(Boolean).join(' '); u.username = from.username || ''; u.last = Date.now()
  touch()
}

const welcomeText = (name) => `🥷🏻 <b>أهلاً ${esc(name || '')} في بوت تنصيب يوتا بوت</b>\n\nمن هنا تستطيع تنصيب بوت واتساب خاص بك بنفس مميزات <b>YUTA BOT</b> خلال ثوانٍ، بدون أي خبرة.\n\n• يدعم واتساب العادي والأعمال\n• أكثر من 150 أمراً في 12 قسماً\n• ربط آمن بكود اقتران\n\nاختر من الأزرار 👇`

async function askNumber(chatId, userId, ctx = { chatId }) {
  waiting.set(String(userId), { step: 'number' })
  await show(ctx, '📱 <b>أرسل رقم واتساب الذي تريد تنصيب البوت عليه</b>\n\nاكتبه مع كود الدولة وبدون +\nمثال: <code>201012345678</code>', {
    reply_markup: { inline_keyboard: [[red('❌ إلغاء', 'cancel')]] },
  })
}

async function doInstall(chatId, userId, rawNumber) {
  const number = rawNumber.replace(/\D/g, '')
  if (!/^\d{8,15}$/.test(number)) return send(chatId, '❌ رقم غير صالح. أرسله مع كود الدولة بدون + (مثال: <code>201012345678</code>)')
  if (!isOwnerTg(userId)) {
    if (lastInstall.has(String(userId))) return send(chatId, '⏳ انتظر دقيقة قبل طلب كود جديد.')
    if (botsOf('tg:' + userId).length >= 3) return send(chatId, '⚠️ وصلت للحد الأقصى (3 بوتات). احذف بوتاً من «بوتاتي» أولاً.')
  }
  lastInstall.set(String(userId), 1)
  waiting.del(String(userId))
  const wait = await tg('sendMessage', { chat_id: chatId, text: '⏳ جاري إنشاء كود الربط…' }).catch(() => null)
  try {
    const code = await installSubBot(number, {
      owner: 'tg:' + userId,
      onReady: () => send(chatId, `✅ <b>تم ربط البوت بنجاح!</b>\n\nالرقم: <code>${number}</code>\nأرسل <code>.الاوامر</code> في واتساب لتجربته 🎉`, { reply_markup: mainKeyboard() }),
      onClosedEarly: () => send(chatId, '⌛ انتهت مهلة الربط (3 دقائق). اضغط «تنصيب بوت جديد» لتجربة كود جديد.', { reply_markup: mainKeyboard() }),
    })
    const text = `🔑 <b>كود الربط الخاص بك:</b>\n\n<code>${code}</code>\n\n<b>الخطوات:</b>\n1️⃣ افتح واتساب على الرقم <code>${number}</code>\n2️⃣ الإعدادات ← الأجهزة المرتبطة ← ربط جهاز\n3️⃣ اختر «الربط برقم الهاتف بدلاً من ذلك»\n4️⃣ اكتب الكود أعلاه\n\n⏱ الكود صالح لدقائق قليلة، وسأخبرك فور نجاح الربط.`
    if (wait) await edit(chatId, wait.message_id, text); else await send(chatId, text)
  } catch (e) {
    lastInstall.del(String(userId))
    const msg = e instanceof UserError ? e.message : '❌ حدث خطأ أثناء التنصيب، حاول مجدداً.'
    if (!(e instanceof UserError)) console.error('[tg] install:', e)
    if (wait) await edit(chatId, wait.message_id, esc(msg)); else await send(chatId, esc(msg))
  }
}

async function showMyBots(chatId, userId, ctx = { chatId }) {
  const mine = botsOf('tg:' + userId)
  if (!mine.length) return show(ctx, '🤖 لا تملك بوتات منصّبة بعد.', { reply_markup: mainKeyboard() })
  const rows = [], lines = []
  for (const b of mine) {
    const live = bots.get(b.number)
    const st = live?.status === 'open' ? '🟢 يعمل' : '🟡 يتصل…'
    lines.push(`• <code>${b.number}</code> — ${st}`)
    rows.push([red(`🗑 حذف ${b.number}`, `del:${b.number}`)])
  }
  rows.push([blue('⬅️ رجوع', 'home')])
  await show(ctx, `🤖 <b>بوتاتك:</b>\n\n${lines.join('\n')}`, { reply_markup: { inline_keyboard: rows } })
}

async function showStatus(chatId, userId, ctx = { chatId }) {
  const total = Object.keys(db.data.subbots).length
  let text = `📊 <b>حالة النظام</b>\n\n🟢 بوتات تعمل الآن: <b>${countActive()}</b>\n📦 إجمالي البوتات المنصّبة: <b>${total}</b>\n⏱ مدة التشغيل: <b>${fmtTime(process.uptime() * 1000)}</b>`
  if (isOwnerTg(userId)) text += `\n👥 مستخدمو تيليجرام: <b>${Object.keys(db.data.tgUsers).length}</b>`
  await show(ctx, text, { reply_markup: backKb() })
}

async function onMessage(msg) {
  if (msg.chat?.type !== 'private') return
  const chatId = msg.chat.id, userId = msg.from.id
  track(msg.from)
  const text = (msg.text || '').trim()
  if (/^\/(start|help|menu)/i.test(text)) {
    if (!(await guard(chatId, userId))) return
    return void (await send(chatId, welcomeText(msg.from.first_name), { reply_markup: mainKeyboard() }))
  }
  if (/^\/install/i.test(text)) { if (!(await guard(chatId, userId))) return; return askNumber(chatId, userId) }
  if (/^\/mybots/i.test(text)) { if (!(await guard(chatId, userId))) return; return showMyBots(chatId, userId) }
  if (/^\/stats/i.test(text)) return showStatus(chatId, userId)
  if (waiting.get(String(userId))) {
    if (!(await guard(chatId, userId))) return
    return doInstall(chatId, userId, text)
  }
  if (/^\+?\d[\d\s-]{7,16}$/.test(text)) {          // رقم مباشر بدون ضغط زر
    if (!(await guard(chatId, userId))) return
    return doInstall(chatId, userId, text)
  }
  if (text && await subscribed(userId)) await send(chatId, 'استخدم الأزرار 👇', { reply_markup: mainKeyboard() })
}

async function onCallback(cb) {
  const chatId = cb.message?.chat?.id, userId = cb.from.id, data = cb.data || ''
  if (!chatId) return void tg('answerCallbackQuery', { callback_query_id: cb.id }).catch(() => {})
  const ctx = { chatId, mid: cb.message.message_id }
  track(cb.from)
  if (data === 'check_sub') {
    if (await subscribed(userId)) {
      tg('answerCallbackQuery', { callback_query_id: cb.id, text: '✅ تم التحقق!' }).catch(() => {})
      return void (await show(ctx, '✅ تم التحقق من اشتراكك! أهلاً بك.\n\n' + welcomeText(cb.from.first_name), { reply_markup: mainKeyboard() }))
    }
    return void (await tg('answerCallbackQuery', { callback_query_id: cb.id, text: '❌ لم تشترك بعد!', show_alert: true }).catch(() => {}))
  }
  tg('answerCallbackQuery', { callback_query_id: cb.id }).catch(() => {})
  if (!(await guard(chatId, userId))) return
  if (data === 'home') return void (await show(ctx, welcomeText(cb.from.first_name), { reply_markup: mainKeyboard() }))
  if (data === 'install') return askNumber(chatId, userId, ctx)
  if (data === 'cancel') { waiting.del(String(userId)); return void (await show(ctx, 'تم الإلغاء.', { reply_markup: mainKeyboard() })) }
  if (data === 'mybots') return showMyBots(chatId, userId, ctx)
  if (data === 'status') return showStatus(chatId, userId, ctx)
  if (data.startsWith('del:')) {
    const n = data.slice(4)
    const info = db.data.subbots[n]
    if (!info || (info.owner !== 'tg:' + userId && !isOwnerTg(userId))) return
    return void (await show(ctx, `⚠️ هل تريد حذف البوت <code>${esc(n)}</code> نهائياً؟`, { reply_markup: { inline_keyboard: [[red('✅ نعم احذف', `delok:${n}`), green('❌ لا', 'mybots')]] } }))
  }
  if (data.startsWith('delok:')) {
    const n = data.slice(6)
    const info = db.data.subbots[n]
    if (!info || (info.owner !== 'tg:' + userId && !isOwnerTg(userId))) return
    await stopSubBot(n, { forget: true })
    return void (await show(ctx, `🗑 تم حذف البوت <code>${esc(n)}</code>.`, { reply_markup: mainKeyboard() }))
  }
}

export async function startTelegram() {
  if (!cfg.token || running) return
  running = true
  try {
    const me = await tg('getMe')
    console.log(`✈️ بوت تيليجرام يعمل: @${me.username}`)
    await tg('deleteWebhook', { drop_pending_updates: false }).catch(() => {})
    await tg('setMyCommands', { commands: [{ command: 'start', description: 'القائمة الرئيسية' }, { command: 'install', description: 'تنصيب بوت جديد' }, { command: 'mybots', description: 'بوتاتي' }] }).catch(() => {})
  } catch (e) {
    console.error('[tg] فشل تشغيل بوت تيليجرام (تحقق من TG_TOKEN):', e.message)
    running = false
    return
  }
  let offset = 0, backoff = 2000
  ;(async () => {
    while (running) {
      try {
        const updates = await tg('getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 40000)
        backoff = 2000
        for (const u of updates) {
          offset = u.update_id + 1
          // معالجة متوازية: لا ينتظر أي مستخدم غيره
          ;(async () => {
            try {
              if (u.message) await onMessage(u.message)
              else if (u.callback_query) await onCallback(u.callback_query)
            } catch (e) { console.error('[tg] update error:', e.message) }
          })()
        }
      } catch (e) {
        if (e.code === 409) { console.error('[tg] يوجد نسخة أخرى تعمل بنفس التوكن. انتظار…'); await sleep(15000) }
        else { console.error('[tg] polling:', e.message); await sleep(backoff); backoff = Math.min(backoff * 2, 30000) }
      }
    }
  })()
}
export const stopTelegram = () => { running = false }
