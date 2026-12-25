
let handler = async function (m, { conn, text, usedPrefix, command }) {
    try {
        let user = global.db.data.users[m.sender]

        if (!user.registered) {
            return m.reply(`
*━─━─━─━─━─━─━─━*
*❌  غــيــر مــســجــل  ❌*
*━─━─━─━─━─━─━─━*

⚠️ *أنـت غـيـر مـسـجـل بـالـفـعـل*
📌 *اسـتـخـدم الأمـر:* ${usedPrefix}تسجيل

*━─━─━─━─━─━─━─━*`)
        }

        if (!text) {
            return m.reply(`
*━─━─━─━─━─━─━─━*
*🔐  إلــغــاء الــتــســجــيــل  🔐*
*━─━─━─━─━─━─━─━*

⚠️ *يـرجـى إدخـال PIN لإلـغـاء الـتـسـجـيـل*
📌 *مـثـال:*
${usedPrefix + command} 123456

*━─━─━─━─━─━─━─━*`)
        }

        if (text.trim() != user.pin) {
            return m.reply(`
*━─━─━─━─━─━─━─━*
*❌  PIN غـيـر صـحـيـح  ❌*
*━─━─━─━─━─━─━─━*

⚠️ *تـأكـد مـن الـرقـم وحـاول مـرة أخـرى*

*━─━─━─━─━─━─━─━*`)
        }

        // تصفير بيانات المستخدم
        user.registered = false
        user.name = ''
        user.age = 0
        user.regTime = 0
        user.pin = 0
        user.commandLimit = 0

        m.reply(`
*━─━─━─━─━─━─━─━*
*✅  تــم الإلــغــاء  ✅*
*━─━─━─━─━─━─━─━*

✔️ *تـم إلـغـاء تـسـجـيـلـك بـنـجـاح*
📌 *يـمـكـنـك الـتـسـجـيـل مـجـدداً فـي أي وقـت*

*━─━─━─━─━─━─━─━*`)

    } catch (e) {
        console.error(e)
        m.reply(`
*━─━─━─━─━─━─━─━*
*❌  حـــدث خــطــأ  ❌*
*━─━─━─━─━─━─━─━*

⚠️ *حـدث خـطـأ أثـنـاء إلـغـاء الـتـسـجـيـل*
💬 *حـاول لاحـقـاً*

*━─━─━─━─━─━─━─━*`)
    }
}

handler.help = ['الغاء_التسجيل']
handler.tags = ['xp']
handler.command = /^(الغاء_التسجيل|unreg)$/i

export default handler