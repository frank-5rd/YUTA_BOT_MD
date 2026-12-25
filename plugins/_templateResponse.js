// @type {import('@whiskeysockets/baileys')}

const { proto, generateWAMessage, areJidsSameUser, decryptPollVote, } = await import('@whiskeysockets/baileys');
const { resolveCommand, LANG_MARK, forceLang } = await import('../lib/i18n.js');
export async function all(m, chatUpdate) {
if (m.isBaileys) {
return
}
if (!m.message) {
return
}
if (!(m.message.buttonsResponseMessage || m.message.templateButtonReplyMessage || m.message.listResponseMessage || m.message.interactiveResponseMessage)) {
return
}
let id
if (m.message.buttonsResponseMessage) {
id = m.message.buttonsResponseMessage.selectedButtonId
} else if (m.message.templateButtonReplyMessage) {
id = m.message.templateButtonReplyMessage.selectedId
} else if (m.message.listResponseMessage) {
id = m.message.listResponseMessage.singleSelectReply?.selectedRowId;
} else if (m.message.interactiveResponseMessage) {
id = JSON.parse(m.message.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id
}
let _forcedLang = null
if (typeof id === 'string' && id.includes(LANG_MARK)) { id = id.split(LANG_MARK).join(''); _forcedLang = 'es' }
const text = m.message.buttonsResponseMessage?.selectedDisplayText || m.message.templateButtonReplyMessage?.selectedDisplayText || m.message.listResponseMessage?.title
let isIdMessage = false
let usedPrefix
for (const name in global.plugins) {
const plugin = global.plugins[name]
if (!plugin) {
continue
}
if (plugin.disabled) {
continue
}
if (!opts['restrict']) {
if (plugin.tags && plugin.tags.includes('admin')) {
continue
}}
if (typeof plugin !== 'function') {
continue
}
if (!plugin.command) {
continue
}
const str2Regex = (str) => str.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
const _prefix = plugin.customPrefix ? plugin.customPrefix : this.prefix ? this.prefix : global.prefix
const match = (_prefix instanceof RegExp ? [[_prefix.exec(id), _prefix]] : Array.isArray(_prefix) ? _prefix.map((p) => {
const re = p instanceof RegExp ? p : new RegExp(str2Regex(p));
return [re.exec(id), re]
}) :
typeof _prefix === 'string' ?
[[new RegExp(str2Regex(_prefix)).exec(id), new RegExp(str2Regex(_prefix))]] :
[[[], new RegExp]]
).find((p) => p[1])
if ((usedPrefix = (match[0] || '')[0])) {
const noPrefix = id.replace(usedPrefix, '')
let [command] = noPrefix.trim().split` `.filter((v) => v)
command = (command || '').toLowerCase()
const _accepts = (c) => plugin.command instanceof RegExp ?
plugin.command.test(c) :
Array.isArray(plugin.command) ?
plugin.command.some((cmd) => cmd instanceof RegExp ?
cmd.test(c) :
cmd === c,
) :
typeof plugin.command === 'string' ?
plugin.command === c :
false
// الزر الإسباني (مثل .menu1) يُقبل إذا كان أصله العربي أمراً حقيقياً
const isId = _accepts(command) || _accepts(resolveCommand(command).command)
if (!isId) {
continue
}
isIdMessage = true
}}
const messages = await generateWAMessage(m.chat, {text: isIdMessage ? id : text, mentions: m.mentionedJid}, {
userJid: this.user.id,
quoted: m.quoted && m.quoted.fakeObj,
})
messages.key.fromMe = areJidsSameUser(m.sender, this.user.id)
messages.key.id = m.key.id
if (_forcedLang) forceLang(m.key.id, _forcedLang)
messages.pushName = m.name
if (m.isGroup) {
messages.key.participant = messages.participant = m.sender
}
const msg = {
...chatUpdate,
messages: [proto.WebMessageInfo.fromObject(messages)].map((v) => (v.conn = this, v)),
type: 'append',
}
this.ev.emit('messages.upsert', msg)
}
