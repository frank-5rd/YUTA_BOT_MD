import TicTacToe from '../lib/tictactoe.js'

var handler = async (m, { conn, usedPrefix, command, text }) => {

conn.game = conn.game ? conn.game : {}
if (Object.values(conn.game).find(room => room.id.startsWith('tictactoe') && [room.game.playerX, room.game.playerO].includes(m.sender))) throw `*⚠️ لا تـزال فـي لـعـبـه، اكـتـب ${usedPrefix}delttt لإنـهـاء الـلـعـبـه*`
if (!text) return conn.reply(m.chat, `*اخـتـر اسـمـا لـلـغـرفـه*`, m, fake, )
let room = Object.values(conn.game).find(room => room.state === 'WAITING' && (text ? room.name === text : true))
if (room) {
conn.reply(m.chat, '✅ *تـم إيـجـاد شـريـك*', m, fake, )
room.o = m.chat
room.game.playerO = m.sender
room.state = 'PLAYING'
let arr = room.game.render().map(v => {
return {
X: '❎',
O: '⭕',
1: '1️⃣',
2: '2️⃣',
3: '3️⃣',
4: '4️⃣',
5: '5️⃣',
6: '6️⃣',
7: '7️⃣',
8: '8️⃣',
9: '9️⃣',
}[v]
})
let str = `فـي انـتـظـار @${room.game.currentTurn.split('@')[0]} كـلاعـب أول

${arr.slice(0, 3).join('')}
${arr.slice(3, 6).join('')}
${arr.slice(6).join('')}       

*مـعـرف الـغـرفـه* ${room.id}

*⚠️ الـقـواعـد*

اصـنـع 3 صـفـوف مـن الـرمـوز عـمـوديـا أو أفـقـيـا أو قـطـريـا لـلـفـوز
اكـتـب *استسلم* لـلـخـروج مـن الـلـعـبـه وتـسـجـيـل خـسـارتـك.`.trim()
if (room.x !== room.o) await conn.reply(room.x, str, m, {
mentions: conn.parseMention(str)
})
await conn.reply(room.o, str, m, {
mentions: conn.parseMention(str)
})
} else {
room = {
id: 'tictactoe-' + (+new Date),
x: m.chat,
o: '',
game: new TicTacToe(m.sender, 'o'),
state: 'WAITING'
}
if (text) room.name = text
        
conn.reply(m.chat, `*فـي انـتـظـار شـريـك*\n\nاكـتـب الأمـر الـتـالـي لـلـقـبـول\n*${usedPrefix + command} ${text}*\n\n🎁 الـمـكـافـأه: *4999 XP*`, m, {
mentions: conn.parseMention(text)
})
        
conn.game[room.id] = room
}

}
handler.help = ['tictactoe']
handler.tags = ['juegos']
handler.command = ['اكس', 'ttc', 'ttt', 'xo']

handler.register = true

export default handler
