import axios from "axios";

let handler = async (m, { conn, text }) => {

  if (!text) {
    return m.reply(`━━━╄━✾ 「🥂」 ✾━╃━━━
*🌐 ارسل رابط بعد الأمر لتحليله*
مثال:
حلل https://example.com
━━━╄━✾ 「🥂」 ✾━╃━━━`);
  }

  if (!/^https?:\/\//i.test(text)) {
    return m.reply("❌ لازم تحط رابط يبدأ بـ http أو https");
  }

  await m.reply("⏳ جاري تحليل الرابط...");

  try {

    let suspiciousWords = [
      "login", "verify", "account", "bank",
      "secure", "update", "free", "gift",
      "bonus", "earn", "crypto", "bitcoin"
    ];

    let shorteners = [
      "bit.ly", "tinyurl", "cutt.ly",
      "t.co", "goo.gl", "shorturl"
    ];

    let isSuspicious = false;
    let reason = "";

    // 🔎 فحص كلمات مشبوهة
    for (let word of suspiciousWords) {
      if (text.toLowerCase().includes(word)) {
        isSuspicious = true;
        reason = "يحتوي على كلمات تصيد مشبوهة";
        break;
      }
    }

    // 🔎 فحص روابط مختصرة
    for (let short of shorteners) {
      if (text.includes(short)) {
        isSuspicious = true;
        reason = "رابط مختصر قد يخفي محتوى ضار";
        break;
      }
    }

    // 🔎 فحص لو IP مباشر
    if (/https?:\/\/\d+\.\d+\.\d+\.\d+/.test(text)) {
      isSuspicious = true;
      reason = "يستخدم IP مباشر بدل دومين";
    }

    // 🔎 محاولة الاتصال بالموقع
    let statusCheck;
    try {
      let res = await axios.get(text, { timeout: 5000 });
      statusCheck = res.status;
    } catch {
      statusCheck = "غير مستجيب";
    }

    let resultMessage = isSuspicious
      ? `⚠️ *الرابط مشبوه*\n📌 السبب: ${reason}`
      : "✅ *لم يتم اكتشاف تهديد واضح*";

    await conn.sendMessage(m.chat, {
      text: `━━━╄━✾ 「🥂」 ✾━╃━━━
🌐 الرابط:
${text}

🔎 حالة الموقع:
${statusCheck}

🛡️ النتيجة:
${resultMessage}

━━━╄━✾ 「🥂」 ✾━╃━━━`
    }, { quoted: m });

  } catch (err) {
    console.error(err);
    m.reply("❌ حدث خطأ أثناء التحليل");
  }
};

handler.command = /^حلل$/i;
export default handler;