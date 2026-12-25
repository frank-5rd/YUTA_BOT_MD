// تحديد «الأشباح»: أعضاء لم يتفاعلوا منذ تفعيل البوت (ليسوا مشرفين ولا في القائمة البيضاء). منطق مشترك لأمري اشباح وحذف-الاشباح.
export function findGhosts(m, participants, text) {
  const member = participants.map((u) => u.id)
  const sum = !text ? member.length : text
  const sider = []
  for (let i = 0; i < sum; i++) {
    const users = m.isGroup ? participants.find((u) => u.id == member[i]) : {}
    const rec = global.db.data.users[member[i]]
    if ((typeof rec == 'undefined' || rec.chat == 0) && !users?.isAdmin && !users?.isSuperAdmin && !users?.admin) {
      if (typeof rec !== 'undefined') { if (rec.whitelist == false) sider.push(member[i]) } else sider.push(member[i])
    }
  }
  return { total: sider.length, sider }
}
export const listText = (sider, title, note) => `🚩 *${title}*\n\n⚠️ *قـائـمـة الأشـبـاح*\n${sider.map((v) => '@' + v.replace(/@.+/, '')).join('\n')}\n\n${note}`

/** نفس المستخدم بصرف النظر عن لاحقة الجهاز (:12) والنطاق */
export const sameUser = (a, b) => !!a && !!b && String(a).split('@')[0].split(':')[0] === String(b).split('@')[0].split(':')[0]
