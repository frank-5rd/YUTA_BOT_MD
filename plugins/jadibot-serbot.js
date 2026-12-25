const {useMultiFileAuthState, DisconnectReason, makeCacheableSignalKeyStore, fetchLatestBaileysVersion, fetchLatestWaWebVersion, generateWAMessageFromContent, proto} = await import('@whiskeysockets/baileys')
import NodeCache from 'node-cache'
import fs from 'fs'
import path from 'path'
import pino from 'pino'
import chalk from 'chalk'
import util from 'util'
import * as ws from 'ws'
import { getDevice } from '@whiskeysockets/baileys'
const {child, spawn, exec} = await import('child_process')
const {CONNECTING} = ws
import { makeWASocket } from '../lib/simple.js'
import { fileURLToPath } from 'url'
import { requestFixedCode, resetUnregistered, PAIR_CODE_VIEW } from '../lib/pairing.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const gataJBOptions = {}
const retryMap = new Map()
const starting = new Set()
const maxAttempts = 5
if (global.conns instanceof Array) console.log()
else global.conns = []

let handler = async (m, {conn, args, usedPrefix, command, isOwner, text}) => {
// التنصيب متاح للجميع (يمكن للمطور إيقافه: jadibotmd=false صراحةً)
if (global.db.data.settings[conn.user.jid]?.jadibotmd === false && !isOwner) return m.reply('*. ⋅⊰ꕤ ┆* ⭔ التنصيب متوقف حالياً من المطور.*')
// السماح لكل البوتات الفرعية بالرد على الرسائل
if (conn.user.jid === m.sender) return
let who = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.fromMe ? conn.user.jid : m.sender
let id = `${text ? text.replace(/\D/g, '') : who.split`@`[0]}`
let pathGataJadiBot = path.join('./YutaJadiBot/', id)
if (!fs.existsSync(pathGataJadiBot)) {
fs.mkdirSync(pathGataJadiBot, {recursive: true})
}
gataJBOptions.pathGataJadiBot = pathGataJadiBot
gataJBOptions.m = m
gataJBOptions.conn = conn
gataJBOptions.args = args
gataJBOptions.usedPrefix = usedPrefix
gataJBOptions.command = command
gataJBOptions.fromCommand = true
gataJadiBot(gataJBOptions, text)
}
handler.command = /^تنصيب$/i
export default handler

