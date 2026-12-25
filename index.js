import './lib/env.js'
import { budgets, describeBudget } from './lib/resources.js'
const BUD = budgets()   // يقرأ .env أولاً فترثه كل العمليات الفرعية (واتساب، تيليجرام، الموقع)
import { join, dirname } from 'path'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { setupMaster, fork } from 'cluster'
import { fork as forkProc } from 'child_process'
import { watchFile, unwatchFile } from 'fs'
import cfonts from 'cfonts'
import { createInterface } from 'readline'
import boxen from 'boxen'
import yargs from 'yargs'
import chalk from 'chalk'

// https://stackoverflow.com/a/50052194
const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(__dirname) // Incorpora la capacidad de crear el método 'require' 
const { name, author, version, description, collaborators } = require(join(__dirname, './package.json')) // https://www.stefanjudis.com/snippets/how-to-import-json-files-in-es-modules-node-js/
const { say } = cfonts
const rl = createInterface(process.stdin, process.stdout)
console.log(chalk.bold('🥂 Iniciando...'))
console.log(chalk.dim(describeBudget(BUD)))

const subtitleStyle = chalk.white.bold
const responseStyle = chalk.dim.bold

let activeCollaborators = ''
for (const key in collaborators) {
if (collaborators.hasOwnProperty(key)) {
activeCollaborators += collaborators[key] + ', '
}}
activeCollaborators = activeCollaborators.slice(0, -2)

cfonts.say('Yuta\nbot', {
align: 'center',           
gradient: ['red', 'blue'] 
})
cfonts.say(description, {
font: 'console',
align: 'center',
gradient: ['blue', 'magenta']
})
const message = `${subtitleStyle('Desarrollado por »')} ${responseStyle(author.name)}
${subtitleStyle('Código basado por »')} ${responseStyle(collaborators.col1)}
${subtitleStyle('Colaboradores activos »')} ${responseStyle(activeCollaborators)}
${subtitleStyle('Versión »')} ${responseStyle(version)}`
console.log(boxen(message, { padding: 1, margin: 1, borderStyle: 'double', borderColor: 'blue', float: 'center', }))

var isRunning = false
var mainProc = null
// ───── بوت تيليجرام: عملية منفصلة تماماً، تُعاد تلقائياً إذا سقطت دون التأثير على واتساب ─────
var tgProc = null, tgDelay = 3000
function startTelegramProc() {
tgProc = forkProc(join(__dirname, 'telegram.js'), [], { execArgv: [`--max-old-space-size=${BUD.tgHeap}`, '--expose-gc'] })
tgProc.on('message', (msg) => { try { mainProc?.send(msg) } catch {} })
tgProc.on('exit', (code) => {
console.log('⚠️ [telegram] توقف الكود', code, '— إعادة تشغيل خلال', tgDelay / 1000, 'ثوان')
setTimeout(startTelegramProc, tgDelay)
tgDelay = Math.min(tgDelay * 2, 60000)
})
setTimeout(() => { tgDelay = 3000 }, 60000)
}
// بوت تيليجرام للتنصيب: احتياطي فقط — يبدأ متأخراً بعد استقرار واتساب، وبشرط وجود TG_TOKEN
if (process.env.TG_TOKEN && process.env.TG_ENABLED !== '0') setTimeout(startTelegramProc, BUD.tgDelayMs)
// ───── موقع التنصيب: عملية منفصلة تماماً أيضاً (web.js)، تُعاد تلقائياً إذا سقطت ─────
var webProc = null, webDelay = 3000
function startWebProc() {
webProc = forkProc(join(__dirname, 'web.js'), [], { execArgv: [`--max-old-space-size=${BUD.webHeap}`] })
webProc.on('message', (msg) => { try { mainProc?.send(msg) } catch {} })
webProc.on('exit', (code) => {
console.log('⚠️ [web] توقف الكود', code, '— إعادة تشغيل خلال', webDelay / 1000, 'ثوان')
setTimeout(startWebProc, webDelay)
webDelay = Math.min(webDelay * 2, 60000)
})
setTimeout(() => { webDelay = 3000 }, 60000)
}
startWebProc()
async function start(file) {
if (isRunning) return
isRunning = true
const currentFilePath = new URL(import.meta.url).pathname
let args = [join(__dirname, file), ...process.argv.slice(2)]
setupMaster({exec: args[0], args: args.slice(1), execArgv: [`--max-old-space-size=${BUD.mainHeap}`, '--expose-gc'],
})
let p = fork()
mainProc = p
p.on('message', data => {
if (data && typeof data === 'object') { try { (data.type === 'rpc-result' ? webProc : tgProc)?.send(data) } catch {} ; return }
switch (data) {
case 'reset':
p.process.kill() // إعادة التشغيل تتم من حدث exit فقط (يمنع تشغيل نسختين)
break
case 'uptime':
p.send(process.uptime())
break
}})

p.on('exit', (_, code) => {
isRunning = false
console.log('⚠️ ERROR >> ', code)
setTimeout(() => start('main.js'), 2000)

if (code === 0) return
watchFile(args[0], () => {
unwatchFile(args[0])
start(file)
})})

let opts = new Object(yargs(process.argv.slice(2)).exitProcess(false).parse())
if (!opts['test'])
if (!rl.listenerCount()) rl.on('line', line => {
p.emit('message', line.trim())
})}

start('main.js')
