import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys';

const GROUP_OWNER_ID = '201515714199@s.whatsapp.net';
const GROUP_DEVELOPERS = ['201515714199@s.whatsapp.net', '201515714199@s.whatsapp.net']; // أضف أرقام المطورين
const imgUrl = 'https://files.catbox.moe/2qqtut.jpg';

const handler = async (m, { text, conn, usedPrefix, command }) => {
  if (!text) {
    const chats = conn.chats || {};
    const groups = Object.entries(chats)
      .filter(([jid, chat]) => jid.endsWith('@g.us') && chat && chat.isChats)
      .map(([jid]) => jid);

    const totalGroups = groups.length;

    if (totalGroups === 0) {
      return conn.sendMessage(m.chat, { text: '❌ البوت ليس في أي مجموعات حالياً.' }, { quoted: m });
    }

    const rows = [];
    
    for (const jid of groups) {
      try {
        let groupMetadata;
        try {
          groupMetadata = await conn.groupMetadata(jid);
        } catch {
          groupMetadata = { participants: [] };
        }

        const participants = groupMetadata.participants || [];
        const bot = participants.find((u) => u.id === conn.user.jid) || {};
        const isBotAdmin = bot?.admin === 'admin' || bot?.admin === 'superadmin';
        const totalParticipants = participants.length;
        const groupName = await conn.getName(jid) || jid;

        rows.push({
          header: `📌 ${groupName}`,
          title: `🔹 البوت أدمن: ${isBotAdmin ? '✅ نعم' : '❌ لا'}`,
          description: `👥 المشاركين: ${totalParticipants}`,
          id: `${usedPrefix}${command} سحب-${jid}`
        });
      } catch (e) {
        console.error('Error fetching group:', jid, e);
      }
    }

    const msg = await createInteractiveMessage(m, conn, totalGroups, rows, imgUrl);
    await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });

  } else if (text.startsWith('سحب') || text.startsWith('تصفيه') || text.startsWith('مغادرة')) {
    const parts = text.split('-');
    if (parts.length < 2) {
      return conn.sendMessage(m.chat, { text: '⚠️ الصيغة: *سحب-جروبID*' }, { quoted: m });
    }

    const action = parts[0];
    const idgru = parts[1];

    if (!idgru.includes('@g.us')) {
      return conn.sendMessage(m.chat, { text: '⚠️ رابط المجموعة غير صحيح.' }, { quoted: m });
    }

    try {
      let groupMetadata;
      try {
        groupMetadata = await conn.groupMetadata(idgru);
      } catch (e) {
        return conn.sendMessage(m.chat, { text: '⚠️ لا يمكن الوصول إلى المجموعة أو تمت إزالة البوت.' }, { quoted: m });
      }

      const participants = groupMetadata.participants || [];
      const owner = groupMetadata.owner || GROUP_OWNER_ID;

      if (action === 'سحب') {
        // تأكيد أن البوت أدمن
        const botParticipant = participants.find(p => p.id === conn.user.jid);
        if (!botParticipant || (botParticipant.admin !== 'admin' && botParticipant.admin !== 'superadmin')) {
          return conn.sendMessage(m.chat, { text: '⚠️ البوت ليس أدمن في هذه المجموعة.' }, { quoted: m });
        }

        const participantsToDemote = participants
          .filter(participant => 
            participant.admin &&
            participant.id !== owner &&
            participant.id !== conn.user.jid &&
            !GROUP_DEVELOPERS.includes(participant.id)
          )
          .map(participant => participant.id);

        const developersToPromote = participants
          .filter(participant => 
            GROUP_DEVELOPERS.includes(participant.id) &&
            !participant.admin
          )
          .map(participant => participant.id);

        if (participantsToDemote.length > 0) {
          await conn.groupParticipantsUpdate(idgru, participantsToDemote, 'demote');
        }

        if (developersToPromote.length > 0) {
          await conn.groupParticipantsUpdate(idgru, developersToPromote, 'promote');
        }

        const cap2 = `*تسجيل سحب المجموعة*\n👤 المطور: @${m.sender.split('@')[0]}\nشكراً لاستضافتي في مجموعتكم 🍿❤️\n\n> يمكنك طلب إعادتي من المطور إذا أردت 😉`;
        await conn.sendMessage(idgru, { text: cap2, mentions: [m.sender] });
        await conn.sendMessage(m.chat, { text: '*✅ تم سحب المجموعة بنجاح*' }, { quoted: m });

      } else if (action === 'تصفيه') {
        const botParticipant = participants.find(p => p.id === conn.user.jid);
        if (!botParticipant || (botParticipant.admin !== 'admin' && botParticipant.admin !== 'superadmin')) {
          return conn.sendMessage(m.chat, { text: '⚠️ البوت ليس أدمن في هذه المجموعة.' }, { quoted: m });
        }

        const participantsToKick = participants
          .filter(participant => 
            participant.id !== owner &&
            participant.id !== conn.user.jid &&
            !GROUP_DEVELOPERS.includes(participant.id)
          )
          .map(participant => participant.id);

        const developersToPromote = participants
          .filter(participant => 
            GROUP_DEVELOPERS.includes(participant.id)
          )
          .map(participant => participant.id);

        if (participantsToKick.length > 0) {
          await conn.groupParticipantsUpdate(idgru, participantsToKick, 'remove');
        }

        if (developersToPromote.length > 0) {
          await conn.groupParticipantsUpdate(idgru, developersToPromote, 'promote');
        }

        const cap3 = `*تسجيل تصفية المجموعة*\n👤 المطور: @${m.sender.split('@')[0]}\nشكراً لاستضافتي 🍿❤️\n\n> يمكنك طلب إعادتي من المطور إذا أردت 😉`;
        await conn.sendMessage(idgru, { text: cap3, mentions: [m.sender] });
        await conn.sendMessage(m.chat, { text: '*✅ تم تصفية المجموعة بنجاح*' }, { quoted: m });

      } else if (action === 'مغادرة') {
        const cap2 = `*تسجيل مغادرة البوت*\n👤 المطور: @${m.sender.split('@')[0]}\nشكراً لاستضافتي 🍿❤️\n\n> يمكنك طلب إضافتي مرة أخرى 😉`;
        await conn.sendMessage(idgru, { text: cap2, mentions: [m.sender] });
        await conn.groupLeave(idgru);
        await conn.sendMessage(m.chat, { text: '*✅ تمت مغادرة المجموعة بنجاح*' }, { quoted: m });
      }
    } catch (error) {
      console.error(error);
      conn.sendMessage(m.chat, { text: `❌ حدث خطأ: ${error.message}` }, { quoted: m });
    }
  }
};

