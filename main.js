process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1' 
import './lib/env.js'   // يقرأ .env قبل config.js وقبل أي شيء
import './config.js' 
import { ensureDir, startJanitor, startMemoryGuard } from './lib/janitor.js'
import { budgets } from './lib/resources.js'
import { createRequire } from 'module'
import path, { join } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { platform } from 'process'
import * as ws from 'ws'
import { readdirSync, statSync, unlinkSync, existsSync, readFileSync, rmSync, watch } from 'fs'
import yargs from 'yargs'
import { spawn } from 'child_process'
import lodash from 'lodash'
import chalk from 'chalk'
import fs from 'fs'
import { watchFile, unwatchFile } from 'fs'  
import syntaxerror from 'syntax-error'
import { tmpdir } from 'os'
import { format } from 'util'
import P from 'pino'
import pino from 'pino'
import Pino from 'pino'
import { Boom } from '@hapi/boom'
import './lib/baileys-compat.js'
import qrcodeTerminal from 'qrcode-terminal'
import { makeWASocket, protoType, serialize, learnOwners } from './lib/simple.js'
import { gataJadiBot, checkSubBots } from './plugins/jadibot-serbot.js'
import { requestFixedCode, resetUnregistered, PAIR_CODE_VIEW } from './lib/pairing.js'
import {Low, JSONFile} from 'lowdb'
import { mongoDB, mongoDBV2 } from './lib/mongoDB.js'
import store from './lib/store.js'
import readline from 'readline'
import NodeCache from 'node-cache'
import boxen from 'boxen'
import pkg from 'google-libphonenumber'
const { PhoneNumberUtil } = pkg
const phoneUtil = PhoneNumberUtil.getInstance()
const { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion, makeCacheableSignalKeyStore, jidNormalizedUser } = await import('@whiskeysockets/baileys')
const { CONNECTING } = ws
const { chain } = lodash
const PORT = process.env.PORT || process.env.SERVER_PORT || 3000

protoType()
serialize()

global.__filename = function filename(pathURL = import.meta.url, rmPrefix = platform !== 'win32') {
return rmPrefix ? /file:\/\/\//.test(pathURL) ? fileURLToPath(pathURL) : pathURL : pathToFileURL(pathURL).toString();
}; global.__dirname = function dirname(pathURL) {
return path.dirname(global.__filename(pathURL, true));
}; global.__require = function require(dir = import.meta.url) {
return createRequire(dir);
};

global.API = (name, path = '/', query = {}, apikeyqueryname) => (name in global.APIs ? global.APIs[name] : name) + path + (query || apikeyqueryname ? '?' + new URLSearchParams(Object.entries({...query, ...(apikeyqueryname ? {[apikeyqueryname]: global.APIKeys[name in global.APIs ? global.APIs[name] : name]} : {})})) : '')
global.timestamp = { start: new Date }

const __dirname = global.__dirname(import.meta.url)

global.opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse());
global.prefix = new RegExp('^[' + (opts['prefix'] || '*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\\-.@').replace(/[|\\{}()[\]^$+*.\-\^]/g, '\\$&') + ']');

