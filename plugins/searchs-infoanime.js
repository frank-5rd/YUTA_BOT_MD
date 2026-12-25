import fetch from 'node-fetch'

var handler = async (m, { conn, usedPrefix, command, text }) => {
  if (!text) return conn.reply(m.chat, `🎌 *يـجـب إدخـال اسـم الأنـمـي*

مـثـال: ${usedPrefix + command} ناروتو`, m)

  try {
    await m.react('🎭')
    
    // استخدام API مجاني بديل
    let res = await fetch(`https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(text)}&page[limit]=1`)
    
    if (!res.ok) {
      await m.react('✖️')
      return conn.reply(m.chat, `⚠️ *الـخـادم مـشـغـول حـاول مـرة أخـرى*`, m)
    }

    let json = await res.json()
    
    if (!json.data || json.data.length === 0) {
      await m.react('✖️')
      return conn.reply(m.chat, `🔍 *لا تـوجـد نـتـائـج لـ "${text}"*`, m)
    }

    let data = json.data[0]
    let attrs = data.attributes
    
    // استخراج المعلومات
    let title = attrs.canonicalTitle || attrs.titles?.en || 'غير معروف'
    let titleJapanese = attrs.titles?.ja_jp || 'غير معروف'
    let episodes = attrs.episodeCount || 'غير معروف'
    let type = attrs.showType || 'غير معروف'
    let status = attrs.status || 'غير معروف'
    let score = attrs.averageRating ? (attrs.averageRating / 10).toFixed(1) : 'غير معروف'
    let synopsis = attrs.synopsis || 'لا تـوجـد قـصـة'
    let year = attrs.startDate ? attrs.startDate.split('-')[0] : 'غير معروف'
    let duration = attrs.episodeLength ? `${attrs.episodeLength} دقيقة` : 'غير معروف'
    let rating = attrs.ageRating || 'غير معروف'
    let popularity = attrs.popularityRank || 'غير معروف'
    
    // اختصار القصة
    if (synopsis.length > 400) {
      synopsis = synopsis.slice(0, 400) + '...'
    }

    let info = `
*━─━─━─━─━─━─━─━*
*🎭  مـعـلـومـات الأنـمـي  🎭*
*━─━─━─━─━─━─━─━*

📖 *الـعـنـوان:* ${title}
🇯🇵 *بـالـيـابـانـي:* ${titleJapanese}
📺 *الـحـلـقـات:* ${episodes}
📋 *الـنـوع:* ${type}
📌 *الـحـالـة:* ${status}
⭐ *الـتـقـيـيـم:* ${score}
📅 *الـسـنـة:* ${year}
⏱️ *الـمـدة:* ${duration}
🏷️ *الـتـصـنـيـف:* ${rating}
📊 *الـشـعـبـيـة:* #${popularity}

📝 *الـقـصـة:*
${synopsis}

*━─━─━─━─━─━─━─━*`

    // إرسال الصورة إن وجدت
    let imgUrl = attrs.posterImage?.original || attrs.posterImage?.large
    if (imgUrl) {
      await conn.sendFile(m.chat, imgUrl, 'anime.jpg', info, m)
    } else {
      await conn.reply(m.chat, info, m)
    }

    await m.react('✅')

  } catch (error) {
    console.error(error)
    await m.react('✖️')
    await conn.reply(m.chat, 
      `⚠️ *حـدث خـلـل*\n` +
      `📌 *تـأكـد مـن اسـم الأنـمـي*\n` +
      `💬 *حـاول مـرة أخـرى*`,
      m
    )
  }
}

handler.help = ['انمي']
handler.tags = ['search']
handler.command = ['انمي', 'anime', 'معلومة_انمي']
handler.group = true

export default handler