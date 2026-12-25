import axios from 'axios'
import { proto, generateWAMessageFromContent, generateWAMessageContent } from '@whiskeysockets/baileys'
import cheerio from 'cheerio'

const randomSearchList = [
    'خلفيات انمي 4k',
    'خلفيات كرة قدم 4k',
    'خلفيات من الكون 4k',
    'خلفيات سيارات 4k',
    'خلفيات متنوعه 4k'
]

let handler = async (m, { conn, text, args, usedPrefix }) => {

    // 🔹 لو مفيش نص → اختيار بحث عشوائي
    if (!text) {
        text = randomSearchList[Math.floor(Math.random() * randomSearchList.length)]
    }

    try {
        await m.react('🕒')

        if (text.includes("https://")) {
            let i = await dl(args[0])
            let isVideo = i.download.includes(".mp4")
            await conn.sendMessage(
                m.chat,
                { [isVideo ? "video" : "image"]: { url: i.download }, caption: i.title },
                { quoted: m }
            )
        } else {
            const results = await pins(text)
            if (!results.length) {
                return await conn.reply(
                    m.chat,
                    '> `❌ خطاء`\n\n> `📝 لم يتم العثور على نتائج "' + text + '".`',
                    m
                )
            }

// نأخذ أول 6 نتائج فقط
const pinsToShow = results.slice(0, 6)

const cards = []
for (let i = 0; i < pinsToShow.length; i++) {
    const pin = pinsToShow[i]
    const info = await getPinInfo(pin)

    const header = await generateWAMessageContent({
        image: { url: pin.image_large_url },
        caption: `📌 *${info.title}*\n👤 ${info.user}\n📋 ${info.board}\n🔗 ${info.link}`
    }, { upload: conn.waUploadToServer })

    cards.push({
        header: proto.Message.InteractiveMessage.Header.fromObject({
            title: info.title || 'بدون عنوان',
            hasMediaAttachment: true,
            imageMessage: header.imageMessage
        }),
        body: proto.Message.InteractiveMessage.Body.fromObject({ text: null }),
        footer: proto.Message.InteractiveMessage.Footer.fromObject({
            text: '🥂 خلفيات \n⏤͟͞★꙲⃝͟𝐘𝐔𝐓𝐀 𝐁𝐎𝐓-𝐌𝐃'
        }),
        nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.fromObject({
            buttons: [
                { type: 1, displayText: '🔗 فتح الرابط', buttonId: `pinlink ${info.link}` },
            ]
        })
    })
}

// إنشاء الرسالة (بدون عرض نوع البحث)
const message = generateWAMessageFromContent(m.chat, {
    viewOnceMessage: {
        message: {
            messageContextInfo: {
                deviceListMetadata: {},
                deviceListMetadataVersion: 2
            },
            interactiveMessage: proto.Message.InteractiveMessage.fromObject({
                body: proto.Message.InteractiveMessage.Body.create({ text: null }),
                footer: proto.Message.InteractiveMessage.Footer.create({
                    text: '🥂 خلفيات'
                }),
                header: proto.Message.InteractiveMessage.Header.create({
                    hasMediaAttachment: false
                }),
                carouselMessage: proto.Message.InteractiveMessage.CarouselMessage.fromObject({
                    cards
                })
            })
        }
    }
}, { quoted: m })

await conn.relayMessage(m.chat, message.message, { messageId: message.key.id })
await m.react('✅')
        }

    } catch (e) {
        await m.react('✖️')
        await conn.reply(
            m.chat,
            '> `⚠️ حدث خطاء`\n\n> `📝 ' + usedPrefix + 'جـرّب مـرة أخـرى بـعـد قـلـيـل.`',
            m
        )
    }
}

// معلومات المساعدة والأوامر
handler.help = ['pinterest']
handler.command = ['خالفيات', 'خلفيات', 'بينتر']
handler.tags = ["تحميل"]
handler.group = true

export default handler

// دالة للحصول على معلومات الصورة من Pinterest
async function getPinInfo(imageData) {
    try {
        if (imageData.pinner) {
            return {
                user: `*${imageData.pinner.full_name || imageData.pinner.username}* (${imageData.pinner.username || 'N/A'})`,
                title: `*${imageData.title || imageData.grid_title || 'لا يوجد عنوان'}*`,
                board: `*${imageData.board?.name || 'لوح غير متوفر'}*`,
                link: imageData.url || `https://pinterest.com/pin/${imageData.id}/`
            }
        }

        // معلومات افتراضية في حالة عدم وجود بيانات
        return {
            user: '*معلومات غير متوفرة*',
            title: '*لا يوجد عنوان*',
            board: '*لوح غير متوفر*',
            link: '#'
        }
    } catch (error) {
        return {
            user: '*معلومات غير متوفرة*',
            title: '*لا يوجد عنوان*',
            board: '*لوح غير متوفر*',
            link: '#'
        }
    }
}

