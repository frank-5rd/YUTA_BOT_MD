import { prepareMute } from '../lib/mute.js';

const handler = async (message, { conn, isAdmin }) => {
  const p = await prepareMute(message, conn, { isAdmin, askText: '*اذكر الشخص الذي ترغب في كتمه*', thumbUrl: 'https://telegra.ph/file/f8324d9798fa2ed2317bc.png' });
  if (!p) return;
  if (p.userData.muto === true) throw '⭐ *هذا المستخدم تم كتمه بالفعل*';
  p.userData.muto = true;
  conn.reply(message.chat, '*تم كتم هذا الشخص بنجاح 🔇*', p.card, { mentions: [p.targetJid] });
};

// 🔥 هذا الجزء هو الذي يحذف رسائل المكتومين فعليًا
handler.all = async function (m) {
  if (!m.isGroup) return;
  if (!global.db.data.users[m.sender]) return;
  let user = global.db.data.users[m.sender];
  if (!user.muto) return;
  const groupMetadata = await this.groupMetadata(m.chat);
  const admins = groupMetadata.participants.filter(p => p.admin).map(p => p.id);
  if (admins.includes(m.sender)) return;      // لا نحذف رسائل الأدمن
  await this.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: m.key.id, participant: m.sender } });
};

handler.help = ['كتم'];
handler.tags = ['grupo'];
handler.command = /^(كتم)$/i;
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;
