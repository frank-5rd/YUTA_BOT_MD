import { askAI } from '../lib/ai.js'
import { sendAI } from '../lib/ai-reply.js'

// Copilot Think Deeper: يجرّب Copilot بوضعه الخاص أولاً، وإن تعذّر يسقط إلى بقية المزودين تلقائياً
let handler = async (m, { conn, command, text }) => {
    if (!text) return m.reply(`*مثال : .${command} ما هو الفضاء؟*`)
    let r
    try { r = await askAI(text, { lang: m.lang, only: ['copilot'], mode: 'reasoning' }) } catch { r = await askAI(text, { lang: m.lang }) }
    await sendAI(conn, m, r.text, { title: '🤖 الذكاء الاصطناعي', body: '𝐎𝐰𝐧𝐞𝐫: 𝐑𝐢𝐲𝐚𝐝 🥂', thumbUrl: 'https://files.catbox.moe/ad0r72.jpg' })
}

handler.help = ['كوبيلوت-عميق']
handler.command = ['كوبيلوت-عميق', 'copilot-think']
handler.tags = ['ia']

export default handler
