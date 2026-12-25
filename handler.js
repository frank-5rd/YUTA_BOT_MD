import ws from 'ws'
import { generateWAMessageFromContent, proto } from './lib/baileys-compat.js'
import { smsg, resolveKeyLids, lidToPn, learnLid } from './lib/simple.js'
import { getGroupMeta, findParticipant, invalidateGroup } from './lib/groupcache.js'
import { format } from 'util'
import { fileURLToPath } from 'url'
import path, { join } from 'path'
import { unwatchFile, watchFile } from 'fs'
import chalk from 'chalk'
import fs from 'fs'
import moment from 'moment-timezone'
import { als, resolveCommand, peekForcedLang, forcedBotLang, chatMode } from './lib/i18n.js'
import { handleCommandFailure, handleHookFailure, accepts as _pluginAccepts } from './lib/health.js'
import { acceptsNorm, normCmd } from './lib/cmdmatch.js'
 
const isNumber = x => typeof x === 'number' && !isNaN(x)
const delay = ms => isNumber(ms) && new Promise(resolve => setTimeout(function () {
clearTimeout(this)
resolve()}, ms))
 
const _chatLang = (jid, conn) => { const _f = forcedBotLang(); if (_f) return _f; try { const _cm = chatMode(global.db?.data?.chats?.[jid]); if (_cm) return _cm; const l = global.db?.data?.chats?.[jid]?.lastLang || global.db?.data?.settings?.[conn?.user?.jid]?.defaultLang; return l === 'es' ? 'es' : 'ar' } catch { return 'ar' } }
export async function handler(chatUpdate) {
const _jid = chatUpdate?.messages?.[chatUpdate.messages.length - 1]?.key?.remoteJid
return als.run({ lang: peekForcedLang(chatUpdate?.messages?.[chatUpdate.messages.length - 1]?.key?.id) || _chatLang(_jid, this), names: [] }, () => _handler.call(this, chatUpdate))
}
async function _handler(chatUpdate) {
this.msgqueque = this.msgqueque || []
this.uptime = this.uptime || Date.now()
if (!chatUpdate)
return
this.pushMessage(chatUpdate.messages).catch(console.error)
let m = chatUpdate.messages[chatUpdate.messages.length - 1]
if (!m)
return
if (global.db.data == null)
await global.loadDatabase()
try {
await resolveKeyLids(this, m.key).catch(() => {})
m = smsg(this, m) || m
if (!m)
return
m.exp = 0
m.diamond = false
try {
// TODO: Usa un bucle para insertar datos en lugar de esto.
let user = global.db.data.users[m.sender]
if (typeof user !== 'object')
global.db.data.users[m.sender] = {}
if (user) {
if (!isNumber(user.exp)) user.exp = 0
if (!isNumber(user.money)) user.money = 10
if (!isNumber(user.lastclaim)) user.lastclaim = 0
if (!isNumber(user.health)) user.health = 100
if (!isNumber(user.potion)) user.potion = 5
if (!isNumber(user.diamond)) user.diamond = 20
if (!isNumber(user.emerald)) user.emerald = 0
if (!isNumber(user.gold)) user.gold = 0
if (!isNumber(user.iron)) user.iron = 0
if (!isNumber(user.coal)) user.coal = 0
if (!isNumber(user.stone)) user.stone = 0
if (!isNumber(user.pickaxe)) user.pickaxe = 0
if (!isNumber(user.pickaxedurability)) user.pickaxedurability = 100
if (!isNumber(user.common)) user.common = 0
if (!isNumber(user.uncommon)) user.uncommon = 0
if (!isNumber(user.cat)) user.cat = 0
if (!isNumber(user.dog)) user.dog = 0
if (!isNumber(user.fox)) user.fox = 0
if (!('registered' in user)) user.registered = false
 
// Registro de usuario
if (!user.registered) {
if (!('name' in user)) user.name = m.name
if (!isNumber(user.age)) user.age = -1
if (!isNumber(user.regTime)) user.regTime = -1
if (!isNumber(user.OTP)) user.OTP = ''
}

// Datos de usuario
if (!isNumber(user.afk)) user.afk = -1
if (!('afkReason' in user)) user.afkReason = ''
if (!('banned' in user)) user.banned = false
if (!isNumber(user.warn)) user.warn = 0
if (!isNumber(user.level)) user.level = 0
if (!('role' in user)) user.role = 'مـبـتـدئ'
if (!('autolevelup' in user)) user.autolevelup = true
if (!('simi' in user)) user.simi = false
if (!('muto' in user)) user.muto = false
if (!('premium' in user)) user.premium = false
if (!user.premium) user.premiumTime = 0
} else

global.db.data.users[m.sender] = {
exp: 0,
money: 10,
lastclaim: 0,
health: 100,
potion: 5,
diamond: 20,
emerald: 0,
gold: 0,
iron: 0,
coal: 0,
stone: 0,
pickaxe: 1,
pickaxedurability: 100,
cat: 0,
dog: 0,
fox: 0,
common: 0,
uncommon: 0,
registered: false,
name: m.name,
age: -1,
regTime: -1,
OTP: '',
afk: -1,
afkReason: '',
banned: false,
warn: 0,
level: 0,
role: 'مـبـتـدئ',
autolevelup: true,
simi: false,
muto: false,
premium: false,
premiumTime: 0,
}

const akinator = global.db.data.users[m.sender].akinator
if (typeof akinator !== 'object') {
global.db.data.users[m.sender].akinator = {}
}
if (akinator) {
if (!('sesi' in akinator)) akinator.sesi = false
if (!('server' in akinator)) akinator.server = null
if (!('frontaddr' in akinator)) akinator.frontaddr = null
if (!('session' in akinator)) akinator.session = null
if (!('signature' in akinator)) akinator.signature = null
if (!('question' in akinator)) akinator.question = null
if (!('progression' in akinator)) akinator.progression = null
if (!('step' in akinator)) akinator.step = null
if (!('soal' in akinator)) akinator.soal = null
} else {
global.db.data.users[m.sender].akinator = {
sesi: false,
server: null,
frontaddr: null,
session: null,
signature: null,
question: null,
progression: null,
step: null,
soal: null,
}} 
	
let chat = global.db.data.chats[m.chat]
if (typeof chat !== 'object')
global.db.data.chats[m.chat] = {}
if (chat) {
if (!('isBanned' in chat)) chat.isBanned = false
if (!('welcome' in chat)) chat.welcome = true
if (!('detect' in chat)) chat.detect = false
if (!('detect2' in chat)) chat.detect2 = true
if (!('sWelcome' in chat)) chat.sWelcome = ''
if (!('sBye' in chat)) chat.sBye = ''
if (!('sPromote' in chat)) chat.sPromote = ''
if (!('sDemote' in chat)) chat.sDemote = ''
if (!('delete' in chat)) chat.delete = true
if (!('antiLink' in chat)) chat.antiLink = false
if (!('antiLink2' in chat)) chat.antiLink2 = false
if (!('antiStatus' in chat)) chat.antiStatus = false
if (!('autolevelup' in chat)) chat.autolevelup = true
if (!('antiTraba' in chat)) chat.antiTraba = true
if (!('antiToxic' in chat)) chat.antiToxic = true
if (!('viewonce' in chat)) chat.viewonce = true
if (!('onlyLatinos' in chat)) chat.onlyLatinos = false
if (!('modoadmin' in chat)) chat.modoadmin = false   
if (!('nsfw' in chat)) chat.nsfw = true
if (!('reaction' in chat)) chat.reaction = true    
if (!('antiSticker' in chat)) chat.antiSticker = false 
if (!('antibule' in chat)) chat.antibule = false 
if (!('audios' in chat)) chat.audios = true
if (!('game' in chat)) chat.game = true
if (!isNumber(chat.expired))
chat.expired = 0
} else
            
global.db.data.chats[m.chat] = {
isBanned: false,
welcome: true,
detect: false,
detect2: true, 
sWelcome: '',
sBye: '',
sPromote: '',
sDemote: '',
editMenu: { emoji: true, imagen: false, video: false, mencion: true, dinamico: true, simple: false, dividir: false, verificado: true, personalizado: false },
delete: true,
antiTraba: true,
antiToxic: false,
antiLink: true,
antiLink2: false,
antiStatus: false,
autolevelup: true,
viewonce: true,
useDocument: true,
onlyLatinos: false,
modoadmin: false,
nsfw: true,
reaction: true, 
antiSticker: false,
antibule: false,
audios: true, 
game: true, 
expired: 0
}

let settings = global.db.data.settings[this.user.jid]
if (typeof settings !== 'object') global.db.data.settings[this.user.jid] = {}
if (settings) {
if (!('self' in settings)) settings.self = false
if (!('autoread' in settings)) settings.autoread = false
if (!('autoread2' in settings)) settings.autoread2 = false
if (!('restrict' in settings)) settings.restrict = false
if (!('antiCall' in settings)) settings.antiCall = false
if (!('antiPrivate' in settings)) settings.antiPrivate = false
if (!('modejadibot' in settings)) settings.modejadibot = true
if (!('status' in settings)) settings.status = 0
} else global.db.data.settings[this.user.jid] = {
self: false,
autoread: false,
autoread2: false,
restrict: false, 
antiCall: false,
antiPrivate: false,
modejadibot: true,
status: 0
}} catch (e) {
console.error(e)
}
const isROwner = [conn.decodeJid(global.conn.user.id), ...global.owner.map(([number]) => number)].map(v => v.replace(/[^0-9]/g, '') + '@s.whatsapp.net').includes(lidToPn(m.sender))
const isOwner = isROwner || m.fromMe
const isMods = isOwner || global.mods.map(v => v.replace(/[^0-9]/g, '') + '@s.whatsapp.net').includes(m.sender)
const isPrems = isROwner || global.db.data.users[m.sender].premiumTime > 0

if (opts['nyimak'])
return
if (!isROwner && opts['self'])
return
if (opts['pconly'] && m.chat.endsWith('g.us'))
return
if (opts['gconly'] && !m.chat.endsWith('g.us'))
return
if (opts['swonly'] && m.chat !== 'status@broadcast')
return
if (typeof m.text !== 'string')
m.text = ''

if (opts['queque'] && m.text && !(isMods || isPrems)) {
let queque = this.msgqueque, time = 1000 * 5
const previousID = queque[queque.length - 1]
queque.push(m.id || m.key.id)
setInterval(async function () {
if (queque.indexOf(previousID) === -1) clearInterval(this)
await delay(time)
}, time)
}

if (m.isBaileys)
return
m.exp += Math.ceil(Math.random() * 10)

let usedPrefix
let _user = global.db.data && global.db.data.users && global.db.data.users[m.sender]
// لغة الرسائل غير المرتبطة بأمر (مضادات، إجابات ألعاب…): لغة هذا الشخص نفسه أولاً (آخر أمر كتبه)، لا لغة آخر من تكلم في القروب
{ const _st = als.getStore(); if (_st && !forcedBotLang() && !chatMode(global.db.data.chats?.[m.chat]) && !peekForcedLang(m.key?.id) && _user?.lang) _st.lang = _user.lang === 'es' ? 'es' : 'ar' }

const groupMetadata = (m.isGroup ? await getGroupMeta(this, m.chat) : {}) || {}
const participants = (m.isGroup ? groupMetadata.participants : []) || []
// مطابقة المرسل مع كل الصيغ الممكنة لهويته (id / lid / jid / phoneNumber) بعد نظام LID
const user = (m.isGroup ? findParticipant(conn, participants, [m.sender, m.key?.participant, m.key?.participantAlt, m.participant]) : {}) || {}
const _botIdCandidates = [this.user?.jid, this.user?.id, this.user?.lid, conn.user?.jid, conn.user?.id, conn.user?.lid]
const bot = (m.isGroup ? findParticipant(conn, participants, _botIdCandidates) : {}) || {}
const isRAdmin = user?.admin == 'superadmin' || false // Creador o admin principal
const isAdmin = isRAdmin || user?.admin == 'admin' // Admins
const isBotAdmin = !!(bot?.admin) // Si el bot es admin

if (m.isGroup && !bot?.id) {
console.log(`⭐ *تـحـقـق بـيـانـات الـبـوت*: لـم يـعـثـر عـلـى الـبـوت فـي قـائـمـة الـاعـضـاء | jid=${this.user?.jid} lid=${this.user?.lid} | participants=${participants.map(p => p.id + (p.lid ? '/lid:' + p.lid : '')).join(', ')}`)
}
if (m.isGroup && !user?.id) {
console.log(`⭐ *تـحـقـق بـيـانـات الـمـسـتـخـدم*: لـم يـعـثـر عـلـى الـمـرسـل فـي قـائـمـة الـاعـضـاء | sender=${m.sender} | participants=${participants.map(p => p.id + (p.lid ? '/lid:' + p.lid : '')).join(', ')}`)
}

if ((m.id.startsWith('NJX-') || (m.id.startsWith('BAE5') && m.id.length === 16) || (m.id.startsWith('B24E') && m.id.length === 20) || m.id.startsWith('FizzxyTheGreat-') || m.id.startsWith('Lyru-'))) return

const ___dirname = path.join(path.dirname(fileURLToPath(import.meta.url)), './plugins')
// مسار سريع: نحسب الأمر مرة واحدة للرسالة، فنتجاوز فوراً أي بلجن (بلا before ولا customPrefix) لا يطابقه بدل تجربة 196 تعبيراً نمطياً لكل رسالة
const _basePrefix = conn.prefix ? conn.prefix : global.prefix
let _fastCmd = null, _fastOff = !(_basePrefix instanceof RegExp)
if (!_fastOff) { const _pm = _basePrefix.exec(m.text || ''); if (_pm && _pm[0]) { _fastCmd = (m.text.slice(_pm[0].length).trim().split(' ').filter((v) => v)[0] || '').toLowerCase() } }
const _fastAlt = _fastCmd ? resolveCommand(_fastCmd).command : null
const _fastAccept = (pl) => _fastOff || (_fastCmd !== null && (_pluginAccepts(pl, _fastCmd) || (_fastAlt !== _fastCmd && _pluginAccepts(pl, _fastAlt)) || acceptsNorm(pl, _fastCmd) !== null))
for (let name in global.plugins) {
let plugin = global.plugins[name]
if (!plugin)
continue
if (plugin.disabled)
continue
const __filename = join(___dirname, name)
if (typeof plugin.all === 'function') {
try {
await plugin.all.call(this, m, { chatUpdate, __dirname: ___dirname, __filename })
} catch (e) {
await handleHookFailure({ conn: this, m, plugin: name, hook: 'all', error: e })
}
}

if (!opts['restrict'])
if (plugin.tags && plugin.tags.includes('admin')) {
continue
}
if (!plugin.customPrefix && typeof plugin.before !== 'function' && !_fastAccept(plugin)) continue
const str2Regex = str => str.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
let _prefix = plugin.customPrefix ? plugin.customPrefix : conn.prefix ? conn.prefix : global.prefix
let match = (_prefix instanceof RegExp ?
[[_prefix.exec(m.text), _prefix]] :
Array.isArray(_prefix) ?
_prefix.map(p => {
let re = p instanceof RegExp ?
p :
new RegExp(str2Regex(p))
return [re.exec(m.text), re]
}) :
typeof _prefix === 'string' ?
[[new RegExp(str2Regex(_prefix)).exec(m.text), new RegExp(str2Regex(_prefix))]] :
[[[], new RegExp]]
).find(p => p[1])
if (typeof plugin.before === 'function') {
let _stop = false
try { _stop = await plugin.before.call(this, m, { match, conn: this, participants, groupMetadata, user, bot, isROwner, isOwner, isRAdmin, isAdmin, isBotAdmin, isPrems, chatUpdate, __dirname: ___dirname, __filename }) } catch (e) { await handleHookFailure({ conn: this, m, plugin: name, hook: 'before', error: e }) }
if (_stop) continue
}
if (typeof plugin !== 'function')
continue
if ((usedPrefix = (match[0] || '')[0])) {
let noPrefix = m.text.replace(usedPrefix, '')
let [command, ...args] = noPrefix.trim().split` `.filter(v => v)
args = args || []
let _args = noPrefix.trim().split` `.slice(1)
let text = _args.join` `
command = (command || '').toLowerCase()
let fail = plugin.fail || global.dfail
const _accepts = (c) => plugin.command instanceof RegExp ?
plugin.command.test(c) :
Array.isArray(plugin.command) ? 
plugin.command.some(cmd => cmd instanceof RegExp ?
cmd.test(c) :
cmd === c
) :
typeof plugin.command === 'string' ?
plugin.command === c :
false
const _rc = resolveCommand(command)   // لغة الأمر: حروف عربية = عربي، غير ذلك = إسباني
_rc.lang = chatMode(global.db.data.chats?.[m.chat]) || peekForcedLang(m.key?.id) || _rc.lang   // زر مضغوط من قائمة إسبانية = إسباني حتى لو الأمر عربي
let isAccept = _accepts(command)
if (!isAccept && _rc.command !== command && _accepts(_rc.command)) { isAccept = true; command = _rc.command }
if (!isAccept) { const _nc = acceptsNorm(plugin, command); if (_nc) { isAccept = true; command = _nc } }   // همزة/شرطة سفلية: .إعفاء = .اعفاء

if (!isAccept)
continue
m.plugin = name
if (m.chat in global.db.data.chats || m.sender in global.db.data.users) {
let chat = global.db.data.chats[m.chat]
let user = global.db.data.users[m.sender]
if (name != 'own-unbanchat.js' && chat?.isBanned)
return
if (name != 'own-unbanuser.js' && user?.banned)
return
}
let adminMode = global.db.data.chats[m.chat].modoadmin
let curiosity = `${plugins.botAdmin || plugins.admin || plugins.group || plugins || noPrefix || hl ||  m.text.slice(0, 1) == hl || plugins.command}`
if (adminMode && !isOwner && !isROwner && m.isGroup && !isAdmin && curiosity) return 
if (plugin.rowner && plugin.owner && !(isROwner || isOwner)) {
fail('owner', m, this)
continue
}
if (plugin.rowner && !isROwner) { // bot
fail('rowner', m, this)
continue
}
if (plugin.owner && !isOwner) { // Numero de propietario
fail('owner', m, this)
continue
}
if (plugin.mods && !isMods) { // Moderador
fail('mods', m, this)
continue
}
if (plugin.premium && !isPrems) { // Premium
fail('premium', m, this)
continue
}
if (plugin.group && !m.isGroup) { // Solo Grupos
fail('group', m, this)
continue
} else if (plugin.botAdmin && !isBotAdmin) { // Bot Admin
fail('botAdmin', m, this)
continue
} else if (plugin.admin && !isAdmin) { // Usuario admin
fail('admin', m, this)
continue
}
if (plugin.private && m.isGroup) { // Solo privado
fail('private', m, this)
continue
}
if (plugin.register == true && _user.registered == false) {
fail('unreg', m, this)
continue
}
m.isCommand = true
let xp = 'exp' in plugin ? parseInt(plugin.exp) : 10 // Ganancia de xp por comando
if (xp > 2000)
m.reply('Exp limit') 
else
m.exp += xp
if (!isPrems && plugin.limit && plugin.diamond && global.db.data.users[m.sender].diamond < plugin.diamond * 1) {
this.reply(m.chat, `لـقـد نـفـذت الـمـاسـاتـك الـيـوم ⚠️\n\nمـن فـضـلـك اشـتـر مـاسـات بـكـتـابـة ${usedPrefix}شراء`, m)
continue
}
if (plugin.level > _user.level) {
this.reply(m.chat, `يـتـطـلـب الـمـسـتـوى *${plugin.level}*`, m)
continue
}
let extra = {match, usedPrefix, noPrefix, _args, args, command, text, conn: this, participants, groupMetadata, user, bot, isROwner, isOwner, isRAdmin, isAdmin, isBotAdmin, isPrems, chatUpdate, __dirname: ___dirname, __filename }
try {
m.lang = _rc.lang
try { const _c = global.db.data.chats[m.chat]; if (_c) _c.lastLang = _rc.lang; if (_user) _user.lang = _rc.lang } catch {}
extra.lang = _rc.lang
await als.run({ lang: _rc.lang, names: [m.pushName, _user?.name].filter(Boolean) }, () => plugin.call(this, m, extra))
if (!isPrems)
m.diamond = m.diamond || plugin.diamond || false
} catch (e) {
m.error = e
await als.run({ lang: _rc.lang, names: [] }, () => handleCommandFailure({ conn: this, m, plugin: name, command, error: e }))
} finally {

if (typeof plugin.after === 'function') {
try {
await plugin.after.call(this, m, extra)
} catch (e) {
console.error(e)
}
}
if (m.diamond)
m.reply(`💎 تـم اسـتـخـدام مـاسـة واحـدة *${+m.diamond}*`)
}
break
}
}
} catch (e) {
console.error(e)
} finally {
if (opts['queque'] && m.text) {
const quequeIndex = this.msgqueque.indexOf(m.id || m.key.id)
if (quequeIndex !== -1)
this.msgqueque.splice(quequeIndex, 1)
}

let user, stats = global.db.data.stats
if (m) { let utente = global.db.data.users[m.sender]
if (utente.muto == true) {
let bang = m.key.id
let cancellazzione = m.key.participant
await conn.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: bang, participant: cancellazzione }})
}

