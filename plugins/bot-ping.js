import { totalmem, freemem } from 'os'
import os from 'os'
import util from 'util'
import osu from 'node-os-utils'
import { performance } from 'perf_hooks'
import { sizeFormatter } from 'human-readable'
import speed from 'performance-now'
import { spawn, exec, execSync } from 'child_process'
const format = sizeFormatter({ std: 'JEDEC', decimalPlaces: 2, keepTrailingZeroes: false, render: (literal, symbol) => `${literal} ${symbol}B` })

var handler = async (m, { conn, usedPrefix }) => {

let timestamp = speed()
let latensi = speed() - timestamp

let _muptime = process.uptime() * 1000
let muptime = clockString(_muptime)

let chats = Object.entries(conn.chats).filter(([id, data]) => id && data.isChats)
let groups = Object.entries(conn.chats).filter(([jid, chat]) => jid.endsWith('@g.us') && chat.isChats && !chat.metadata?.read_only && !chat.metadata?.announce).map(v => v[0])

// ✅ النص المزخرف بالخط الممدد
let texto = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🚀 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ مـعـلـومـات الـسـرعـة والـخـادم
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ⚡ الـسـرعـة: ${latensi.toFixed(4)} ms
*. ⋅⊰ꕤ ┆* ⏱ مـدة الـتـشـغـيـل: ${muptime}
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 💬 الـدردشـات: ${chats.length} (خـاصـة)
*. ⋅⊰ꕤ ┆* 👥 الـمـجـمـوعـات: ${groups.length} (مـجـمـوعـات)
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 💻 الـرام (Ram): ${format(totalmem() - freemem())} / ${format(totalmem())}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *سـرعـة الـبـوت* ⏤͟͞★꙲⃝͟`.trim()

// ✅ إرسال الرسالة مع صورة خارجية (Thumbnail) ليكون احترافياً
await conn.sendMessage(m.chat, { 
  text: texto, 
  contextInfo: { 
    externalAdReply: { 
      title: '⚡ سرعة الاتصال', 
      body: 'تم التحقق من حالة البوت', 
      thumbnailUrl: 'https://telegra.ph/file/6cbf9148b572711e9b000.jpg', 
      sourceUrl: '', 
      mediaType: 1, 
      renderLargerThumbnail: true 
    }
  }
})

}
handler.help = ['ping']
handler.tags = ['bot']
handler.command = ['بينق', 'بينج', 'السرعة']

handler.register = true

export default handler

function clockString(ms) {
let h = isNaN(ms) ? '--' : Math.floor(ms / 3600000)
let m = isNaN(ms) ? '--' : Math.floor(ms / 60000) % 60
let s = isNaN(ms) ? '--' : Math.floor(ms / 1000) % 60
return [h, m, s].map(v => v.toString().padStart(2, 0)).join(':')
}