var handler = async (m, { conn, text, usedPrefix, command }) => {

if (!text) return conn.reply(m.chat, `🎌 *أدخـل نـص الـسـؤال*\n\nمـثـال، !${command} هـل سـتـمـطـر الـيـوم؟`, m, fake, )
m.react('❔')
await delay(1000 * 1)
m.react('❓')
await delay(1000 * 1)
m.react('❔')
await delay(1000 * 1)

conn.reply(m.chat, `🚩 *الأسـئـلـة - Curiosity*\n\n⬡ *الـسـؤال:* ${text}\n⬡ *الإجـابـه:* ${['نـعـم','ربـمـا نـعـم','مـن الـمـمـكـن','غـالـبـا لا','لا','مـسـتـحـيـل','لـمـاذا تـسـأل هـذه الأسـئـلـه','لـهـذا سـأتـركـك','لـمـاذا تـريـد أن تـعـرف','لـن أخـبـرك بـالإجـابـه'].getRandom()}`, m, fake, )

}
handler.help = ['pregunta']
handler.tags = ['juegos']
handler.command = /^سؤال$/i

handler.register = true

export default handler

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