if (m.sender && (user = global.db.data.users[m.sender])) {
user.exp += m.exp
user.diamond -= m.diamond * 1
}

let stat
if (m.plugin) {
let now = +new Date
if (m.plugin in stats) {
stat = stats[m.plugin]
if (!isNumber(stat.total))
stat.total = 1
if (!isNumber(stat.success))
stat.success = m.error != null ? 0 : 1
if (!isNumber(stat.last))
stat.last = now
if (!isNumber(stat.lastSuccess))
stat.lastSuccess = m.error != null ? 0 : now
} else
stat = stats[m.plugin] = {
total: 1,
success: m.error != null ? 0 : 1,
last: now,
lastSuccess: m.error != null ? 0 : now
}
stat.total += 1
stat.last = now
if (m.error == null) {
stat.success += 1
stat.lastSuccess = now
}}}

try {
if (!opts['noprint']) await (await import(`./lib/print.js`)).default(m, this)
} catch (e) {
console.log('[print]', e?.message)}
let settingsREAD = global.db.data.settings[this.user.jid] || {}  
if (opts['autoread']) await this.readMessages([m.key])
if (settingsREAD.autoread2) await this.readMessages([m.key])  
//if (settingsREAD.autoread2 == 'true') await this.readMessages([m.key])    

if (db.data.chats[m.chat].reaction && m.text.match(/(ción|dad|aje|oso|بوت|تست|pero|tion|age|ous|ate|رياض|but|ify)/gi)) {
let emot = pickRandom(["😀", "😃", "😄", "😁", "😆", "🥹", "😅", "😂", "🤣", "🥲", "☺️", "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜", "🤪", "🤨", "🧐", "🤓", "😎", "🥸", "🤩", "🥳", "😏", "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣", "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠", "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😶‍🌫️", "😱", "😨", "😰", "😥", "😓", "🤗", "🤔", "🫣", "🤭", "🫢", "🫡", "🤫", "🫠", "🤥", "😶", "🫥", "😐", "🫤", "😑", "🫨", "😬", "🙄", "😯", "😦", "😧", "😮", "😲", "🥱", "😴", "🤤", "😪", "😮‍💨", "😵", "😵‍💫", "🤐", "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕", "🤑", "🤠", "😈", "👿", "👺", "🤡", "💩", "👻", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾", "🫶", "👍", "✌️", "🙏", "🫵", "🤏", "🤌", "☝️", "🖕", "🙏", "🫵", "🫂", "🐱", "🤹‍♀️", "🤹‍♂️", "🗿", "✨", "⚡", "🔥", "🌈", "🩷", "❤️", "🧡", "💛", "💚", "🩵", "💙", "💜", "🖤", "🩶", "🤍", "🤎", "💔", "❤️‍🔥", "❤️‍🩹", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "🏳️‍🌈", "👊", "👀", "💋", "🫰", "💅", "👑", "🐣", "🐤", "🐈"])
if (!m.fromMe) return this.sendMessage(m.chat, { react: { text: emot, key: m.key }})
}
function pickRandom(list) { return list[Math.floor(Math.random() * list.length)]}
}}

