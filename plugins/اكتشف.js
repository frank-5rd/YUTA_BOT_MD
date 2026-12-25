import fs from 'fs'
import path from 'path'
import acrcloud from 'acrcloud'

const acr = new acrcloud({
  host: 'identify-eu-west-1.acrcloud.com',
  access_key: 'c33c767d683f78bd17d4bd4991955d81',
  access_secret: 'bvgaIAEtADBTbLwiPGYlxupWqkNGIjT7J9Ag2vIu',
})

const handler = async (m, { conn }) => {
  try {
    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || ''
    if (!/audio|video/.test(mime)) {
      return m.reply(`*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 🎧 :･ﾟ✧*'*\n*. ⋅⊰ꕤ ┆* ⭔ قـم بـالـرد عـلى مـقـطـع صـوتـي أو فـيـديـو قـصـيـر لاكـتـشـاف الأغـنـيـة.*`)
    }

    if ((q.msg || q).seconds > 120) {
      return m.reply(`*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ ⚠️ :･ﾟ✧*'*\n*. ⋅⊰ꕤ ┆* ⭔ يـرجـى أن لا يـتـجـاوز الـمـقـطـع دقـيـقـتـيـن.*`)
    }

    const media = await q.download()
    if (!media) return m.reply(`*. ⋅⊰ꕤ ┆* ⭔ لـم أسـتـطـع تـحـمـيـل الـمـلـف.*`)

    const ext = mime.split('/')[1]
    const tmpPath = path.join('./tmp', `${m.sender}.${ext}`)
    if (!fs.existsSync('./tmp')) fs.mkdirSync('./tmp')
    fs.writeFileSync(tmpPath, media)

    const res = await acr.identify(fs.readFileSync(tmpPath))
    fs.unlinkSync(tmpPath)

    if (!res?.status?.code === 0 || !res?.metadata?.music?.length)
      return m.reply(`*. ⋅⊰ꕤ ┆* ⭔ لـم أتـمـكـن مـن الـتـعـرف عـلى هـذه الأغـنـيـة.*`)

    const info = res.metadata.music[0]
    const title = info.title || 'غـيـر مـعـروف'
    const artists = info.artists?.map(v => v.name).join(', ') || 'غـيـر مـعـروف'
    const album = info.album?.name || 'غـيـر مـعـروف'
    const genres = info.genres?.map(v => v.name).join(', ') || 'غـيـر مـعـروف'
    const release_date = info.release_date || 'غـيـر مـعـروف'

    // ✅ رسالة الزخرفة بالخط الممدد
    const txt = `
*. ⋅ᘛ⁐̤ᕐ⩺┈•༶ 💠 :･ﾟ✧:･ﾟ✧･ﾟ✧*' : '*. ⋅ᘛ⁐̤ᕐ⩺┈•༶:･ﾟ✧:･ﾟ✧･ﾟ✧*'
*. ⋅⊰ꕤ ┆* ⭔ تـم الـتـعـرف عـلى الـمـوسـيـقـى بـنـجـاح!
*. ⋅⊰ꕤ ┆* ・・・・・・・・・・・
*. ⋅⊰ꕤ ┆* 🎵 الأسـم: ${title}
*. ⋅⊰ꕤ ┆* 🎤 الـفـنـانـيـن: ${artists}
*. ⋅⊰ꕤ ┆* 💽 الألـبـوم: ${album}
*. ⋅⊰ꕤ ┆* 🏷️ الـنـوع: ${genres}
*. ⋅⊰ꕤ ┆* 📅 تـاريـخ الإصـدار: ${release_date}
*. ⋅ ˚̣- : ✧ : – ⭒ ⊹ ⭒ – : ✧ : -˚̣⋅ .*
⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃
`.trim()

    await m.reply(txt)
  } catch (e) {
    console.error(e)
    m.reply(`*. ⋅⊰ꕤ ┆* ⭔ حـدث خـطـأ أثـنـاء مـحـاولـة الـتـعـرف عـلى الـمـوسـيـقـى.*`)
  }
}

handler.help = ['اكتشف']
handler.tags = ['tools']
handler.command = /^quemusica|اكتشف|whatmusic$/i

export default handler