handler.help = ['المجموعات', 'الجروبات'];
handler.tags = ['owner'];
handler.command = ['المجموعات', 'الجروبات'];
handler.owner = true;

export default handler;

const createInteractiveMessage = async (m, conn, totalGroups, rows, imgUrl) => {
  try {
    const mediaMessage = await prepareWAMessageMedia(
      { image: { url: imgUrl } }, 
      { upload: conn.waUploadToServer }
    );
    
    const caption = `📊 *قائمة المجموعات*\n━━━━━━━━━━━━━━━\n📁 العدد الإجمالي: ${totalGroups}\n━━━━━━━━━━━━━━━\n🔍 اختر مجموعة من القائمة:`;

    const sections = [
      {
        title: '📁 قــائــمــة المجـموعـات',
        rows: rows.slice(0, 10) // تحديد 10 مجموعات كحد أقصى
      }
    ];

    return generateWAMessageFromContent(m.chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text: caption },
            footer: { text: 'Yota Bot' },
            header: {
              hasMediaAttachment: true,
              imageMessage: mediaMessage.imageMessage
            },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'single_select',
                  buttonParamsJson: JSON.stringify({
                    title: '🏷️ اختر مجموعة',
                    sections: sections
                  })
                }
              ]
            }
          }
        }
      }
    }, { userJid: m.sender, quoted: m });
  } catch (error) {
    console.error('Error creating interactive message:', error);
    throw error;
  }
};