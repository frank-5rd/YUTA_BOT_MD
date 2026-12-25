import fetch from 'node-fetch'

const handler = async (m, { conn, args }) => {
    if (args.length < 2) {
        throw `
*━━━╄━✾ 「🥂」 ✾━╃━━━*
*⎆┇⚠️ يُـرجـى تـحـديـد الـلـغـة ثـم الـنـص ↞*
*⎆┇📌 مـثــال: ↞*
> .تنفيذ_الترجمة en مرحبا
*━━━╄━✾ 「🥂」 ✾━╃━━━*`
    }

    const lang = args[0].toLowerCase()
    const text = args.slice(1).join(' ')
    const url = `https://api.popcat.xyz/translate?to=${lang}&text=${encodeURIComponent(text)}`

    try {
        const res = await fetch(url)
        const data = await res.json()

        if (!data.translated) {
            throw `
*━━━╄━✾ 「🥂」 ✾━╃━━━*
*⎆┇❌ فـشـل فـي الـتـرجـمـة! ↞*
*⎆┇🔤 تـأكـد مـن إدخـال لـغـة مـدعـومـة ↞*
*━━━╄━✾ 「🥂」 ✾━╃━━━*`
        }

        const reply = `
*━━━╄━✾ 「🥂」 ✾━╃━━━*
*⎆┇🌍 الـلـغـة:* ${lang.toUpperCase()} ↞*
*⎆┇📖 الـتـرجـمـة:* ${data.translated} ↞*
*━━━╄━✾ 「🥂」 ✾━╃━━━*`

        await conn.sendMessage(m.chat, { text: reply }, { quoted: m })

    } catch (error) {
        const errMsg = `
*━━━╄━✾ 「🥂」 ✾━╃━━━*
*⎆┇⚠️ حـدث خـطـأ أثـنـاء الـتـرجـمـة! ↞*
*⎆┇🔁 الـتـفـاصـيـل:* جـرّب مـرة أخـرى بـعـد قـلـيـل ↞*
*━━━╄━✾ 「🥂」 ✾━╃━━━*`
        await conn.sendMessage(m.chat, { text: errMsg }, { quoted: m })
    }
}

handler.command = /^تنفيذ_الترجمة$/i
export default handler