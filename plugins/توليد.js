import { imagine } from '../lib/ai.js'
import { raw } from '../lib/i18n.js'

async function translateToEnglish(text) {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await res.json();
    return data[0].map(t => t[0]).join("");
  } catch {
    return text;
  }
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text)
      return m.reply(`
━━━╄━✾ 「🥂」 ✾━╃━━━
*🎨 اكتب وصف الصورة بعد الأمر*
مثال:
${usedPrefix + command} قطة سايبربنك في المستقبل
━━━╄━✾ 「🥂」 ✾━╃━━━`)

    await m.reply("⏳ جاري معالجة الوصف...")

    const englishPrompt = await translateToEnglish(text)

    await m.reply("🖼️ جاري توليد الصورة...")

    // عدة مزودين بسقوط تلقائي (HF ثم pollinations ثم الخدمة القديمة إن ضُبطت كلمة سرها في .env)؛ فشلهم كلهم يصعد للمطور بتفاصيل كل مزود
    const { buffer } = await imagine(englishPrompt)

    await conn.sendMessage(
      m.chat,
      {
        image: buffer,
        caption: `
━━━╄━✾ 「🥂」 ✾━╃━━━
*🎨 تم توليد الصورة بنجاح*
📝 الوصف: ${raw(text)}
🌍 الترجمة: ${raw(englishPrompt)}
━━━╄━✾ 「🥂」 ✾━╃━━━`
      },
      { quoted: m }
    )
};

handler.command = /^(ارسم|توليد)$/i
export default handler