export async function participantsUpdate(u) {
return als.run({ lang: _chatLang(u?.id, this), names: [] }, () => _participantsUpdate.call(this, u))
}
async function _participantsUpdate({ id, participants, action }) {
try {
// تحديث فوري لكاش المجموعة حتى يتعرف البوت على الأدمن الجدد مباشرة
invalidateGroup(id)
try { const c = this.chats?.[id]; if (c) delete c.metadata } catch {}
// baileys v7: عناصر participants قد تكون نصوصاً أو كائنات {id, lid, phoneNumber, admin}
participants = (participants || []).map(p => typeof p === 'string' ? lidToPn(p) : (p.phoneNumber || lidToPn(p.id))).filter(Boolean)
if (!participants.length) return
if (opts['self']) return
if (global.db.data == null) await loadDatabase()
let chat = global.db.data.chats[id]
if (!chat || typeof chat !== 'object') chat = global.db.data.chats[id] = { isBanned: false, welcome: true, detect: false, detect2: true, sWelcome: '', sBye: '', sPromote: '', sDemote: '', delete: true, antiLink: false, antiTraba: true, antiToxic: false, viewonce: true, nsfw: true, reaction: true, antiSticker: false, antibule: false, audios: true, game: true, modoadmin: false, expired: 0 }
if (!('welcome' in chat)) chat.welcome = true
let text = ''
switch (action) {
case 'add':
case 'remove':
case 'leave': {
if (!chat.welcome) break
const isAdd = action === 'add'
const groupMetadata = (await getGroupMeta(this, id, true)) || (this.chats?.[id] || {}).metadata || {}
const subject = groupMetadata.subject || await this.getName(id).catch(() => '') || ''
const desc = groupMetadata.desc?.toString() || '*⚠️ هـذه الـمـجـمـوعـة لـا تـحـتـوي عـلـى وصـف ⚠️*'
for (const user of participants) {
let pp = './src/avatar_contact.png'
try { pp = await this.profilePictureUrl(user, 'image') } catch (e) {}
let apii
try { apii = await this.getFile(pp) } catch { apii = await this.getFile('./src/avatar_contact.png') }
text = (isAdd ? (chat.sWelcome || this.welcome || conn.welcome || 'مـرحـبـا بـك @user!').replace('@date', global.fecha || '').replace('@time', global.tiempo || '').replace('@readMore', global.readMore || '').replace('@subject', subject).replace('@desc', desc) :
(chat.sBye || this.bye || conn.bye || 'الـى الـلـقـاء @user!')).replace('@user', '@' + user.split('@')[0]).replace('@date', global.fecha || '').replace('@time', global.tiempo || '')
let links = (global.linkSity || []).getRandom?.() || ''
const opt = { keepAdReply: true, ...(global.fkontak ? { quoted: global.fkontak } : {}) }
await this.sendMessage(id, { text: text,
contextInfo: {
forwardingScore: 9999999,
isForwarded: true,
mentionedJid: [user],
"externalAdReply": {
"showAdAttribution": true,
"renderLargerThumbnail": true,
"thumbnail": apii.data,
"title": `${isAdd ? '乂 مـــــــنور/ه 乂' : '乂 وداعــــــــــا 乂'}`,
"body": global.packname || '',
"containsAutoReply": true,
"mediaType": 1,
sourceUrl: links }}}, opt).catch(async () => { await this.sendMessage(id, { text, mentions: [user] }).catch(e => console.error('[welcome]', e?.message)) })
apii.data = ''
}
break
}
case 'promote':
case 'promover':
text = (chat.sPromote || this.spromote || conn.spromote || '@user اصـبـح الـان مـشـرفـا')
case 'demote':
case 'degradar':
if (!text) text = (chat.sDemote || this.sdemote || conn.sdemote || '@user لـم يـعـد مـشـرفـا')
text = text.replace('@user', '@' + participants[0].split('@')[0])
if (chat.detect) await this.sendMessage(id, { text, mentions: this.parseMention(text) })
break
}
} catch (e) { console.error('[participantsUpdate]', e) }
}