//global.db = new Low(/https?:\/\//.test(opts['db'] || '') ? new cloudDBAdapter(opts['db']) : new JSONFile(`${opts._[0] ? opts._[0] + '_' : ''}database.json`));
global.db = new Low(/https?:\/\//.test(opts['db'] || '') ? new cloudDBAdapter(opts['db']) : new JSONFile('database.json'))

global.DATABASE = global.db
global.loadDatabase = async function loadDatabase() {
if (global.db.READ) {
return new Promise((resolve) => setInterval(async function() {
if (!global.db.READ) {
clearInterval(this);
resolve(global.db.data == null ? global.loadDatabase() : global.db.data);
}}, 1 * 1000));
}
if (global.db.data !== null) return;
global.db.READ = true;
await global.db.read().catch(console.error);
global.db.READ = null;
global.db.data = {
users: {},
chats: {},
stats: {},
msgs: {},
sticker: {},
settings: {},
...(global.db.data || {}),
};
global.db.chain = chain(global.db.data);
};
loadDatabase();

global.chatgpt = new Low(new JSONFile(path.join(__dirname, '/db/chatgpt.json')));
global.loadChatgptDB = async function loadChatgptDB() {
if (global.chatgpt.READ) {
return new Promise((resolve) =>
setInterval(async function() {
if (!global.chatgpt.READ) {
clearInterval(this);
resolve( global.chatgpt.data === null ? global.loadChatgptDB() : global.chatgpt.data );
}}, 1 * 1000));
}
if (global.chatgpt.data !== null) return;
global.chatgpt.READ = true;
await global.chatgpt.read().catch(console.error);
global.chatgpt.READ = null;
global.chatgpt.data = {
users: {},
...(global.chatgpt.data || {}),
};
global.chatgpt.chain = lodash.chain(global.chatgpt.data);
};
loadChatgptDB();

// إنشاء كل المجلدات المطلوبة تلقائياً
// المجلدات تُنشأ عند الحاجة فقط (القاعدة والجلسات يُنشئها مكوّنها). tmp وحده يلزم للملفات المؤقتة
ensureDir('tmp'); ensureDir('db')
global.authFile = `YutaBotSession`
global.authFileJB = `YutaJadiBot`

const { useSafeAuthState } = await import('./lib/safeauth.js')
const {state, saveCreds} = await useSafeAuthState(global.authFile)
const msgRetryCounterCache = new NodeCache()
const {version} = await fetchLatestBaileysVersion()

let phoneNumber = global.botNumberCode
const methodCodeQR = process.argv.includes("qr")
const methodCode = !!phoneNumber || process.argv.includes("code")
const MethodMobile = process.argv.includes("mobile")

const rl = readline.createInterface({
input: process.stdin,
output: process.stdout,
terminal: true,
})
const question = (texto) => {
rl.clearLine(rl.input, 0)
return new Promise((resolver) => {
rl.question(texto, (respuesta) => {
rl.clearLine(rl.input, 0)
resolver(respuesta.trim())
})})
}

const colores = chalk.bold.green
const opcionQR = chalk.bgBlue.white
const opcionTexto = chalk.bgMagenta.white
let opcion
if (methodCodeQR) {
opcion = '1'
}
if (!methodCodeQR && !methodCode && !fs.existsSync(`./${authFile}/creds.json`)) {
do {
opcion = await question(colores('Seleccione una opción:\n') + opcionQR('1. Con código QR\n') + opcionTexto('2. Con código de texto de 8 dígitos\n--> '))
if (!/^[1-2]$/.test(opcion)) {
console.log(chalk.bold.redBright(`NO SE PERMITE NÚMEROS QUE NO SEAN ${chalk.bold.greenBright("1")} O ${chalk.bold.greenBright("2")}, TAMPOCO LETRAS O SÍMBOLOS ESPECIALES.\n${chalk.bold.yellowBright("CONSEJO: COPIE EL NÚMERO DE LA OPCIÓN Y PÉGUELO EN LA CONSOLA.")}`))
}} while (opcion !== '1' && opcion !== '2' || fs.existsSync(`./${authFile}/creds.json`))
}

const filterStrings = [
"Q2xvc2luZyBzdGFsZSBvcGVu", // "Closing stable open"
"Q2xvc2luZyBvcGVuIHNlc3Npb24=", // "Closing open session"
"RmFpbGVkIHRvIGRlY3J5cHQ=", // "Failed to decrypt"
"U2Vzc2lvbiBlcnJvcg==", // "Session error"
"RXJyb3I6IEJhZCBNQUM=", // "Error: Bad MAC" 
"RGVjcnlwdGVkIG1lc3NhZ2U=" // "Decrypted message" 
]

//console.info = () => {} 
//console.debug = () => {} 
//['log', 'warn', 'error'].forEach(methodName => redefineConsoleMethod(methodName, filterStrings))

// Verificar si se debe reintentar enviar un mensaje
const shouldRetryMessage = (msgKey) => {
const retryCount = msgRetryCounterCache.get(msgKey.id) || 0
if (retryCount >= 3) return false // Máximo 3 intentos
msgRetryCounterCache.set(msgKey.id, retryCount + 1)
return true
}

const connectionOptions = {
logger: pino({ level: 'silent' }),
browser: opcion == '1' ? ['YutaBot-MD', 'Edge', '2.0.0'] : methodCodeQR ? ['YutaBot-MD', 'Edge', '2.0.0'] : ['Ubuntu', 'Edge', '110.0.1587.56'],
auth: {
creds: state.creds,
keys: makeCacheableSignalKeyStore(state.keys, Pino({ level: "fatal" }).child({ level: "fatal" })),
},
markOnlineOnConnect: false, 
generateHighQualityLinkPreview: true, 
syncFullHistory: false,
//getMessage: async (clave) => {
//let jid = jidNormalizedUser(clave.remoteJid)
//let msg = await store.loadMessage(jid, clave.id)
//return msg?.message || ""
//},
getMessage: async (clave) => {
try {
let jid = jidNormalizedUser(clave.remoteJid)
let msg = await store.loadMessage(jid, clave.id)
return msg?.message || undefined
} catch (e) {
console.error(`Error al cargar mensaje de ${clave.remoteJid}:`, e.message)
if (e.message.includes("Bad MAC")) {
console.warn("Se detectó un problema con las claves de sesión. Podría ser necesario resincronizar.")
}
return undefined
}},
msgRetryCounterCache, // Resolver mensajes en espera
defaultQueryTimeoutMs: 60000,
connectTimeoutMs: 60000,
keepAliveIntervalMs: 25000,
retryRequestDelayMs: 500,
maxMsgRetryCount: 3,
emitOwnEvents: false,
shouldSyncHistoryMessage: () => false,
version,  
}

// 1) Ask for the number BEFORE creating the socket
let addNumber
if (!fs.existsSync(`./${authFile}/creds.json`) && (opcion === '2' || methodCode)) {
  opcion = '2'
  if (phoneNumber) {
    addNumber = phoneNumber.replace(/\D/g, '')
  } else {
    do {
      phoneNumber = await question(chalk.bgBlack(chalk.bold.greenBright(`Por favor, Ingrese el número de WhatsApp.\n${chalk.bold.yellowBright("Ejemplo: +201012345678")}\n${chalk.bold.magentaBright('---> ')}`)))
      phoneNumber = phoneNumber.replace(/\D/g, '')
      if (!phoneNumber.startsWith('+')) phoneNumber = `+${phoneNumber}`
    } while (!await isValidPhoneNumber(phoneNumber))
    rl.close()
    addNumber = phoneNumber.replace(/\D/g, '')
  }
}

// 2) Create the socket right before requesting the code
global.conn = makeWASocket(connectionOptions)

// 3) كود الربط يُطلب عند وصول حدث qr (أي بعد جاهزية الاتصال فعلياً) — وليس بمؤقت أعمى
let pairingBusy = false
let reconnecting = false
let attempts = 0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function scheduleReconnect() {
  if (reconnecting) return
  reconnecting = true
  try {
    const d = Math.min(30000, 2000 * 2 ** attempts++)
    await sleep(d)
    if (resetUnregistered(state.creds)) pairingBusy = false
    await global.reloadHandler(true)
  } catch (e) { console.error('[reconnect]', e?.message) }
  reconnecting = false
}

conn.isInit = false
conn.well = false

if (!opts['test']) {
if (global.db) setInterval(async () => {
try { if (global.db.data) await global.db.write() } catch (e) { console.error('[db]', e?.message) }
}, 30 * 1000)}
if (opts['server']) (await import('./server.js')).default(global.conn, PORT)

async function getMessage(key) {
if (store) {
} return {
conversation: 'SimpleBot',
}}

async function connectionUpdate(update) {  
const {connection, lastDisconnect, isNewLogin} = update
global.stopped = connection
if (isNewLogin) conn.isInit = true
const code = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.output?.payload?.statusCode
if (global.db.data == null) loadDatabase()
if (update.qr && addNumber && !pairingBusy && !conn.authState.creds.registered) {
pairingBusy = true
try {
const codeBot = await requestFixedCode(global.conn, addNumber)
console.log(chalk.bgBlueBright.bold.white('CÓDIGO DE VINCULACIÓN:'), chalk.bold.white(codeBot))
} catch (e) {
pairingBusy = false // نحاول من جديد مع الـ qr القادم
console.log(chalk.yellow('تعذّر طلب الكود، سأحاول مع الـ QR التالي:'), e?.message)
}
} else if (update.qr != 0 && update.qr != undefined && !addNumber) {
if (opcion == '1' || methodCodeQR) {
console.log(chalk.bold.yellow(`\n✅ ESCANEA EL CÓDIGO QR EXPIRA EN 45 SEGUNDOS`))
qrcodeTerminal.generate(update.qr, { small: true })}
}
if (connection == 'open') {
attempts = 0
if (conn.user?.id) conn.user.jid = conn.decodeJid(conn.user.id)
learnOwners(conn).catch(() => {})
console.log(boxen(chalk.bold(' ¡CONECTADO CON WHATSAPP! '), { borderStyle: 'round', borderColor: 'green', title: chalk.green.bold('● CONEXIÓN ●'), titleAlignment: 'center', float: 'center' }))}
let reason = new Boom(lastDisconnect?.error)?.output?.statusCode
if (connection === 'open' && !global.__startupCheckScheduled) { global.__startupCheckScheduled = true; setTimeout(() => import('./lib/health.js').then((h) => h.runStartupCheck(global.conn || conn)).catch(() => {}), 25_000) }
if (connection === 'open' && !conn.__joinedChannels) { conn.__joinedChannels = true; joinChannels(conn).catch(() => {}) }
if (connection === 'close' && !conn.authState.creds.registered) {
console.log(chalk.yellow('⚠️ الجلسة لم تكتمل بعد — تنظيف وإعادة المحاولة بكود جديد...'))
await scheduleReconnect()
return
}
if (connection === 'close') {
if (reason === DisconnectReason.badSession) {
console.log(chalk.bold.cyanBright(`\n⚠️ SIN CONEXIÓN, BORRE LA CARPETA ${global.authFile} Y ESCANEA EL CÓDIGO QR ⚠️`))
} else if (reason === DisconnectReason.connectionClosed) {
console.log(chalk.bold.magentaBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ☹\n┆ ⚠️ CONEXION CERRADA, RECONECTANDO....\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ☹`))
await scheduleReconnect()
} else if (reason === DisconnectReason.connectionLost) {
console.log(chalk.bold.blueBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ☂\n┆ ⚠️ CONEXIÓN PERDIDA CON EL SERVIDOR, RECONECTANDO....\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ☂`))
await scheduleReconnect()
} else if (reason === DisconnectReason.connectionReplaced) {
console.log(chalk.bold.yellowBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ✗\n┆ ⚠️ CONEXIÓN REEMPLAZADA, SE HA ABIERTO OTRA NUEVA SESION, POR FAVOR, CIERRA LA SESIÓN ACTUAL PRIMERO.\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ✗`))
} else if (reason === DisconnectReason.loggedOut) {
console.log(chalk.bold.redBright(`\n⚠️ SIN CONEXIÓN, BORRE LA CARPETA ${global.authFile} Y ESCANEA EL CÓDIGO QR ⚠️`))
} else if (reason === DisconnectReason.restartRequired) {
console.log(chalk.bold.cyanBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ✓\n┆ ❇️ CONECTANDO AL SERVIDOR...\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ✓`))
await scheduleReconnect()
} else if (reason === DisconnectReason.timedOut) {
console.log(chalk.bold.yellowBright(`\n╭┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ▸\n┆ ⌛ TIEMPO DE CONEXIÓN AGOTADO, RECONECTANDO....\n╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄ • • • ┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ▸`))
await scheduleReconnect()
} else {
console.log(chalk.bold.redBright(`\n⚠️❗ RAZON DE DESCONEXIÓN DESCONOCIDA: ${reason || 'No encontrado'} >> ${connection || 'No encontrado'}`))
await scheduleReconnect()
}}
}
process.on('uncaughtException', (e) => console.error('[uncaught]', e?.message || e))
process.on('unhandledRejection', (e) => console.error('[rejection]', e?.message || e))

