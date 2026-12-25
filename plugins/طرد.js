var handler = async (m, { conn, participants, usedPrefix, command }) => {
    if (!m.mentionedJid[0] && !m.quoted) {
        return conn.reply(m.chat, '🎌 *منـشن أو رد عـلـى رسـالـة الـشـخـص الـذي تـريـد حـذفـه*', m);
    }

    let user = m.mentionedJid[0] ? m.mentionedJid[0] : m.quoted.sender;

    const groupInfo = await conn.groupMetadata(m.chat);
    const ownerGroup = groupInfo.owner || m.chat.split`-`[0] + '@s.whatsapp.net';
    const ownerBot = global.owner[0][0] + '@s.whatsapp.net';

    if (user === conn.user.jid) {
        return conn.reply(m.chat, '🚩 لا يـمـكـنـنـي حـذف الـبـوت مـن الـمـجـمـوعـه', m);
    }

    if (user === ownerGroup) {
        return conn.reply(m.chat, '🚩 لا يـمـكـنـنـي حـذف مـالـك الـمـجـمـوعـه', m);
    }

    if (user === ownerBot) {
        return conn.reply(m.chat, '🚩 لا يـمـكـنـنـي حـذف مـالـك الـبـوت', m);
    }

    await conn.groupParticipantsUpdate(m.chat, [user], 'remove');
};

handler.help = ['kick'];
handler.tags = ['grupo'];
handler.command = /^(طرد|شلوط|انطرو|sacar|ban)$/i;
handler.admin = true;
handler.group = true;
handler.botAdmin = true;

export default handler;
