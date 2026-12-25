// بوت تيليجرام للتنصيب فقط — عملية مستقلة (يشغّلها index.js)، لا تعتمد على بوت واتساب الرئيسي
import './lib/tg-shim.js'
import fs from 'fs'
for (const d of ['db', 'YutaJadiBot']) { try { fs.mkdirSync(d, { recursive: true }) } catch {} }
process.on('uncaughtException', (e) => console.error('[tg uncaught]', e?.message || e))
process.on('unhandledRejection', (e) => console.error('[tg rejection]', e?.message || e))
const { startTelegram } = await import('./lib/telegram-installer.js')
await startTelegram()
setInterval(() => { try { global.gc?.() } catch {} }, 5 * 60 * 1000)
process.on('SIGTERM', () => process.exit(0))
