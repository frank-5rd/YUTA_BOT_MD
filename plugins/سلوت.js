let SYMBOLS = ['🍒', '🍋', '🍇', '🍉', '⭐', '💎', '7️⃣']

let handler = async (m, { conn, text }) => {
  if (!global.db.data.users[m.sender]) {
    global.db.data.users[m.sender] = { money: 5000, bank: 0, lastDaily: 0 }
  }
  let user = global.db.data.users[m.sender]
  if (typeof user.money !== 'number') user.money = 0

  let bet = parseInt(text)
  if (!text || isNaN(bet) || bet < 1) throw `✳️ حـدد مـبـلـغ الـرهـان\n\n📌 مـثـال: *سـلـوت 100*`
  if (bet > user.money) throw `✳️ رصـيـدك غـيـر كـافـي\n\n💵 رصـيـدك الـحـالـي: ${user.money}`

  let a = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
  let b = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
  let c = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]

  let win = 0
  let resultText
  if (a === b && b === c) {
    win = bet * (a === '7️⃣' ? 10 : 5)
    resultText = `🎉 *فـوز كـبـيـر!*`
  } else if (a === b || b === c || a === c) {
    win = Math.floor(bet * 1.5)
    resultText = `✨ *فـوز بـسـيـط!*`
  } else {
    win = -bet
    resultText = `💔 *خـسـارة، حـظ أوفـر الـمـرة الـقـادمـة*`
  }

  user.money += win

  await m.reply(`*╭・・・・☆・・・・・・☆ ・・・・*
*┆ ⋮ ⋅.⊹ 🎰 سـلـوت مـاشـيـن ⋅.⊹*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*. ⋅⊰ꕤ ┆*      [ ${a} | ${b} | ${c} ]
*. ⋅⊰ꕤ ┆* ${resultText}
*. ⋅⊰ꕤ ┆* ${win >= 0 ? `+${win} 💵` : `${win} 💵`}
*. ⋅⊰ꕤ ┆* 💰 رصـيـدك الـآن: ${user.money}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃* ⏤͟͞★꙲⃝͟`)
}

handler.help = ['سلوت <المبلغ>']
handler.tags = ['game']
handler.command = ['سلوت', 'slot']

export default handler