let isInit = true
let handler = await import('./handler.js')
// بوت تيليجرام يعمل الآن كعملية مستقلة تماماً (telegram.js) ويُبلغ هذا البوت عبر IPC فقط
process.on('message', (msg) => {
if (msg && msg.type === 'rpc') import('./lib/webrpc.js').then((m) => m.handleRpc(msg)).catch((e) => { try { process.send({ type: 'rpc-result', id: msg.id, ok: false, error: String(e?.message || e) }) } catch {} })
if (msg && msg.type === 'start-subbot') setTimeout(() => checkSubBots().catch(() => {}), 1500)
if (msg && msg.type === 'stop-subbot') {
const c = (global.conns || []).find((x) => x?.user && String(x.user.jid || x.user.id).startsWith(String(msg.number)))
if (c) { try { c.ws.close() } catch {} ; try { c.ev.removeAllListeners() } catch {} ; const i = global.conns.indexOf(c); if (i >= 0) global.conns.splice(i, 1) }
}
})
// قائمة البوتات المتصلة لعملية تيليجرام المستقلة (قراءة فقط من جهتها)
setInterval(() => {
try {
const numbers = (global.conns || []).filter((c) => c?.user).map((c) => String(c.user.jid || c.user.id).split(/[:@]/)[0])
fs.writeFileSync('db/live.json', JSON.stringify({ at: Date.now(), numbers }))
} catch {}
}, 30 * 1000)
global.reloadHandler = async function(restatConn) {
try {
const Handler = await import(`./handler.js?update=${Date.now()}`).catch(console.error)
if (Object.keys(Handler || {}).length) handler = Handler
} catch (e) {
console.error(e)
}
if (restatConn) {
const oldChats = global.conn.chats
try {
global.conn.ws.close()
} catch { }
conn.ev.removeAllListeners()
global.conn = makeWASocket(connectionOptions, {chats: oldChats})
isInit = true
}
if (!isInit) {
conn.ev.off('messages.upsert', conn.handler)
conn.ev.off('group-participants.update', conn.participantsUpdate)
conn.ev.off('groups.update', conn.groupsUpdate)
conn.ev.off('message.delete', conn.onDelete)
conn.ev.off('call', conn.onCall)
conn.ev.off('connection.update', conn.connectionUpdate)
conn.ev.off('creds.update', conn.credsUpdate)
}

// معلومات المجموعات

conn.welcome = `*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*
*⊰ꕤ ┆🥂 أهـلًـا وسـهــلًـا بــك/ي 🥂*
*. ⋅⊰ꕤ ┆* 🥷🏻 الـعُـضـو: @user
*. ⋅⊰ꕤ ┆* 🥂 الـمـجـمـوعـة: @subject
*. ⋅⊰ꕤ ┆* 📖 يُـرجـى قِـراءة وصـف الـمـجـمـوعـة
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*\n@readMore\n@desc`
conn.bye = `*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*
*⊰ꕤ ┆🥂 وداعًــا*
*. ⋅⊰ꕤ ┆* 🥷🏻 الـعُـضـو: @user
*. ⋅⊰ꕤ ┆* 🥂 نـتـمـنـى لـك الـتَّـوفـيـق
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`
conn.spromote = '*@user* تَــمَّ تَــرْقِــيَــتُــهُ إلــى مُــشْــرِف.'
conn.sdemote = '*@user* تَــمَّ سَــحْــبُ صَــلَاحِــيَّــاتِ الإشْــرَاف.'
conn.sDesc = 'تَــمَّ تَــحْــدِيــثُ وَصْــفِ الـمَــجْــمُــوعَــة.\n\nالــوَصْــفُ الــجَــدِيــد:\n@desc'
conn.sSubject = 'تَــمَّ تَــغْــيِــيــرُ اسْــمِ الـمَــجْــمُــوعَــة.'
conn.sIcon = 'تَــمَّ تَــغْــيِــيــرُ صُــورَةِ الـمَــجْــمُــوعَــة.'
conn.sRevoke = 'تَــمَّ تَــحْــدِيــثُ رَابِــطِ دَعْــوَةِ الـمَــجْــمُــوعَــة.\nالــرَّابِــطُ الــجَــدِيــد:\n@revoke'

conn.handler = handler.handler.bind(global.conn)
conn.participantsUpdate = handler.participantsUpdate.bind(global.conn)
conn.groupsUpdate = handler.groupsUpdate.bind(global.conn)
conn.onDelete = handler.deleteUpdate.bind(global.conn)
conn.onCall = handler.callUpdate.bind(global.conn)
conn.connectionUpdate = connectionUpdate.bind(global.conn)
conn.credsUpdate = saveCreds.bind(global.conn, true)

conn.ev.on('messages.upsert', conn.handler)
conn.ev.on('group-participants.update', conn.participantsUpdate)
conn.ev.on('groups.update', conn.groupsUpdate)
conn.ev.on('message.delete', conn.onDelete)
conn.ev.on('call', conn.onCall)
conn.ev.on('connection.update', conn.connectionUpdate)
conn.ev.on('creds.update', conn.credsUpdate)
isInit = false
return true
}