export async function groupsUpdate(groupsUpdate) {
for (const g of groupsUpdate || []) if (g?.id) invalidateGroup(g.id)

if (opts['self'])
return
for (const groupUpdate of groupsUpdate) {
const id = groupUpdate.id
if (!id) continue
let chats = global.db.data.chats[id], text = ''
if (!chats?.detect) continue
if (groupUpdate.desc) text = (chats.sDesc || this.sDesc || conn.sDesc || 'تـم تـغـيـيـر الـوصـف الـى \n@desc').replace('@desc', groupUpdate.desc)
if (groupUpdate.subject) text = (chats.sSubject || this.sSubject || conn.sSubject || 'تـم تـغـيـيـر اسـم الـمـجـمـوعـة الـى \n@group').replace('@subject', groupUpdate.subject)
if (groupUpdate.icon) text = (chats.sIcon || this.sIcon || conn.sIcon || 'تـم تـغـيـيـر صـورة الـمـجـمـوعـة').replace('@icon', groupUpdate.icon)
if (groupUpdate.revoke) text = (chats.sRevoke || this.sRevoke || conn.sRevoke || 'تـم تـغـيـيـر رابـط الـمـجـمـوعـة الـى\n@revoke').replace('@revoke', groupUpdate.revoke)
if (!text) continue
await this.sendMessage(id, { text, mentions: this.parseMention(text) })
}}

