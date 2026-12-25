import fetch from 'node-fetch'
import yts from 'yt-search'
import { ytDownload, toAudioBuffer } from '../lib/shizuka-api.js'

let handler = async (m, { conn, command, text, usedPrefix }) => {
  if (!text) {
    return conn.reply(
      m.chat,
      `*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🎵 :･ﾟ✧:･ﾟ✧･ﾟ✧*'*\n` +
      `*. ⋅⊰ꕤ ┆* ⭔ اسـتـدعـاء مـوسـيـقـى مـن *Spotify*\n` +
      `*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・\n` +
      `*. ⋅⊰ꕤ ┆* 📌 الأمـثـلـة:\n` +
      `> *${usedPrefix + command}* اسم الأغنية\n` +
      `> *${usedPrefix + command}* https://open.spotify×××××\n` +
      `*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`,
      m
    )
  }

  await m.react('🕓')

  try {
    let spotifyURL = text
    let songTitle = ""
    let songThumb = ""
    let ytUrl = ""

    // إذا لم يكن الرابط مباشراً، نبحث عنه
    if (!text.includes('open.spotify.com')) {
      const search = await yts(text)

      if (!search?.videos?.length) {
        await m.react('❌')
        return conn.reply(m.chat, '🕸️ لـم أجـد أي أغـنـيـة بـهـذا الأسـم.', m)
      }

      ytUrl = search.videos[0].url
      songTitle = search.videos[0].title
      songThumb = search.videos[0].thumbnail
      spotifyURL = ytUrl
    }

    // المحاولة الأولى: واجهة سبوتيفاي
    let audioPayload = null
    try {
      const response = await fetch(`https://apiaxi.i11.eu/down/spotify?url=${encodeURIComponent(spotifyURL)}`)
      const result = await response.json()
      if (result?.status && result.resultado?.url_dl) {
        const { titulo, miniatura, url_dl } = result.resultado
        if (!songTitle) songTitle = titulo
        if (!songThumb) songThumb = miniatura
        audioPayload = await toAudioBuffer(url_dl)
      }
    } catch {}

    // الاحتياط: نجلب نفس الأغنية من يوتيوب عبر مصادر التحميل الجديدة
    if (!audioPayload) {
      if (!ytUrl) {
        let q = ''
        try {
          const o = await (await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(text)}`)).json()
          q = o?.title || ''
          if (!songThumb) songThumb = o?.thumbnail_url || ''
        } catch {}
        if (!q) throw new Error('spotify-title')
        const s2 = await yts(q)
        if (!s2?.videos?.length) throw new Error('not-found')
        ytUrl = s2.videos[0].url
        songTitle = songTitle || s2.videos[0].title
        songThumb = songThumb || s2.videos[0].thumbnail
        spotifyURL = ytUrl
      }
      const d = await ytDownload(ytUrl, 'audio')
      audioPayload = await toAudioBuffer(d.url)
      if (!songTitle) songTitle = d.title || 'Spotify'
    }

    const رسالة_الزخرفة = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🎵 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ مـعـلـومـات الأغـنـيـة
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 🎬 الـعـنـوان: ${songTitle}
*. ⋅⊰ꕤ ┆* 🎵 الـجـودة: عـالـيـة
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*`

    // ✅ إرسال الأغنية مع صورة الغلاف (Thumbnail) فوقها مباشرة
    await conn.sendMessage(
      m.chat,
      {
        audio: audioPayload,
        mimetype: 'audio/mpeg',
        contextInfo: {
          externalAdReply: {
            title: songTitle,
            body: "⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃",
            thumbnailUrl: songThumb,
            mediaType: 2,
            mediaUrl: spotifyURL,
            showAdAttribution: true
          }
        }
      },
      { quoted: m }
    )

    // إرسال رسالة التأكيد بالزخرفة
    await conn.reply(m.chat, رسالة_الزخرفة, m)

    await m.react('✅')

  } catch (error) {
    console.error(error)
    await m.react('❌')
    conn.reply(m.chat, '🕷️ فـشـلـت الـطـقـوس... تـعـذّر مـعـالـجـة طـلـبـك.', m)
  }
}

handler.help = ['spotify *<اسم|رابط>*']
handler.tags = ['descargas']
handler.command = /^(سبوتي|سبوتيفاي)$/i
handler.register = true

export default handler