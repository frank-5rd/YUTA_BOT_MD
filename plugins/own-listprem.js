let handler = async (m, { conn }) => {
    let users = global.db.data.users
    let now = Date.now()
    let premList = Object.entries(users).filter(([id, u]) => u.premium && u.premiumTime > now)

    if (!premList.length) return m.reply('*✳️ لا يـوجـد أعـضـاء مـمـيـزون حـالـيـا*')

    let text = `*╭・・・・☆・・・・・・☆ ・・・・*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*┆ ⋮ ⋅.⊹ ⭐ قـائـمـة الـمـمـيـزيـن ⋅.⊹*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*\n`

    let mentions = []
    let i = 1
    for (let [id, u] of premList) {
        let remain = Math.max(0, Math.ceil((u.premiumTime - now) / 86400000))
        text += `*. ⋅⊰ꕤ ┆* ${i}. @${id.split('@')[0]} — ${remain} يـوم مـتـبـقـي\n`
        mentions.push(id)
        i++
    }
    text += `*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*\n⏤͟͞★꙲⃝͟ *𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃* ⏤͟͞★꙲⃝͟`

    await conn.reply(m.chat, text, m, { mentions })
}

handler.help = ['المميزين']
handler.tags = ['owner']
handler.command = ['المميزين', 'قائمةالمميزين', 'listprem']
handler.rowner = true

export default handler
