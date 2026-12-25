import { createHash, randomInt } from "crypto"
import { getDevice } from '@whiskeysockets/baileys'
import _ from "lodash"

const Reg = /\|?(.*)([^\w\s])([0-9]*)$/i

// حالة كل مستخدم مستقلة تماماً (مفتاح = رقم المرسل) لمنع تداخل بيانات
// أكثر من شخص يسجّل في نفس الوقت داخل نفس المجموعة
const sesiones = new Map()

// مهلة انتظار الرد على رمز التحقق (دقيقتان)
const TIEMPO_ESPERA = 120000

let handler = async function (m, { conn, text, usedPrefix, command }) {
    const dispositivo = await getDevice(m.key.id)
    const user = global.db.data.users[m.sender]

    if (user.banned) return await conn.reply(m.chat, `🚫 مـحـظـور. لا يـسـمـح لـه بـاسـتـخـدام هـذا الـبـوت*`, m)
    if (user.registered) return await conn.sendMessage(m.chat, { text: `${dispositivo}مـسـجـل بـالـفـعـل كـ *${user.name}*\n\nإذا كـنـت تـريـد تـسـجـيـلاً جـديـداً ✨ يـجـب عـلـيـك اسـتـخـدام الأمـر:\n*${usedPrefix}delregistro* \`رقـم الـسـلـسـلـة\`\n\n🙂 إذا كـنـت لا تـعـرف رقـم الـسـلـسـلـة، اسـتـخـدم الأمـر:\n*${usedPrefix}numserie*` }, { quoted: m })

    if (!Reg.test(text)) {
        return await conn.reply(m.chat, `${dispositivo}\`الاسـتـخـدام الـصـحـيـح لـلأمـر:\`\n*${usedPrefix + command}* اسـم.الـعـمـر\n\n🩷 *مـثـال:*\n*${usedPrefix + command}* يـوتـا.20`, m)
    }

    let [, name, , age] = text.match(Reg)
    if (!name) return conn.reply(m.chat, `🫠 *لـم نـجـد اسـمـك، حـاول مـجـداً.*`, m)
    if (name.length >= 41) return conn.reply(m.chat, `😩 *اسـتـخـدم اسـمـاً أقـصـر مـن فـضـلـك.*`, m)
    if (!age) return conn.reply(m.chat, `🤔 *لـم نـجـد عـمـرك، حـاول مـجـداً.*`, m)

    age = parseInt(age)
    if (age >= 61) return conn.reply(m.chat, `🤷‍♀️ *اسـتـخـدم عـمـراً أصـغـر مـن فـضـلـك.*`, m)
    if (age <= 9) return conn.reply(m.chat, `😆 *اسـتـخـدم عـمـراً أكـبـر مـن فـضـلـك.*`, m)

    // رمز تحقق عشوائي مختلف في كل مرة (وليس ثابتاً مبنياً على رقم المرسل)
    const otp = randomInt(100000, 999999).toString()
    // رقم سلسلة عشوائي أيضاً لكل عملية تسجيل
    const sn = createHash('md5').update(m.sender + Date.now() + Math.random()).digest('hex')

    // إن كان هناك جلسة سابقة معلّقة لنفس المستخدم، نلغي مؤقتها القديم
    const previa = sesiones.get(m.sender)
    if (previa?.timer) clearTimeout(previa.timer)

    try {
        let txt = `🕵️‍♀️ *عـمـلـيـة الـتـحـقـيـق* 🕵️‍♀️\n\n@${m.sender.split("@")[0]}\n📌 قـم بـالـرد بـرمـز الـتـحـقـق الـتـالـي لـإتـمـام الـتـسـجـيـل فـوراً:\n\n> \`${otp}\`\n\n_(الـرمـز شـخـصـي ولـلـاسـتـخـدام مـرة واحـدة، صـالـح لـمـدة دقـيـقـتـيـن.)_`

        const msg = await conn.sendMessage(m.chat, { text: txt, mentions: [m.sender] }, { quoted: m })

        const sesion = { msg, otp, name, age, sn, timer: null }
        sesiones.set(m.sender, sesion)

        sesion.timer = setTimeout(async () => {
            const actual = global.db.data.users[m.sender]
            if (actual.registered) { sesiones.delete(m.sender); return }
            sesiones.delete(m.sender)
            await conn.reply(m.chat, `⌛ *انـتـهـت مـهـلـة الـتـحـقـق، اسـتـخـدم الأمـر مـجـداً لـلـمـحـاولـة مـن جـديـد.*`, m)
        }, TIEMPO_ESPERA)

    } catch (e) {
        console.error(e)
        await conn.reply(m.chat, "*⚠️ حـدث خـطـأ أثـنـاء إرسـال رمـز الـتـحـقـق. حـاول مـجـداً فـي وقـت لاحـق.*", m)
    }
}

handler.before = async function (m, { conn }) {
    const sesion = sesiones.get(m.sender)
    if (!sesion) return

    // نتحقق فقط من تطابق النص مع الرمز المرسل لهذا المستخدم تحديداً
    // (بدون اشتراط الرد/الاقتباس، لضمان إتمام التسجيل فوراً كما طُلب)
    const textMatch = (m.text || '').trim() === sesion.otp
    if (!textMatch) return

    // نلغي المؤقت فوراً حتى لا يرسل رسالة "انتهت المهلة" بعد نجاح التحقق
    if (sesion.timer) clearTimeout(sesion.timer)
    sesiones.delete(m.sender)

    await conn.reply(m.chat, `⏳ *جـاري مـعـالـجـة الـتـسـجـيـل...*`, m)

    const user = global.db.data.users[m.sender]
    const pp = await conn.profilePictureUrl(m.sender, 'image').catch(_ => 'https://telegra.ph/file/your-default-image.png')

    user.name = sesion.name
    user.age = sesion.age
    user.registered = true
    user.OTP = sesion.otp

    m.react('✨')

    await conn.sendMessage(m.chat, {
        image: { url: pp },
        caption: `*║⫘⫘⫘⫘⫘⫘✨*
*║ الـتـسـجـيـل*
*║ .・゜゜・・゜゜・．*
*║* 💠 *الاسـم* ${sesion.name}
*║* 💠 *الـعـمـر* ${sesion.age} سـنـة
*║* 💠 *رقـم الـسـلـسـلـة* \`${sesion.sn.slice(0, 6)}\`
*║* 💠 *الـرمـز* \`${user.OTP}\` (صـحـيـح)
*║⫘⫘⫘⫘⫘⫘✨*\n
> ✅ _بـيـانـاتـك آمـنـة فـي قـاعـدة الـبـيـانـات ويمـكـنـك الآن اسـتـخـدام جـمـيـع الـوظـائـف._`,
        mentions: [m.sender]
    }, { quoted: m })
}

handler.command = /^(التسجيل|تسجيل?)$/i
export default handler

async function generarNombreRandom() {
    const numeros = '0123456789'
    const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const combinacion = [numeros[_.random(0, numeros.length - 1)], numeros[_.random(0, numeros.length - 1)], letras[_.random(0, letras.length - 1)], letras[_.random(0, letras.length - 1)], letras[_.random(0, letras.length - 1)]]
    return `Usuario#${_.shuffle(combinacion).join('')}`
}