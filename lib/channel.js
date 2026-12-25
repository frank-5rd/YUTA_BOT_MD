// ─────────────────────────────────────────────────────────────
// طبقة مركزية تُطبَّق على السوكت (مرة واحدة) وتقوم بـ:
//  1) إظهار القناة (Forwarded from channel) مع كل رسائل البوت:
//     نص / صورة / فيديو / صوت / ستيكر / ملف / جهة اتصال / موقع / أزرار / قوائم / كاروسيل
//  2) إضافة عقدة native_flow المطلوبة لتظهر الأزرار التفاعلية (المكتبة الرسمية v7
//     لا تضيفها تلقائياً عند الإرسال عبر relayMessage).
//  3) تحويل الأزرار والقوائم القديمة (buttons / sections / templateButtons) التي
//     أُزيلت من sendMessage في baileys v7 إلى أزرار native flow حديثة.
// لا تغيّر أي إضافة موجودة: كل شيء يتم هنا فقط.
// ─────────────────────────────────────────────────────────────
import { proto, generateWAMessageFromContent, prepareWAMessageMedia } from './baileys-compat.js'

const DEFAULT_CHANNEL = {
id: '120363424784024162@newsletter',
name: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓🥷🏻',
serverMessageId: 100
}

// قنوات يمكن تعديلها من config.js عبر  global.canal = { id, name, serverMessageId }
export function getChannel() {
const c = global.canal || {}
return {
id: c.id || DEFAULT_CHANNEL.id,
name: c.name || DEFAULT_CHANNEL.name,
serverMessageId: c.serverMessageId ?? DEFAULT_CHANNEL.serverMessageId
}
}

export function channelContext() {
const c = getChannel()
return {
isForwarded: true,
forwardingScore: 1,
forwardedNewsletterMessageInfo: {
newsletterJid: c.id,
newsletterName: c.name,
serverMessageId: c.serverMessageId
}
}
}

const enabled = () => global.canalEnabled !== false
const skipJid = jid => !jid || jid === 'status@broadcast' || String(jid).endsWith('@newsletter')

const WRAPPERS = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'ephemeralMessage', 'documentWithCaptionMessage']
// أنواع الرسائل التي تحمل contextInfo ونريد وضع القناة عليها
const CTX_TYPES = [
'extendedTextMessage', 'imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage',
'documentMessage', 'contactMessage', 'contactsArrayMessage', 'locationMessage',
'interactiveMessage', 'buttonsMessage', 'listMessage', 'templateMessage', 'productMessage'
]

function unwrap(message) {
let m = message
for (let i = 0; i < 5; i++) {
const k = WRAPPERS.find(k => m?.[k]?.message)
if (!k) break
m = m[k].message
}
return m
}

/** يضيف معلومات القناة لرسالة جاهزة (تُستخدم مع relayMessage) */
export function injectIntoMessage(message) {
const inner = unwrap(message)
if (!inner || typeof inner !== 'object') return false
for (const type of CTX_TYPES) {
const node = inner[type]
if (!node || typeof node !== 'object') continue
const ci = node.contextInfo || (node.contextInfo = {})
if (!ci.forwardedNewsletterMessageInfo) {
const ctx = channelContext()
ci.isForwarded = true
ci.forwardingScore = Math.max(Number(ci.forwardingScore) || 0, ctx.forwardingScore)
ci.forwardedNewsletterMessageInfo = ctx.forwardedNewsletterMessageInfo
}
return true
}
return false
}

// عقد الأزرار التفاعلية (نفس منطق الإصلاح الذي كان في simple.js):
// biz/native_flow في كل المحادثات + bot في الخاص فقط
function interactiveNodes(jid) {
const nodes = [{
tag: 'biz',
attrs: {},
content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }]
}]
if (!(typeof jid === 'string' && jid.endsWith('@g.us'))) nodes.push({ tag: 'bot', attrs: { biz_bot: '1' } })
return nodes
}

function needsNativeFlow(message) {
const inner = unwrap(message)
return !!(inner?.buttonsMessage || inner?.listMessage || inner?.interactiveMessage?.nativeFlowMessage || inner?.interactiveMessage?.carouselMessage)
}

// مفاتيح المحتوى (في sendMessage) التي ننشئ لها رسالة تدعم contextInfo
const SEND_KEYS = ['text', 'image', 'video', 'audio', 'sticker', 'document', 'contacts', 'location', 'product', 'ptv']
const NO_CTX_KEYS = ['react', 'delete', 'edit', 'pin', 'poll', 'event', 'forward', 'disappearingMessagesInChat', 'groupInvite', 'requestPayment', 'limitSharing', 'sharePhoneNumber', 'requestPhoneNumber']

function isLegacyInteractive(content) {
if (content.interactiveMessage) return false
return (Array.isArray(content.buttons) && content.buttons.length > 0) ||
(Array.isArray(content.sections) && content.sections.length > 0) ||
(Array.isArray(content.templateButtons) && content.templateButtons.length > 0)
}

