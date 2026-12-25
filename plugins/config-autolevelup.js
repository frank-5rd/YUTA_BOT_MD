//import db from '../lib/database.js'
import { canLevelUp } from '../lib/levelling.js'

export async function before(m, { conn }) {
    let user = global.db.data.users[m.sender]
    if (!user) return !0
    // في المجموعات: إعداد المجموعة هو المرجع، فإغلاق الترقية يوقفها لكل الأعضاء دفعة واحدة
    // (سابقاً كان الإعداد يُحفظ على من كتب الأمر فقط فتظل رسالة الترقية تظهر للبقية)
    if (m.isGroup) {
        let chat = global.db.data.chats[m.chat]
        if (chat && chat.autolevelup === false) return !0
    } else if (!user.autolevelup) return !0
    let before = user.level * 1
    while (canLevelUp(user.level, user.exp, global.multiplier))
        user.level++
    //user.role = global.rpg.role(user.level).name
    if (before !== user.level) {
        m.reply(`╭─╮─᤻─᳒─᤻᳒「░⃟⃜🎖️ꪳ۫₎۬۟〬نــظام التــرقيه ░⃟⃜🎖️⁩」        
├• 
├❥  *🥷🏻 لقــد ترقـى مســتواك 🌪️*
├❥ᰰຼ  *🥈 المســتوى الســـابق : ${before}* 
├❥ᰰຼ  *🎖️ المســتوى الـحــالي : ${user.level}*
├❥ᰰຼ  *⭐ الــــــرتـبه : ${user.role}*
├❥ᰰຼ  *📆 الــــتاريخ : ${new Date().toLocaleString('id-ID')}*
*╰┄̸࣭࣭࣭࣭࣭ٜ۫┄࣭࣭࣭۫┄̸࣭۫┄̸࣭࣭࣭࣭࣭ٜ۫┄࣭࣭࣭۫┄̸࣭۫┄̸࣭࣭࣭࣭࣭ٜ۫┄̸࣭࣭࣭࣭࣭ٜ۫┄࣭۫*`.trim())
    }
} 