export async function gataJadiBot(options, text) {
let {pathGataJadiBot, m, conn, args, usedPrefix, command} = options

const pathCreds = path.join(pathGataJadiBot, 'creds.json')
if (!fs.existsSync(pathGataJadiBot)) {
fs.mkdirSync(pathGataJadiBot, {recursive: true})
}
// التنصيب دائماً عبر كود اتصال (Pairing Code) وليس عبر الباركود
try {
args[0] && args[0] != undefined
? fs.writeFileSync(pathCreds, JSON.stringify(JSON.parse(Buffer.from(args[0], 'base64').toString('utf-8')), null, '\t'))
: ''
} catch {
conn.reply(m.chat, `*. ⋅⊰ꕤ ┆* ⭔ اسـتـخـدم الأمـر بـشـكـل صـحـيـح: \`${usedPrefix + command} كود\`*`, m)
return
}

await (async () => {

let version
try {
  if (typeof fetchLatestWaWebVersion === 'function') {
    ;({ version } = await fetchLatestWaWebVersion())
  } else {
    ;({ version } = await fetchLatestBaileysVersion())
  }
} catch (e) {
  try {
    ;({ version } = await fetchLatestBaileysVersion())
  } catch (e2) {
    version = [2, 3000, 1042466098]
  }
}
const msgRetry = (MessageRetryMap) => {}
const msgRetryCache = new NodeCache()
const { useSafeAuthState } = await import('../lib/safeauth.js')
const {state, saveCreds} = await useSafeAuthState(pathGataJadiBot)

const connectionOptions = {
logger: pino({level: 'fatal'}),
printQRInTerminal: false,
auth: {creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({level: 'silent'}))},
msgRetry,
msgRetryCache,
browser: ['Ubuntu', 'Chrome', '110.0.5585.95'],
version: version,
generateHighQualityLinkPreview: true
}

let sock = makeWASocket(connectionOptions)
sock.isInit = false
let isInit = true
let reconnectAttempts = 0
let pairingRequested = false // يمنع طلب كود جديد في كل مرة يتكرر فيها حدث qr

async function connectionUpdate(update) {
const {connection, lastDisconnect, isNewLogin, qr} = update
console.log(`⭐ *تـشـخـيـص الـاتـصـال*: connection=${connection} | qr=${!!qr} | isNewLogin=${!!isNewLogin} | reason=${lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode || 'لا يوجد'}`)
if (lastDisconnect?.error) console.log('⭐ *تفاصيل خطأ قطع الاتصال*:', lastDisconnect.error)
if (isNewLogin) sock.isInit = false

// === إرسال كود الاتصال مع زر نسخ فوري (مرة واحدة فقط) ===
if (qr && !pairingRequested && m && !state.creds.registered) {
pairingRequested = true
let fixTe = text ? text.replace(/\D/g, '') : m.sender.split('@')[0]
console.log(`⭐ *تـشـخـيـص طـلـب الـكـود*: الـرقـم=${fixTe} | حـالـة الـسـوكـت (readyState)=${sock.ws?.readyState ?? sock.ws?.socket?.readyState ?? 'غير معروف'} (0=يتصل, 1=مفتوح, 2=يغلق, 3=مغلق)`)
let secret
try {
secret = await requestFixedCode(sock, fixTe)
} catch (e) {
pairingRequested = false // يسمح بمحاولة جديدة مع حدث qr التالي
console.log('⚠️ تعذّر طلب الكود، ستتم المحاولة مع الـ QR التالي:', e?.message)
return
}
console.log('⭐ كود الربط:', secret)
if (m?.isTelegram) { try { m.onCode?.(secret) } catch {} ; return }

const bodyText = `*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💠 :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ اسـتـخـدم هـذا الـكـود لـتـصـبـح بـوت فـرعـي
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 📌 الـخـطـوات:
*. ⋅⊰ꕤ ┆* ١. اضـغـط عـلى الـثـلاث نـقـاط
*. ⋅⊰ꕤ ┆* ٢. اضـغـط عـلى الأجـهـزة الـمـرتـبـطـة
*. ⋅⊰ꕤ ┆* ٣. اخـتـر ربـط مـع رقـم الـهـاتـف
*. ⋅⊰ꕤ ┆* ٤. الـصـق الـكـود بـعـد نـسـخـه بـالـزر أدنـاه
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 💠 الـكـود: \`${secret}\`
*. ⋅⊰ꕤ ┆* ⚠️ هـذا الـكـود يـعـمـل فـقـط عـلى الـرقـم الـذي طـلـبـه، وصـالـح لـمـدة قـصـيـرة
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`

let codeBot
try {
const nativeFlowPayload = {
body: { text: bodyText },
footer: { text: '⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃' },
nativeFlowMessage: {
buttons: [
{
name: 'cta_copy',
buttonParamsJson: JSON.stringify({
display_text: '📋 نـسـخ الـكـود فـوراً',
id: `copy_${secret}`,
copy_code: secret
})
}
]
}
}
const interactiveMessage = proto.Message.InteractiveMessage.fromObject(nativeFlowPayload)
const generated = generateWAMessageFromContent(m.chat, { interactiveMessage }, { userJid: conn.user.jid, quoted: m })
await conn.relayMessage(m.chat, generated.message, { messageId: generated.key.id })
codeBot = generated
console.log('✅ تـم إرسـال زر الـنـسـخ بـنـجـاح لـلـكـود:', secret)
} catch (e) {
console.error('❌ فـشـل إرسـال زر الـنـسـخ، سـيـتـم إرسـال الـكـود كـنـص عـادي. الـسـبـب:', e)
codeBot = await m.reply(`${bodyText}\n\n⏤͟͞★꙲⃝͟ *انسخ الكود يدوياً (تعذر إرسال الزر)* ⏤͟͞★꙲⃝͟`)
}

console.log(secret)

if (codeBot && codeBot.key) {
setTimeout(() => {
conn.sendMessage(m.sender, {delete: codeBot.key})
}, 30000)
}
return
}

const endSesion = async (loaded) => {
if (!loaded) {
try {
sock.ws.close()
} catch {}
sock.ev.removeAllListeners()
let i = global.conns.indexOf(sock)
if (i < 0) return
delete global.conns[i]
global.conns.splice(i, 1)
}
}

const reason = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode
if (connection === 'close') {
if (reason === 428) {
if (reconnectAttempts < maxAttempts) {
const delay = 1000 * Math.pow(2, reconnectAttempts)
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ تم إغلاق الاتصال (+${path.basename(pathGataJadiBot)}) بشكل غير متوقع. محاولة إعادة الاتصال خلال ${delay / 1000} ثانية... (محاولة ${reconnectAttempts + 1}/${maxAttempts})\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
await sleep(1000)
reconnectAttempts++
await creloadHandler(true).catch(console.error)
} else {
console.log(chalk.redBright(`البوت الفرعي (+${path.basename(pathGataJadiBot)}) استنفذ محاولات إعادة الاتصال. سيتم المحاولة لاحقاً...`))
}
}
if (reason === 408) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ فقدان الاتصال أو انتهاء صلاحيته (+${path.basename(pathGataJadiBot)}). السبب: ${reason}. محاولة إعادة الاتصال...\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
await creloadHandler(true).catch(console.error)
}
if (reason === 440) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ تم استبدال الاتصال (+${path.basename(pathGataJadiBot)}) بجلسة نشطة أخرى.\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
try {
if (options.fromCommand)
m?.chat
? await conn.sendMessage(m.chat, {text: '*. ⋅⊰ꕤ ┆* ⭔ تـم اكتـشـاف جـلـسـة جـديـدة. احـذف الـجـلـسـة الـقـديـمـة لـلـمـتـابـعـة*'}, {quoted: m || null})
: ''
} catch (error) {}
}
if (reason == 401) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ الجلسة (+${path.basename(pathGataJadiBot)}) مغلقة. بيانات الاعتماد غير صالحة أو تم فصل الجهاز يدوياً.\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
try {
if (options.fromCommand)
m?.isGroup
? await conn.sendMessage(m.chat, {text: '*. ⋅⊰ꕤ ┆* ⭔ الجـلـسـة مـعـلـقـة.*\n> *. ⋅⊰ꕤ ┆* محاولة العودة إلى البوت الفرعي...*'}, {quoted: m})
: ''
} catch (error) {}
if (!sock.authState.creds.registered) {
// جلسة لم تكتمل (كود ربط منتهي/معاد): ننظفها ونسمح بكود جديد بدل حذف المجلد
resetUnregistered(sock.authState.creds)
pairingRequested = false
await sleep(2000)
await creloadHandler(true).catch(console.error)
} else {
// فصل حقيقي للجهاز من واتساب: نحذف الجلسة نهائياً
try { fs.rmSync(pathGataJadiBot, {recursive: true, force: true}) } catch {}
await endSesion(false)
}
}
if (reason === 500) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ فقدان الاتصال في الجلسة (+${path.basename(pathGataJadiBot)}). جاري حذف البيانات...\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
if (options.fromCommand) {
m?.isGroup
? await conn.sendMessage(m.chat, {text: '*. ⋅⊰ꕤ ┆* ⭔ انـقـطـع الاتـصـال.*\n> *. ⋅⊰ꕤ ┆* محاولة العودة إلى البوت الفرعي...*'}, {quoted: m})
: ''
}
}
if (reason === 500 || (reason && ![428,408,440,405,401,515,403].includes(reason))) {
await sleep(4000)
await creloadHandler(true).catch(console.error)
}
if (reason === 515) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ إعادة تشغيل تلقائية للجلسة (+${path.basename(pathGataJadiBot)}).\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
await creloadHandler(true).catch(console.error)
}
if (reason === 403) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ الجلسة مغلقة أو الحساب قيد الدعم للجلسة (+${path.basename(pathGataJadiBot)}).\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
// (لا حذف للجلسة هنا حمايةً لها)
}
}

