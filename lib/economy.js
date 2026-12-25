// أدوات مشتركة لأوامر الاقتصاد (محفظة/يومي/تحويل/ايداع/سحب/سرقة): حساب المستخدم وإطار الرد المعتمد.
export const LINE = '*━─━─━─━─━─━─━─━*'
export const card = (title, body) => `\n${LINE}\n*${title}*\n${LINE}\n\n${body}\n\n${LINE}`
export const errCard = (body) => card('❌  خــطــأ  ❌', body)
export function account(m) {
  if (!global.db.data.users[m.sender]) global.db.data.users[m.sender] = { money: 5000, bank: 0, lastDaily: 0 }
  return global.db.data.users[m.sender]
}
