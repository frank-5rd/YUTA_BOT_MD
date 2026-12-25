import { canLevelUp, xpRange } from '../lib/levelling.js';

let handler = async (m, { conn }) => {
    let who = m.quoted ? m.quoted.sender : m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.fromMe ? conn.user.jid : m.sender;
    let taguser = '@' + m.sender.split("@s.whatsapp.net")[0];
    let done = '⬆️';
    m.react(done);
    let name = conn.getName(m.sender);
    let user = global.db.data.users[m.sender];

    if (!canLevelUp(user.level, user.exp, global.multiplier)) {
        let { min, xp, max } = xpRange(user.level, global.multiplier);
let txt = `
*. ⋅⊰ꕤ ┆* ⭔ الــمــســتــوى
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 👤 الأســم: ${name}
*. ⋅⊰ꕤ ┆* 🏆 التــصـنـيـف: ${user.role}
*. ⋅⊰ꕤ ┆* 🧬 الـخـبـرة: ${user.exp}
*. ⋅⊰ꕤ ┆* 🎮 الـمـسـتـوى: ${user.level}
*. ⋅⊰ꕤ ┆* ⬆️ تحتاج إلى ${max - user.exp} نقطة لرفع مستواك
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`.trim();

        try {
            conn.reply(m.chat, txt, m);
        } catch (e) {
            m.reply(txt);
        }
    } else {
let str = `
*. ⋅⊰ꕤ ┆* ⭔ تــرقــيــة
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 🔝 لـقـد تـرقـى مـسـتـواك
*. ⋅⊰ꕤ ┆* 📈 الـمـسـتـوى الـسـابـق: ${user.level - 1}
*. ⋅⊰ꕤ ┆* 🆙 الـمـسـتـوى الـحـالـي: ${user.level}
*. ⋅⊰ꕤ ┆* 🏆 الـتـصـنـيـف: ${user.role}
*. ⋅⊰ꕤ ┆* ▶ لـتـشـغـيـل الـتـرقـيـة الـتـلـقـائـيـة اكـتـب: .on autolevelup
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`;

        try {
            conn.reply(m.chat, str, m);
        } catch (e) {
            m.reply(str);
        }
    }
}

handler.help = ['levelup'];
handler.tags = ['econ'];
handler.command = ['لفل', 'رانك', 'lvl', 'levelup', 'level'];

export default handler;