var handler = async (m, { conn, text, usedPrefix, command }) => {

if (!text) return conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🚨 :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ يـجـب كـتـابـة الـبـلاغ.
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 📌 مـثـال: *${usedPrefix + command}* الأمر لا يعمل
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, m)

if (text.length < 10) return conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ ⚠️ :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ الـبـلاغ يـجـب أن يـكـون *10* أحـرف عـلـى الأقـل.
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, m)

if (text.length > 1000) return conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ ⚠️ :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ الـبـلاغ يـجـب أن لا يـتـجـاوز *1000* حـرف.
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, m)

let teks = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🚨 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ بـلاغ جـديـد!
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 📞 الـرقـم: Wa.me/${m.sender.split`@`[0]}
*. ⋅⊰ꕤ ┆* 📝 الـرسـالـة: ${text}
${m.quoted ? `*. ⋅⊰ꕤ ┆* 💬 الـرد: ${m.quoted.text}` : ''}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *بـلاغـات الـبـوت* ⏤͟͞★꙲⃝͟`

// ⚠️ قم بتغيير الرقم هنا إلى رقمك
conn.reply('201021902759@s.whatsapp.net', teks, null, { contextInfo: { mentionedJid: [m.sender] }})

conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ ✅ :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ تـم إرسـال الـبـلاغ لـلـمـالـك.
*. ⋅⊰ꕤ ┆* ⭔ سـيـتـم الـرد عـلـيـك قـريبـاً.
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, m)

}
handler.help = ['reporte', 'request']
handler.tags = ['bot']
handler.command = /^(ابلاغ|request|reporte|bugs|bug|report-owner|reportes|reportar)$/i

handler.register = true

export default handler