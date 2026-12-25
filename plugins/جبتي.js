import { askAI } from '../lib/ai.js'
import { sendAI } from '../lib/ai-reply.js'

let handler = async (m, { conn, text }) => {
    if (!text) return m.reply('*مثال: .جبتي ما هو الفضاء؟*')
    const r = await askAI(text, { lang: m.lang })
    // نص الدردشة + صندوق عنوان بصورة مصغرة واحدة (نفس الشكل المعتمد)
    await sendAI(conn, m, r.text, { title: '🧠 الذكاء الاصطناعي', body: 'بواسطة رياض 🥂', thumbUrl: 'https://files.catbox.moe/o98u8r.jpg' })
}

handler.help = ['جبتي']
handler.command = ['جبتي']
handler.tags = ['ia']

export default handler
