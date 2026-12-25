import fs from 'fs';

let timeout = 60000;
let poin = 500;

let handler = async (m, { conn }) => {
    conn.tekateki = conn.tekateki || {};
    let id = m.chat;

    if (id in conn.tekateki) {
        conn.reply(m.chat, `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💠 :･ﾟ✧*'*
*. ⋅⊰ꕤ ┆* ⭔ سـؤال قـائـم بـالـفـعـل!
*. ⋅⊰ꕤ ┆* ⭔ أكمِل الإجـابـة أولاً.
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`, conn.tekateki[id][0]);
        throw false;
    }

    let tekateki = JSON.parse(fs.readFileSync(`./src/game/تاريخ.json`));
    let json = tekateki[Math.floor(Math.random() * tekateki.length)];

    let caption = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💠 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ الـسـؤال الـتـاريـخـي!
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 📜 الـسـؤال: ${json.question}
*. ⋅⊰ꕤ ┆* 👤 الـلاعـب: @${m.sender.split('@')[0]}
*. ⋅⊰ꕤ ┆* ⏱ الـوقـت: ${(timeout / 1000).toFixed(0)} ثـانـيـة
*. ⋅⊰ꕤ ┆* 💰 الـجـائـزة: ${poin} نـقـطـة
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟ *لـعـبـة الـتـاريـخ* ⏤͟͞★꙲⃝͟`.trim();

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

handler.help = ['تاريخ'];
handler.tags = ['game'];
handler.command = /^(تاريخ)$/i;

export default handler;