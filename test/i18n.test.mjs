import assert from 'assert'
process.env.I18N_MT = '0'
const i = await import('../lib/i18n.js')
let n = 0; const ok = (name, fn) => Promise.resolve(fn()).then(() => { n++; console.log('✓', name) }, (e) => { console.error('✗', name, e.message); process.exitCode = 1 })

await ok('لغة الأمر', () => {
  assert.deepEqual(i.resolveCommand('اوامر').lang, 'ar')
  assert.equal(i.resolveCommand('menu').lang, 'es')
  assert.equal(i.resolveCommand('activar').command, 'تفعيل')
  assert.equal(i.resolveCommand('activar').lang, 'es')
  assert.equal(i.resolveCommand('تفعيل').lang, 'ar')
})
await ok('العربي لا يُمس إطلاقاً', async () => {
  const c = { text: 'المستخدم: علي .بان' }
  const r = await i.als.run({ lang: 'ar' }, () => i.localizeContent(c)); assert.strictEqual(r, c)
  assert.strictEqual(await i.localizeContent(c), c)   // بدون سياق
})
await ok('نص عادي + أوامر داخل النص', async () => {
  const r = await i.als.run({ lang: 'es', names: ['علي'] }, () => i.localizeContent({ text: '*هـذا الـامـر للـمـجـمـوعـات فـقـط🥷🏻*' }))
  console.log('  →', r.text)
  assert.match(r.text, /Este comando es solo para grupos/)
})
await ok('متغيرات + أمر داخل جملة', async () => {
  const r = await i.als.run({ lang: 'es' }, () => i.localizeContent({ text: 'يتطلب المستوى 5' }))
  assert.equal(r.text, 'Requiere el nivel 5')
  const r2 = await i.als.run({ lang: 'es' }, () => i.localizeContent({ text: 'من فضلك اشتر ماسات بكتابة .شراء' }))
  console.log('  →', r2.text); assert.match(r2.text, /comprar/)
})
await ok('قائمة أزرار: النص + id + paramsJson', async () => {
  const msg = { buttonsMessage: { contentText: 'المستخدم : علي', footerText: 'x', buttons: [{ buttonId: 'menu_sections', buttonText: { displayText: '📂 الأقـسـام الـرئـيـسـيـة' }, type: 1, nativeFlowInfo: { name: 'single_select', paramsJson: JSON.stringify({ title: 'اخـتـر الـقـسـم', sections: [{ title: '👑 قـسـم الـمـطـور', rows: [{ title: '👑 قـسـم الـمـطـور', id: '.م1' }, { title: 'x', id: '.بان' }] }] }) } }] } }
  const r = await i.als.run({ lang: 'es', names: ['علي'] }, () => i.localizeContent(msg))
  const b = r.buttonsMessage.buttons[0]; const p = JSON.parse(b.nativeFlowInfo.paramsJson)
  assert.equal(b.buttonText.displayText, '📂 Secciones principales'); assert.equal(p.title, 'Elige la sección')
  assert.equal(p.sections[0].rows[0].id, '.م1' + i.LANG_MARK); assert.equal(p.sections[0].rows[1].id, '.بان' + i.LANG_MARK)
  assert.equal(p.sections[0].title, '👑 Sección del creador')
  assert.equal(msg.buttonsMessage.buttons[0].buttonText.displayText, '📂 الأقـسـام الـرئـيـسـيـة', 'الأصل لم يتغير')
  console.log('  →', r.buttonsMessage.contentText)
})
await ok('الأسماء المحمية لا تُترجم + * لا تُعتبر بادئة', async () => {
  const r = await i.als.run({ lang: 'es', names: ['علي'] }, () => i.localizeContent({ caption: '*الــمــســتــخــدم* : علي' }))
  console.log('  →', r.caption); assert.match(r.caption, /Usuario/); assert.match(r.caption, /علي/)
})
await ok('فشل الترجمة الآلية يُبقي العربي ولا يكسر', async () => {
  const r = await i.als.run({ lang: 'es' }, () => i.localizeContent({ text: 'جملة غير موجودة في القاموس أبداً' }))
  assert.equal(r.text, 'جملة غير موجودة في القاموس أبداً')
})
await ok('الترجمة الآلية عبر الخطّاف + حماية المتغيرات', async () => {
  global.i18nTranslator = async (t) => t.replace('مرحبا', 'Hola')
  const r = await i.als.run({ lang: 'es' }, () => i.localizeContent({ text: 'مرحبا 7 يا صديقي' }))
  console.log('  →', r.text); assert.match(r.text, /Hola 7/)
  delete global.i18nTranslator
})
await ok('أزرار nativeFlow (buttonParamsJson) + معرّف ديناميكي', async () => {
  const msg = { interactiveMessage: { body: { text: 'اختر الاجابه' }, nativeFlowMessage: { buttons: [
    { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'جوابي', id: '.مجوب_3' }) },
    { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'المطور', url: 'https://x.y/ب' }) }] } } }
  const r = await i.als.run({ lang: 'es' }, () => i.localizeContent(msg))
  const b = r.interactiveMessage.nativeFlowMessage.buttons
  assert.equal(JSON.parse(b[0].buttonParamsJson).id, '.مجوب_3' + i.LANG_MARK)
  assert.equal(JSON.parse(b[1].buttonParamsJson).url, 'https://x.y/ب')
  assert.equal(JSON.parse(b[1].buttonParamsJson).display_text, 'Creador')
  const ar = await i.als.run({ lang: 'ar' }, () => i.localizeContent(msg)); assert.strictEqual(ar, msg)
})
await ok('اللغة المفروضة من الزر (سلسلة الضغط كاملة)', async () => {
  i.forceLang('ABC123', 'es'); assert.equal(i.peekForcedLang('ABC123'), 'es'); assert.equal(i.peekForcedLang('nope'), null)
  const tapped = '.مجوب_3' + i.LANG_MARK
  assert.equal(tapped.split(i.LANG_MARK).join(''), '.مجوب_3')           // ما يراه البلجن: أمر عربي كما هو
  assert.equal(i.resolveCommand('مجوب_3').lang, 'ar')                     // بدون العلامة = عربي
})
await ok('أسماء أوامر بشرطة تُستبدل بالإسبانية (كوبيلوت-عميق، جيبتي-5) دون أكل الشرطة الختامية', async () => {
  const r = await i.als.run({ lang: 'es', names: [] }, () => i.localizeContent({ text: '.كوبيلوت-عميق\n.جيبتي-5\n.شغل-' }))
  assert.equal(r.text, '.copilot-think\n.gpt-5\n.reproducir-') })
console.log(n, 'اختبارات نجحت')