// دالة لتحميل المحتوى من رابط مباشر
async function dl(url) {
    try {
        let res = await axios.get(url, { headers: { "User-Agent": "Mozilla/5.0" } }).catch(e => e.response)
        let $ = cheerio.load(res.data)
        let tag = $('script[data-test-id="video-snippet"]')
        if (tag.length) {
            // فيديو
            let result = JSON.parse(tag.text())
            return {
                title: result.name,
                download: result.contentUrl
            }
        } else {
            // صورة
            let json = JSON.parse($("script[data-relay-response='true']").eq(0).text())
            let result = json.response.data["v3GetPinQuery"].data
            return {
                title: result.title,
                download: result.imageLargeUrl
            }
        }
    } catch {
        return { msg: "خطأ، حاول مرة أخرى لاحقاً" }
    }
}

const pins = async (judul) => {
    const link = `https://id.pinterest.com/resource/BaseSearchResource/get/?source_url=%2Fsearch%2Fpins%2F%3Fq%3D${encodeURIComponent(judul)}%26rs%3Dtyped&data=%7B%22options%22%3A%7B%22applied_unified_filters%22%3Anull%2C%22appliedProductFilters%22%3A%22---%22%2C%22article%22%3Anull%2C%22auto_correction_disabled%22%3Afalse%2C%22corpus%22%3Anull%2C%22customized_rerank_type%22%3Anull%2C%22domains%22%3Anull%2C%22dynamicPageSizeExpGroup%22%3A%22control%22%2C%22filters%22%3Anull%2C%22journey_depth%22%3Anull%2C%22page_size%22%3Anull%2C%22price_max%22%3Anull%2C%22price_min%22%3Anull%2C%22query_pin_sigs%22%3Anull%2C%22query%22%3A%22${encodeURIComponent(judul)}%22%2C%22redux_normalize_feed%22%3Atrue%2C%22request_params%22%3Anull%2C%22rs%22%3A%22typed%22%2C%22scope%22%3A%22pins%22%2C%22selected_one_bar_modules%22%3Anull%2C%22seoDrawerEnabled%22%3Afalse%2C%22source_id%22%3Anull%2C%22source_module_id%22%3Anull%2C%22source_url%22%3A%22%2Fsearch%2Fpins%2F%3Fq%3D${encodeURIComponent(judul)}%26rs%3Dtyped%22%2C%22top_pin_id%22%3Anull%2C%22top_pin_ids%22%3Anull%7D%2C%22context%22%3A%7B%7D%7D`

    const headers = {
        'accept': 'application/json, text/javascript, */*; q=0.01',
        'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        'priority': 'u=1, i',
        'referer': 'https://id.pinterest.com/',
        'screen-dpr': '1',
        'sec-ch-ua': '"Not(A:Brand";v="99", "Google Chrome";v="133", "Chromium";v="133")',
        'sec-ch-ua-full-version-list': '"Not(A:Brand";v="99.0.0.0", "Google Chrome";v="133.0.6943.142", "Chromium";v="133.0.6943.142")',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-model': '""',
        'sec-ch-ua-platform': '"Windows"',
        'sec-ch-ua-platform-version': '"10.0.0"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'same-origin',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36',
        'x-app-version': 'c056fb7',
        'x-pinterest-appstate': 'active',
        'x-pinterest-pws-handler': 'www/index.js',
        'x-pinterest-source-url': '/',
        'x-requested-with': 'XMLHttpRequest'
    }

    try {
        const res = await axios.get(link, { headers })
        if (res.data && res.data.resource_response && res.data.resource_response.data && res.data.resource_response.data.results) {
            return res.data.resource_response.data.results.map(item => {
                if (item.images) {
                    return {
                        image_large_url: item.images.orig?.url || null,
                        image_medium_url: item.images['564x']?.url || null,
                        image_small_url: item.images['236x']?.url || null,
                        pinner: item.pinner,
                        title: item.title,
                        board: item.board,
                        id: item.id,
                        url: item.url
                    }
                }
                return null
            }).filter(img => img !== null)
        }
        return []
    } catch (error) {
        console.error('Error:', error)
        return []
    }
}