if (global.db.data == null) loadDatabase()
if (connection == 'open') {
reconnectAttempts = 0
if (!global.db.data?.users) loadDatabase()
let userName, userJid
userName = sock.authState.creds.me?.name || 'مجهول'
userJid = sock.authState.creds.me?.jid || `${path.basename(pathGataJadiBot)}@s.whatsapp.net`
console.log(chalk.bold.cyanBright(`\n❒⸺⸺⸺⸺【• بوت فرعي •】⸺⸺⸺⸺❒\n│\n│ 🟢 ${userName} (+${path.basename(pathGataJadiBot)}) متصل بنجاح.\n│\n❒⸺⸺⸺【• متصل •】⸺⸺⸺❒`))
sock.isInit = true
global.conns.push(sock)

let user = global.db.data?.users[`${path.basename(pathGataJadiBot)}@s.whatsapp.net`]
if (m?.isTelegram) { try { m.onReady?.() } catch {} }
if (m?.chat) {
// ✅ رسالة الاتصال الناجح بالزخرفة
await conn.sendMessage(
m.chat,
{
text: `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🟢 :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ تـم الاتـصـال بـنـجـاح
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 📞 الـرقـم: ${path.basename(pathGataJadiBot)}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃`,
contextInfo: {
forwardingScore: 999,
isForwarded: true,
forwardedNewsletterMessageInfo: {
newsletterJid: '120363424784024162@newsletter',
newsletterName: '٭ 𝒀𝑼𝑻𝑨–𝑩𝑶𝑻 ٭',
serverMessageId: -1
}
}
},
{quoted: m}
)
}
let chtxt = `*. ⋅⊰ꕤ ┆* ⭔ الاتصال بنجاح ✅\n*. ⋅⊰ꕤ ┆* 👤 المستخدم: ${userName}\n*. ⋅⊰ꕤ ┆* 📞 الرقم: ${path.basename(pathGataJadiBot)}`
let ppch = await sock.profilePictureUrl(userJid, 'image').catch((_) => global.gataMenu || '')
await sleep(3000)
await global.conn.sendMessage(
ch.ch1,
{
text: chtxt,
contextInfo: {
externalAdReply: {
title: '【 🔔 إشعار عام 🔔 】',
body: '🙀 تم العثور على روبوت فرعي جديد',
thumbnailUrl: ppch,
sourceUrl: global.accountsgb || 'https://whatsapp.com',
mediaType: 1,
showAdAttribution: false,
renderLargerThumbnail: false
}
}
},
{quoted: null}
)
await joinChannels(sock)
}
}
const __startedAt = Date.now()
const __watch = setInterval(async () => {
if (sock.user || state.creds.registered) { clearInterval(__watch); return }
if (Date.now() - __startedAt > 4 * 60 * 1000) {
clearInterval(__watch)
try {
sock.ws.close()
} catch (e) {
}
sock.ev.removeAllListeners()
let i = global.conns.indexOf(sock)
if (i < 0) return
delete global.conns[i]
global.conns.splice(i, 1)
}
}, 60000)