export async function callUpdate(callUpdate) {

let isAnticall = global.db.data.settings[this.user.jid].antiCall
if (!isAnticall) return
for (let cs of callUpdate) {
if (cs.isGroup == false) {
if (cs.status == "offer") {
let callmsg = await this.reply(cs.from, `مـرحـبـا *@${cs.from.split('@')[0]}*، ${cs.isVideo ? 'مـكـالـمـات الـفـيـديـو' : 'الـمـكـالـمـات'} مـمـنـوعـة، سـيـتـم حـظـرك`, false, { mentions: [cs.from] })
let vcard = `BEGIN:VCARD\nVERSION:3.0\nN:;𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃 👑;;;\nFN:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃\nORG:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃 👑\nTITLE:\nitem1.TEL;waid=18134039996:+598 9999\nitem1.X-ABLabel:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃 👑\nX-WA-BIZ-DESCRIPTION:فـقـط امـور الـبـوت.\nX-WA-BIZ-NAME:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃 👑\nEND:VCARD`
await this.sendMessage(cs.from, { contacts: { displayName: '𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃 👑', contacts: [{ vcard }] }}, {quoted: callmsg})
await this.updateBlockStatus(cs.from, 'block')
}}}
}

export async function deleteUpdate(message) {
try {
const { fromMe, id, participant } = message
if (fromMe) return 
let msg = this.serializeM(this.loadMessage(id))
let chat = global.db.data.chats[msg?.chat] || {}
if (!chat?.delete) return 
if (!msg) return 
if (!msg?.isGroup) return 
await this.sendMessage(msg.chat, {text: `🔎 قـام بـحـذف رسـالـة
🧃 *الـاسـم:* @${participant.split`@`[0]}\n
لـتـعـطـيـل هـذا الـخـيـار اسـتـخـدم: #تعطيل الحذف`, mentions: [participant]}, {quoted: msg})
this.copyNForward(msg.chat, msg).catch(e => console.log(e, msg))
} catch (e) {
console.error(e)
}}

