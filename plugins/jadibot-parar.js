var handler  = async (m, { conn }) => {
    
if (global.conn.user.jid == conn.user.jid) conn.reply(m.chat, '⭐ *لـمـاذا لـا تـذهـب مـبـاشـرة لـرقـم الـبـوت؟*', m, fake, )
else {
await conn.reply(m.chat, '⭐ سـيـتـم اطـفـائـي', m, fake, )
conn.isInit = false
conn.ws.close()
}
      
}
handler.help = ['berhenti','stop']
handler.tags = ['jadibot']
handler.command = /^(توقف|stop)$/i

handler.owner = true
  
handler.fail = null
  
export default handler