let handler = await import('../handler.js')
let creloadHandler = async function (restatConn) {
try {
const Handler = await import(`../handler.js?update=${Date.now()}`).catch(console.error)
if (Object.keys(Handler || {}).length) handler = Handler
} catch (e) {
console.error('خطأ جديد: ', e)
}
if (restatConn) {
const oldChats = sock.chats
try {
sock.ws.close()
} catch {}
sock.ev.removeAllListeners()
if (resetUnregistered(state.creds)) pairingRequested = false
sock = makeWASocket(connectionOptions, {chats: oldChats})
isInit = true
}
if (!isInit) {
sock.ev.off('messages.upsert', sock.handler)
sock.ev.off('group-participants.update', sock.participantsUpdate)
sock.ev.off('groups.update', sock.groupsUpdate)
sock.ev.off('message.delete', sock.onDelete)
sock.ev.off('call', sock.onCall)
sock.ev.off('connection.update', sock.connectionUpdate)
sock.ev.off('creds.update', sock.credsUpdate)
}
sock.welcome = `*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*
*⊰ꕤ ┆🥂 أهـلًـا وسـهــلًـا بــك/ي 🥂*
*. ⋅⊰ꕤ ┆* 🥷🏻 الـعُـضـو: @user
*. ⋅⊰ꕤ ┆* 🥂 الـمـجـمـوعـة: @subject
*. ⋅⊰ꕤ ┆* 📖 يُـرجـى قِـراءة وصـف الـمـجـمـوعـة
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*\n@readMore\n@desc`
sock.bye = `*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*
*⊰ꕤ ┆🥂 وداعًــا*
*. ⋅⊰ꕤ ┆* 🥷🏻 الـعُـضـو: @user
*. ⋅⊰ꕤ ┆* 🥂 نـتـمـنـى لـك الـتَّـوفـيـق
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`
sock.spromote = '*@user* تَــمَّ تَــرْقِــيَــتُــهُ إلــى مُــشْــرِف.'
sock.sdemote = '*@user* تَــمَّ سَــحْــبُ صَــلَاحِــيَّــاتِ الإشْــرَاف.'
sock.sDesc = 'تَــمَّ تَــحْــدِيــثُ وَصْــفِ الـمَــجْــمُــوعَــة.\n\nالــوَصْــفُ الــجَــدِيــد:\n@desc'
sock.sSubject = 'تَــمَّ تَــغْــيِــيــرُ اسْــمِ الـمَــجْــمُــوعَــة.'
sock.sIcon = 'تَــمَّ تَــغْــيِــيــرُ صُــورَةِ الـمَــجْــمُــوعَــة.'
sock.sRevoke = 'تَــمَّ تَــحْــدِيــثُ رَابِــطِ دَعْــوَةِ الـمَــجْــمُــوعَــة.\nالــرَّابِــطُ الــجَــدِيــد:\n@revoke'

sock.handler = handler.handler.bind(sock)
sock.participantsUpdate = handler.participantsUpdate.bind(sock)
sock.groupsUpdate = handler.groupsUpdate.bind(sock)
sock.onDelete = handler.deleteUpdate.bind(sock)
sock.onCall = handler.callUpdate.bind(sock)
sock.connectionUpdate = connectionUpdate.bind(sock)
sock.credsUpdate = saveCreds.bind(sock, true)

sock.ev.on('messages.upsert', sock.handler)
sock.ev.on('group-participants.update', sock.participantsUpdate)
sock.ev.on('groups.update', sock.groupsUpdate)
sock.ev.on('message.delete', sock.onDelete)
sock.ev.on('call', sock.onCall)
sock.ev.on('connection.update', sock.connectionUpdate)
sock.ev.on('creds.update', sock.credsUpdate)
isInit = false
return true
}
creloadHandler(false)
})()
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
function sleep(ms) {
return new Promise((resolve) => setTimeout(resolve, ms))
}