const pluginFolder = global.__dirname(join(__dirname, './plugins/index'));
const pluginFilter = (filename) => /\.js$/.test(filename);
global.plugins = {};
async function filesInit() {
for (const filename of readdirSync(pluginFolder).filter(pluginFilter)) {
try {
const file = global.__filename(join(pluginFolder, filename));
const module = await import(file);
global.plugins[filename] = module.default || module;
} catch (e) {
conn.logger.error(e);
(global.pluginLoadErrors ||= {})[filename] = e?.message || String(e)
delete global.plugins[filename];
}}}
filesInit().then((_) => Object.keys(global.plugins)).catch(console.error)

global.reload = async (_ev, filename) => {
if (pluginFilter(filename)) {
const dir = global.__filename(join(pluginFolder, filename), true)
if (filename in global.plugins) {
if (existsSync(dir)) conn.logger.info(`Se acaba de actualizar el plugin: '${filename}'`)
else {
conn.logger.warn(`Se acaba de eliminar el plugin: '${filename}'`)
return delete global.plugins[filename]
}
} else conn.logger.info(`Nuevo plugin: '${filename}'`)
const err = syntaxerror(readFileSync(dir), filename, {
sourceType: 'module',
allowAwaitOutsideFunction: true,
});
if (err) conn.logger.error(`Error de sintaxis al cargar '${filename}'\n${format(err)}`)
else {
try {
const module = (await import(`${global.__filename(dir)}?update=${Date.now()}`))
global.plugins[filename] = module.default || module;
} catch (e) {
conn.logger.error(`Error require plugin '${filename}\n${format(e)}'`);(global.pluginLoadErrors ||= {})[filename] = e?.message || String(e)
} finally {
global.plugins = Object.fromEntries(Object.entries(global.plugins).sort(([a], [b]) => a.localeCompare(b)))
}}}};
Object.freeze(global.reload)
watch(pluginFolder, global.reload)
await global.reloadHandler()
async function _quickTest() {
const test = await Promise.all([
spawn('ffmpeg'),
spawn('ffprobe'),
spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-filter_complex', 'color', '-frames:v', '1', '-f', 'webp', '-']),
spawn('convert'),
spawn('magick'),
spawn('gm'),
spawn('find', ['--version']),
].map((p) => {
return Promise.race([
new Promise((resolve) => {
p.on('close', (code) => {
resolve(code !== 127)
});
}),
new Promise((resolve) => {
p.on('error', (_) => resolve(false))
})]);
}));
const [ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find] = test
const s = global.support = {ffmpeg, ffprobe, ffmpegWebp, convert, magick, gm, find}
Object.freeze(global.support)
}

