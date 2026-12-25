let handler = async (m, { conn }) => {
  let ownerNumber = (global.owner?.[0]?.[0] || '').replace(/[^0-9]/g, '')
  let ownerName = global.owner?.[0]?.[1]?.replace(/[🥷🏻⭐️✨👑]/g, '').trim() || global.author || 'الـمـطـور'
  let ownerJid = ownerNumber + '@s.whatsapp.net'

  let caption = `
*╭・・・・☆・・・・・・☆ ・・・・*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*┆ ⋮ ⋅.⊹ 👨‍💻 مـعـلـومـات الـمـطـور ⋅.⊹*
*┆ ⋮ . ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
*. ⋅⊰ꕤ ┆* 🥷🏻 *الاســـم:* ${ownerName}
*. ⋅⊰ꕤ ┆* ☎️ *الـتـواصـل:* wa.me/${ownerNumber}
*. ⋅⊰ꕤ ┆* 🤖 *مـطـور:* ⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃* ⏤͟͞★꙲⃝͟`.trim()

  let vcard = `BEGIN:VCARD\nVERSION:3.0\nN:;${ownerName};;;\nFN:${ownerName}\nORG:𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃;\nitem1.TEL;waid=${ownerNumber}:${ownerNumber}\nitem1.X-ABLabel:الـمـطـور\nEND:VCARD`

  await conn.reply(m.chat, caption, m)
  await conn.sendMessage(m.chat, { contacts: { displayName: ownerName, contacts: [{ vcard }] } }, { quoted: m })
}

handler.help = ['المطور']
handler.tags = ['main']
handler.command = ['المطور', 'مطور', 'المالك', 'دعمفني', 'developer', 'owner']

export default handler
