import fs from 'fs';

let timeout = 60000;
let poin = 500;

let handler = async (m, { conn, usedPrefix }) => {
    conn.tekateki = conn.tekateki || {};
    let id = m.chat;

    if (id in conn.tekateki) {
        conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💠 :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ هـنـاك سـؤال لـم يـنـتـهـي بـعـد!
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, conn.tekateki[id][0]);
        throw false;
    }

    let tekateki = JSON.parse(fs.readFileSync(`./src/game/كت.json`));
    let json = tekateki[Math.floor(Math.random() * tekateki.length)];
    let _clue = json.response;
    let clue = _clue.replace(/[A-Za-z]/g, ''); // إزالة الحروف الإنجليزية

    let caption = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💠 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ الـسـؤال!
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ❀ ${json.question} ❀
*. ⋅⊰ꕤ ┆* 👤 الـلاعـب: @${m.sender.split('@')[0]}
*. ⋅⊰ꕤ ┆* ⏱ الـوقـت: ${(timeout / 1000).toFixed(2)} ثـانـيـة
*. ⋅⊰ꕤ ┆* 💰 الـجـائـزة: ${poin} نـقـاط
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *لـعـبـة كـت* ⏤͟͞★꙲⃝͟`.trim();

    conn.tekateki[id] = [
        await conn.reply(m.chat, caption, m),
        json,
        poin,
        setTimeout(async () => {
            if (conn.tekateki[id]) {
                await conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ ⏰ :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ انـتـهـى الـوقـت!
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* ✅ الإجـابـة الـصـحـيـحـة: ${json.response}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, conn.tekateki[id][0]);
                delete conn.tekateki[id];
            }
        }, timeout)
    ];
};

handler.help = ['كت'];
handler.tags = ['game'];
handler.command = /^(كت)$/i;

export default handler;