// ───── تنظيف ذاتي + حارس ذاكرة يعتمدان على حدود السيرفر الفعلية (لا أرقام ثابتة) ─────
const BUD = budgets()
global.janitor = startJanitor({
  root: __dirname, sessionDirs: [authFile, authFileJB],
  onClean: () => { try { store.prune?.(300) } catch {} try { global.gc?.() } catch {} },
  log: (f, d) => console.log(chalk.dim(`🧹 تنظيف تلقائي: ${f} ملف مؤقت، ${d} مجلد فارغ`)),
})
import('./lib/siteurl.js').then((m) => m.startSiteLink()).catch(() => {})   // رابط الموقع يظهر في قائمة الأوامر عندما يعمل
startMemoryGuard({
  limitRssMB: BUD.restartRssMB,
  onTrim: () => { try { store.prune?.(120) } catch {} },
  onRestart: async (rss) => {
    console.log(chalk.yellow(`♻️ الذاكرة ${rss.toFixed(0)}MB (الحد ${BUD.restartRssMB}MB) — إعادة تشغيل نظيفة للحفاظ على السرعة`))
    try { if (global.db?.data) await global.db.write() } catch {}
    setTimeout(() => process.send ? process.send('reset') : process.exit(0), 1500)
  },
})

/*function purgeSession() {
let prekey = []
let directorio = readdirSync(`./${authFile}`)
let filesFolderPreKeys = directorio.filter(file => {
return file.startsWith('pre-key-')
})
prekey = [...prekey, ...filesFolderPreKeys]
filesFolderPreKeys.forEach(files => {
unlinkSync(`./${authFile}/${files}`)
})
} 

function purgeSessionSB() {
try {
const listaDirectorios = readdirSync(`./${authFileJB}/`);
let SBprekey = [];
listaDirectorios.forEach(directorio => {
if (statSync(`./${authFileJB}/${directorio}`).isDirectory()) {
const DSBPreKeys = readdirSync(`./${authFileJB}/${directorio}`).filter(fileInDir => {
return fileInDir.startsWith('pre-key-')
})
SBprekey = [...SBprekey, ...DSBPreKeys];
DSBPreKeys.forEach(fileInDir => {
if (fileInDir !== 'creds.json') {
unlinkSync(`./${authFileJB}/${directorio}/${fileInDir}`)
}})
}})
if (SBprekey.length === 0) {
console.log(chalk.bold.green(`\n╭» 🟡 YutaJadiBot 🟡\n│→ NADA POR ELIMINAR \n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️♻️`))
} else {
console.log(chalk.bold.cyanBright(`\n╭» ⚪ YutaJadiBot ⚪\n│→ ARCHIVOS NO ESENCIALES ELIMINADOS\n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️♻️`))
}} catch (err) {
console.log(chalk.bold.red(`\n╭» 🔴 YutaJadiBot 🔴\n│→ OCURRIÓ UN ERROR\n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️♻️\n` + err))
}}

function purgeOldFiles() {
const directories = [`./${authFile}/`, `./${authFileJB}/`]
directories.forEach(dir => {
readdirSync(dir, (err, files) => {
if (err) throw err
files.forEach(file => {
if (file !== 'creds.json') {
const filePath = path.join(dir, file);
unlinkSync(filePath, err => {
if (err) {
console.log(chalk.bold.red(`\n╭» 🔴 ARCHIVO 🔴\n│→ ${file} NO SE LOGRÓ BORRAR\n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️❌\n` + err))
} else {
console.log(chalk.bold.green(`\n╭» 🟣 ARCHIVO 🟣\n│→ ${file} BORRADO CON ÉXITO\n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️♻️`))
} }) }
}) }) }) }*/

