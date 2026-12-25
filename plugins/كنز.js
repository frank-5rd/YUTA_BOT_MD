const handler = async (m, { conn }) => {
  const user = global.db.data.users[m.sender];

  // التحقق من آخر مرة استخدم فيها الكنز (24 ساعة)
  const nextTime = user.lastcofre + 86400000;
  if (Date.now() < nextTime) {
    throw `> \`❌ لقد حصلت على الكنز بالفعل\` ⚠️\n\n` +
          `\`ارجع بعد ${msToTime(nextTime - Date.now())} للمطالبة مرة أخرى\``;
  }

  // رابط الصورة
  const imgUrl = 'https://files.catbox.moe/0zoqkk.jpg';

  // الجوائز العشوائية
  const joincount = Math.floor(Math.random() * 10000);
  const diamond = Math.floor(Math.random() * 2000);
  const ticket = Math.floor(Math.random() * 10);
  const dollar = Math.floor(Math.random() * 100000);

  // تحديث بيانات المستخدم
  user.joincount += joincount;
  user.diamond += diamond;
  user.dollar += dollar;
  user.lastcofre = Date.now();

  const texto = `> \`🎁 جائزة الكنز اليومية\` 📦\n\n` +
                `\`💎 ${diamond} جوهرة\`\n` +
                `\`🪙 ${joincount} ذهب\`\n` +
                `\`💷 ${dollar} دولار\`\n` +
                `\`🎫 ${ticket} تذكرة انضمام\``;

  const fkontak = {
    key: {
      participants: '0@s.whatsapp.net',
      remoteJid: 'status@broadcast',
      fromMe: false,
      id: 'Halo',
    },
    message: {
      contactMessage: {
        vcard: `BEGIN:VCARD\nVERSION:3.0\nN:Sy;Bot;;;\nFN:y\nitem1.TEL;waid=${m.sender.split('@')[0]}:${m.sender.split('@')[0]}\nitem1.X-ABLabel:Ponsel\nEND:VCARD`,
      },
    },
    participant: '0@s.whatsapp.net',
  };

  // إرسال الصورة مع النص
  await conn.sendMessage(m.chat, {
    image: { url: imgUrl },
    caption: texto,
    quoted: fkontak
  });
};

handler.help = ['daily'];
handler.tags = ['xp'];
handler.command = ['الكز', 'الكنز', 'كنز', 'cofreabrir'];
handler.level = 0;

export default handler;

// تحويل الوقت المتبقي إلى ساعات ودقائق
function msToTime(duration) {
  let seconds = Math.floor((duration / 1000) % 60);
  let minutes = Math.floor((duration / (1000 * 60)) % 60);
  let hours = Math.floor((duration / (1000 * 60 * 60)) % 24);

  hours = (hours < 10) ? '0' + hours : hours;
  minutes = (minutes < 10) ? '0' + minutes : minutes;

  return `${hours} ساعة ${minutes} دقيقة`;
}