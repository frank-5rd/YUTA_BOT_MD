/**
 * مضاد الحالات - يحذف الرسائل المتعلقة بالحالات (Status) في الجروب
 * ويطرد المرسل إذا كان البوت مشرفاً
 */
export async function before(m, { isAdmin, isBotAdmin, isOwner }) {
  if (m.isBaileys && m.fromMe) return !0
  if (!m.isGroup) return !1

  let chat = global.db.data.chats[m.chat]
  if (!chat?.antiStatus) return !1
  if (isAdmin || isOwner) return !1

  // كشف رسائل الحالات أو مشاركات الحالات
  const text = (m.text || m.msg?.caption || '').toLowerCase()
  const ctx = m.message?.extendedTextMessage?.contextInfo || m.msg?.contextInfo || {}
  const remote = (m.key?.remoteJid || '') + ''
  const participant = (m.key?.participant || m.sender || '') + ''

  // حالات شائعة: روابط status، أو remoteJid status@broadcast، أو ذكر "حالتي" / "status" بطريقة مزعجة
  const isStatusRelated =
    remote.includes('status@broadcast') ||
    participant.includes('status@broadcast') ||
    (ctx.remoteJid && String(ctx.remoteJid).includes('status@broadcast')) ||
    /status@broadcast|wa\.me\/status|whatsapp\.com\/status|حالت[يى]|ستور[يى]|ستوري|حالتي الجديدة|شوف حالتي/i.test(text) ||
    (m.message?.protocolMessage?.type === 14) // بعض تحديثات الحالة

  if (!isStatusRelated) return !1

  try {
    await this.reply(m.chat, `⭐ *مضاد الحالات مفعّل*\n\n@${m.sender.split('@')[0]} تم رصد مشاركة/ذكر حالة ممنوع في هذا الجروب.`, m, { mentions: [m.sender] })
    
    if (isBotAdmin) {
      // حذف الرسالة
      try {
        await this.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: m.key.id, participant: m.key.participant || m.sender } })
      } catch {}
      // طرد (اختياري - يمكن تعطيله إذا أردت فقط الحذف)
      try {
        await this.groupParticipantsUpdate(m.chat, [m.key.participant || m.sender], 'remove')
      } catch {}
    } else {
      await this.reply(m.chat, `⭐ *لست مشرفاً، لا أستطيع حذف الرسالة أو طرد العضو*`, m)
    }
  } catch (e) {
    console.error('[antiStatus]', e)
  }
  return !0
}
