let handler = async (m, { conn, text }) => {
    let who
    if (m.isGroup) who = m.mentionedJid[0] ? m.mentionedJid[0] : (m.quoted ? m.quoted.sender : null)
    else who = null
    let targetName = who ? '@' + who.split('@')[0] : (text || 'الـهـدف')

    let steps = [
        '🔎 جـاري الـبـحـث عـن الـهـدف',
        '📡 الاتـصـال بـالـخـوادم',
        '🔓 مـحـاولـة اخـتـراق كـلـمـة الـسـر',
        '📂 نـسـخ الـبـيـانـات',
        '💻 تـثـبـيـت وصـول كـامـل'
    ]

    let sent = await conn.reply(m.chat, `*╭・・・・☆・・・・・・☆ ・・・・*
*┆ ⋮ ⋅.⊹ 🎭 مـحـاكـاة اخـتـراق وهـمـيـة ⋅.⊹*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*. ⋅⊰ꕤ ┆* الـهـدف: ${targetName}
*. ⋅⊰ꕤ ┆* ${steps[0]} [░░░░░░░░░░] 0%
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, m, who ? { mentions: [who] } : {})

    for (let i = 1; i < steps.length; i++) {
        await new Promise(r => setTimeout(r, 1200))
        let pct = Math.round((i / (steps.length - 1)) * 100)
        let bars = Math.round(pct / 10)
        let bar = '█'.repeat(bars) + '░'.repeat(10 - bars)
        try {
            await conn.sendMessage(m.chat, {
                text: `*╭・・・・☆・・・・・・☆ ・・・・*
*┆ ⋮ ⋅.⊹ 🎭 مـحـاكـاة اخـتـراق وهـمـيـة ⋅.⊹*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*. ⋅⊰ꕤ ┆* الـهـدف: ${targetName}
*. ⋅⊰ꕤ ┆* ${steps[i]} [${bar}] ${pct}%
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`,
                edit: sent.key
            })
        } catch { }
    }

    await new Promise(r => setTimeout(r, 800))
    await conn.reply(m.chat, `*╭・・・・☆・・・・・・☆ ・・・・*
*┆ ⋮ ⋅.⊹ 😂 كـشـف الـمـقـلـب ⋅.⊹*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*. ⋅⊰ꕤ ┆* هـذا الأمـر تـمـثـيـلـي بـالـكـامـل وللـتـسـلـيـة فـقـط
*. ⋅⊰ꕤ ┆* لا يـقـوم الـبـوت بـأي اخـتـراق أو وصـول حـقـيـقـي لـبـيـانـات أحـد 🤍
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃* ⏤͟͞★꙲⃝͟`, m, who ? { mentions: [who] } : {})
}

handler.help = ['تهكير <@user>']
handler.tags = ['fun']
handler.command = ['تهكير', 'هاك', 'hack']

export default handler