async function joinChannels(conn) {
for (const channelId of Object.values(global.ch || {})) {
await conn.newsletterFollow(channelId).catch(() => {})
}
}

async function checkSubBots() {
const subBotDir = path.resolve('./YutaJadiBot')
if (!fs.existsSync(subBotDir)) return
const subBotFolders = fs.readdirSync(subBotDir).filter((folder) => fs.statSync(path.join(subBotDir, folder)).isDirectory())

for (const folder of subBotFolders) {
const pathGataJadiBot = path.join(subBotDir, folder)
const credsPath = path.join(pathGataJadiBot, 'creds.json')
const subBot = global.conns.find((conn) => conn.user?.jid?.includes(folder) || path.basename(pathGataJadiBot) === folder)

let __registered = false
try { __registered = JSON.parse(fs.readFileSync(credsPath, 'utf8')).registered === true } catch {}
if (!fs.existsSync(credsPath) || !__registered) {
console.log(chalk.bold.yellowBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ البوت الفرعي (+${folder}) لا يحتوي على creds.json. جاري التخطي...\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
continue
}

if ((!subBot || !subBot.user) && !starting.has(folder)) {
starting.add(folder)
setTimeout(() => starting.delete(folder), 3 * 60 * 1000)
console.log(chalk.bold.yellowBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ البوت الفرعي (+${folder}) غير متصل أو تمت إضافته مؤخراً. محاولة التشغيل...\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
const retries = retryMap.get(folder) || 0
if (retries >= 5) {
console.log(chalk.redBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡\n┆ البوت الفرعي (+${folder}) بلغ الحد الأقصى للمحاولات.\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄⟡`))
retryMap.delete(folder)
continue
}

try {
await gataJadiBot({
pathGataJadiBot,
m: null,
conn: global.conn,
args: [],
usedPrefix: '#',
command: 'تنصيب',
fromCommand: false
})
retryMap.delete(folder)
} catch (e) {
console.error(chalk.redBright(`خطأ في تشغيل البوت الفرعي (+${folder}):`), e)
retryMap.set(folder, retries + 1)
}
}
}
}

export { checkSubBots }
setTimeout(() => checkSubBots().catch(() => {}), 20000)
setInterval(() => checkSubBots().catch(() => {}), 5 * 60 * 1000)