//let fotos = ImgAll.getRandom()

global.dfail = (type, m, conn) => {

let msg = {
rowner: '*هـذه الـخـاصـيـة لـلـمـطـور فـقـط🥷🏻*',
owner: '*هـذه الـخـاصـيـة لـلـمـالـك فـقـط🥷🏻*',
mods: '*هـذا الـامـر لـلـمـشـرفـيـن فـقـط🥷🏻*',
premium: '*هـذه الـخـاصـيـة لـلـمـمـيـزيـن فـقـط🥷🏻*',
group: '*هـذا الـامـر للـمـجـمـوعـات فـقـط🥷🏻*',
private: '*هـذه الـخـاصـيـة فـي الـخـاص فـقـط🥷🏻*',
admin: '*هـذا الـامـر للـمـشـرفـين فـقـط🥷🏻*',
botAdmin: '*يـجـب ان اكـون مـشـرفـا للـتـنـفـيـذ🥷🏻*',
unreg: '> *يـجـب عـلـيـك الـتـسـجـيـل اولـا🥂*\n\n#تسجيل الاسم.العمر',
restrict: '*هـذه الـخـاصـيـة مـعـطـلـة حـالـيـا🥂*'
}[type]
if (msg) return conn.reply(m.chat, msg, m, { contextInfo:{ externalAdReply: {title: '📖'  + saludo + ' ' + nombre, body: '𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃', sourceUrl: global.channel, thumbnailUrl: random1() }}})

}
const file = global.__filename(import.meta.url, true);
watchFile(file, async () => {
  unwatchFile(file);
  console.log(chalk.redBright('Update \'handler.js\''));
  if (global.reloadHandler) console.log(await global.reloadHandler());
  
  if (global.conns && global.conns.length > 0 ) {
    const users = [...new Set([...global.conns.filter((conn) => conn.user && conn.ws.socket && conn.ws.socket.readyState !== ws.CLOSED).map((conn) => conn)])];
    for (const userr of users) {
      userr.subreloadHandler(false)
    }
  }
  
});