function redefineConsoleMethod(methodName, filterStrings) {
const originalConsoleMethod = console[methodName]
console[methodName] = function() {
const message = arguments[0]
if (typeof message === 'string' && filterStrings.some(filterString => message.includes(atob(filterString)))) {
arguments[0] = ""
}
originalConsoleMethod.apply(console, arguments)
}}

//setInterval(async () => {
//if (stopped === 'close' || !conn || !conn.user) return
//await purgeSession()
//console.log(chalk.bold.cyanBright(`\n╭» 🔵 ${global.authFile} 🔵\n│→ SESIONES NO ESENCIALES ELIMINADAS\n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️♻️`))}, 1000 * 60 * 10) // 10 min

//setInterval(async () => {
//if (stopped === 'close' || !conn || !conn.user) return
//await purgeSessionSB()}, 1000 * 60 * 10) 

//setInterval(async () => {
//if (stopped === 'close' || !conn || !conn.user) return
//await purgeOldFiles()
//console.log(chalk.bold.cyanBright(`\n╭» 🟠 ARCHIVOS 🟠\n│→ ARCHIVOS RESIDUALES ELIMINADAS\n╰― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― ― 🗑️♻️`))}, 1000 * 60 * 10)

_quickTest().then(() => conn.logger.info(chalk.bold(`✨ CARGANDO...\n`.trim()))).catch(console.error)

let file = fileURLToPath(import.meta.url)
watchFile(file, () => {
unwatchFile(file)
console.log(chalk.bold.greenBright("SE ACTUALIZÓ 'main.js' CON ÉXITO".trim()))
import(`${file}?update=${Date.now()}`)
})

async function isValidPhoneNumber(number) {
try {
number = number.replace(/\s+/g, '')
// Si el número empieza con '+521' o '+52 1', quitar el '1'
if (number.startsWith('+521')) {
number = number.replace('+521', '+52'); // Cambiar +521 a +52
} else if (number.startsWith('+52') && number[4] === '1') {
number = number.replace('+52 1', '+52'); // Cambiar +52 1 a +52
}
const parsedNumber = phoneUtil.parseAndKeepRawInput(number)
return phoneUtil.isValidNumber(parsedNumber)
} catch (error) {
return false
}}

async function joinChannels(conn) {
for (const channelId of Object.values(global.ch || {})) {
await conn.newsletterFollow(channelId).catch(() => {})
}}
