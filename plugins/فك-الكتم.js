import { prepareMute } from '../lib/mute.js';

const handler = async (message, { conn, isAdmin }) => {
  const p = await prepareMute(message, conn, { isAdmin, askText: '*اذكر الشخص الذي ترغب في إلغاء كتمه*', thumbUrl: 'https://telegra.ph/file/aea704d0b242b8c41bf15.png' });
  if (!p) return;
  if (p.userData.muto === false) throw '⭐ *هذا المستخدم غير مكتوم*';
  p.userData.muto = false;
  conn.reply(message.chat, '*تم إلغاء كتم هذا الشخص بنجاح 🔊*', p.card, { mentions: [p.targetJid] });
};

handler.help = ['فك_الكتم'];
handler.tags = ['grupo'];
handler.command = /^(فك_الكتم)$/i;
handler.group = true;
handler.admin = true;
handler.botAdmin = true;

export default handler;
