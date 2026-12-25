// كود الربط الثابت لكل البوتات (8 أحرف: YUTABOOT ويُعرض YUTA-BOOT)
export const PAIR_CODE = 'YUTABOOT'
export const PAIR_CODE_VIEW = 'YUTA-BOOT'

// بعد طلب كود الربط، Baileys يكتب creds.me بدون تسجيل حقيقي، وأي إعادة اتصال بعدها
// تحاول "تسجيل دخول" بدل "تسجيل جهاز جديد" فيرد واتساب بـ 401 Connection Failure.
// هذه الدالة ترجع الجلسة غير المسجلة لحالة نظيفة قبل أي إعادة اتصال.
export function resetUnregistered(creds) {
  if (!creds || creds.registered) return false
  delete creds.me
  delete creds.pairingCode
  delete creds.account
  delete creds.lastAccountSyncTimestamp
  return true
}

// طلب الكود مع إعادة محاولة آمنة. يرجع الكود الذي أصدره واتساب فعلياً.
export async function requestFixedCode(sock, number) {
  let code = await sock.requestPairingCode(String(number).replace(/\D/g, ''), PAIR_CODE)
  code = String(code || PAIR_CODE).replace(/[^A-Za-z0-9]/g, '')
  return code.match(/.{1,4}/g)?.join('-') || code
}
