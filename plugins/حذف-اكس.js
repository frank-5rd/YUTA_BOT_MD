var handler = async (m, { conn, text }) => {

let room = Object.values(conn.game).find(room => room.id.startsWith('tictactoe') && [room.game.playerX, room.game.playerO].includes(m.sender))
if (room == undefined) return conn.reply(m.chat,`🚩 *أنـت غـيـر مـسـجـل فـي أي جـولـة إكـس أو*`, m, fake, )
delete conn.game[room.id]
await conn.reply(m.chat, `✅ *تـم حـذف جـلـسـة الإكـس أو*`, m, fake, )

}
handler.help = ['delttt', 'delttc', 'delxo']
handler.tags = ['juegos']
handler.command = ['حذف_اكس', 'استسلم', 'فرار']

handler.register = true 
handler.group = true

export default handler
