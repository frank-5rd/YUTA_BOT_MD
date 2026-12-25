// ─────────────────────────────────────────────────────────────
// طبقة توافق مع @whiskeysockets/baileys v7 (ESM)
// في v6 كان  (await import('@whiskeysockets/baileys')).default  يعيد كل الدوال
// (proto, jidDecode, generateWAMessageFromContent ...). في v7 الـ default هو
// دالة makeWASocket فقط. هذا الملف يضيف كل الصادرات المسماة على الـ default
// حتى يعمل كود البوت والإضافات القديمة كما هي دون تعديل كل ملف.
// ─────────────────────────────────────────────────────────────
import * as Baileys from '@whiskeysockets/baileys'

const base = Baileys.default || Baileys.makeWASocket

if (typeof base === 'function' && !base.__yutaCompat) {
for (const key of Object.keys(Baileys)) {
if (key === 'default') continue
if (!(key in base)) {
try { base[key] = Baileys[key] } catch {}
}
}
try { base.default = base } catch {}
try { base.makeWASocket = base } catch {}
Object.defineProperty(base, '__yutaCompat', { value: true, enumerable: false })
}

export const B = base
export const {
proto,
jidDecode,
jidNormalizedUser,
areJidsSameUser,
isJidGroup,
isJidBroadcast,
isLidUser,
generateWAMessage,
generateWAMessageFromContent,
generateForwardMessageContent,
prepareWAMessageMedia,
extractMessageContent,
downloadContentFromMessage,
getAggregateVotesInPollMessage,
updateMessageWithReceipt,
updateMessageWithReaction,
useMultiFileAuthState,
makeCacheableSignalKeyStore,
fetchLatestBaileysVersion,
DisconnectReason,
Browsers,
WAMessageStubType,
WA_DEFAULT_EPHEMERAL,
BufferJSON,
S_WHATSAPP_NET
} = Baileys

export default base
