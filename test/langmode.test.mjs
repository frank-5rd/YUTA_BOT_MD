import assert from 'assert'
process.env.I18N_AUTOWARM = '0'; process.env.I18N_MT = '0'
const i = await import('../lib/i18n.js'); const h = (await import('../plugins/لغة-القروب.js')).default
let n = 0; const ok = async (name, fn) => { try { await fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
global.db = { data: { chats: {} } }
const run = async (command, chat = 'g1@g.us') => { const out = []; const conn = { reply: async (c, t) => out.push(t) }
  await i.als.run({ lang: i.resolveCommand(command).lang, names: [] }, async () => h({ chat }, { conn, command })); return out }

await ok('المطور فقط + أسماء الأوامر', () => { assert(h.rowner); for (const c of ['اسبانيه', 'espanol', 'العربيه', 'arabe', 'autoidioma']) assert(h.command.test(c), c) })
await ok('.اسبانيه → رسالتان بالإسبانية ويُضبط الوضع', async () => {
  const o = await run('اسبانيه'); assert.equal(o.length, 2); assert.match(o[0], /Activando \*Yuta\* en español/); assert.match(o[1], /Yuta en español/)
  assert.equal(global.db.data.chats['g1@g.us'].langMode, 'es'); console.log('  →', o[0]) })
await ok('.العربيه → بالعربية ويُضبط الوضع، حتى لو كُتب الأمر لاتينياً (.arabe)', async () => {
  const o = await run('arabe'); assert.match(o[0], /جارٍ تفعيل \*يوتا العربي\*/); assert.equal(global.db.data.chats['g1@g.us'].langMode, 'ar'); console.log('  →', o[0]) })
await ok('الوضع يتقدم على لغة الأمر وقروب لا يؤثر على آخر', async () => {
  global.db.data.chats['g1@g.us'].langMode = 'es'; global.db.data.chats['g2@g.us'] = { langMode: 'ar' }
  assert.equal(i.chatMode(global.db.data.chats['g1@g.us']), 'es'); assert.equal(i.chatMode(global.db.data.chats['g2@g.us']), 'ar'); assert.equal(i.chatMode(global.db.data.chats['g3@g.us']), null) })
await ok('BOT_LANG يتقدم على وضع القروب', () => { process.env.BOT_LANG = 'ar'; assert.equal(i.chatMode({ langMode: 'es' }), null); delete process.env.BOT_LANG })
await ok('.لغه_تلقائيه يمسح الوضع', async () => { await run('autoidioma'); assert.equal(global.db.data.chats['g1@g.us'].langMode, undefined) })
await ok('عملياً: في قروب إسباني، قائمة عربية تُترجم حتى بأمر عربي', async () => {
  const chat = { langMode: 'es' }; const lang = i.chatMode(chat) || i.resolveCommand('اوامر').lang
  const r = await i.als.run({ lang, names: [] }, () => i.localizeContent({ text: '👑 قـسـم الـمـطـور' })); assert.match(r.text, /Sección del creador/) })
console.log(n, 'اختبارات'); process.exit(process.exitCode || 0)