function legacyButtons(content) {
const out = []
if (Array.isArray(content.buttons)) {
for (const b of content.buttons) {
if (b?.name && b?.buttonParamsJson) { out.push(b); continue }
out.push({
name: 'quick_reply',
buttonParamsJson: JSON.stringify({ display_text: b?.buttonText?.displayText ?? b?.displayText ?? '', id: b?.buttonId ?? b?.id ?? '' })
})
}
}
if (Array.isArray(content.templateButtons)) {
for (const t of content.templateButtons) {
if (t.urlButton) out.push({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: t.urlButton.displayText, url: t.urlButton.url, merchant_url: t.urlButton.url }) })
else if (t.callButton) out.push({ name: 'cta_call', buttonParamsJson: JSON.stringify({ display_text: t.callButton.displayText, phone_number: t.callButton.phoneNumber }) })
else if (t.quickReplyButton) out.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: t.quickReplyButton.displayText, id: t.quickReplyButton.id }) })
}
}
if (Array.isArray(content.sections) && content.sections.length) {
out.push({
name: 'single_select',
buttonParamsJson: JSON.stringify({
title: content.buttonText || 'عرض القائمة',
sections: content.sections.map(s => ({
title: s.title || '',
rows: (s.rows || []).map(r => ({ title: r.title || r.id || '', id: r.id || r.rowId || r.title || '', description: r.description || '' }))
}))
})
})
}
return out
}

async function sendLegacyInteractive(sock, jid, content, options = {}) {
const text = content.text ?? content.caption ?? ''
const header = { hasMediaAttachment: false }
const mediaKey = ['image', 'video', 'document'].find(k => content[k])
if (mediaKey) {
const src = { [mediaKey]: content[mediaKey] }
if (mediaKey === 'document') { src.mimetype = content.mimetype; src.fileName = content.fileName }
const media = await prepareWAMessageMedia(src, { upload: sock.waUploadToServer })
Object.assign(header, { hasMediaAttachment: true }, media)
} else if (content.title) {
header.title = content.title
}
const ctx = { ...(content.contextInfo || {}) }
if (content.mentions?.length) ctx.mentionedJid = content.mentions
const interactiveMessage = proto.Message.InteractiveMessage.fromObject({
body: { text },
footer: { text: content.footer || '' },
header,
nativeFlowMessage: { buttons: legacyButtons(content), messageParamsJson: '' },
contextInfo: ctx
})
const msg = generateWAMessageFromContent(jid, {
viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage } }
}, { userJid: sock.user?.jid || sock.user?.id, quoted: options.quoted, upload: sock.waUploadToServer })
await sock.relayMessage(jid, msg.message, { messageId: msg.key.id })
return msg
}

export function applyChannelLayer(sock) {
if (sock.__channelLayer) return sock
Object.defineProperty(sock, '__channelLayer', { value: true, enumerable: false })

const _send = sock.sendMessage.bind(sock)
const _relay = sock.relayMessage.bind(sock)

sock.relayMessage = async (jid, message, opts = {}) => {
try {
if (enabled() && !skipJid(jid) && message) injectIntoMessage(message)
if (global.nativeFlowNode !== false && message && needsNativeFlow(message)) {
const nodes = opts.additionalNodes || []
if (!nodes.some(n => n?.tag === 'biz')) opts = { ...opts, additionalNodes: [...nodes, ...interactiveNodes(jid)] }
}
} catch (e) { console.error('[channel] relay patch error:', e?.message || e) }
return _relay(jid, message, opts)
}

sock.sendMessage = async (jid, content, options = {}) => {
try {
if (content && typeof content === 'object' && !Buffer.isBuffer(content)) {
if (isLegacyInteractive(content)) {
try { return await sendLegacyInteractive(sock, jid, content, options) }
catch (e) {
console.error('[channel] legacy buttons -> native flow failed, sending plain text:', e?.message || e)
const { buttons, sections, templateButtons, footer, buttonText, title, ...rest } = content
const fallbackText = [content.text ?? content.caption ?? '', footer || ''].filter(Boolean).join('\n\n')
if ('caption' in rest || rest.image || rest.video || rest.document) return _send(jid, { ...rest, caption: fallbackText }, options)
return _send(jid, { ...rest, text: fallbackText }, options)
}
}
if (enabled() && !skipJid(jid) &&
SEND_KEYS.some(k => content[k] != null) && !NO_CTX_KEYS.some(k => content[k] != null)) {
const ci = { ...(content.contextInfo || {}) }
if (!ci.forwardedNewsletterMessageInfo) {
const ctx = channelContext()
ci.isForwarded = true
ci.forwardingScore = Math.max(Number(ci.forwardingScore) || 0, ctx.forwardingScore)
ci.forwardedNewsletterMessageInfo = ctx.forwardedNewsletterMessageInfo
}
content = { ...content, contextInfo: ci }
}
}
} catch (e) { console.error('[channel] send patch error:', e?.message || e) }
return _send(jid, content, options)
}
return sock
}

export default applyChannelLayer
