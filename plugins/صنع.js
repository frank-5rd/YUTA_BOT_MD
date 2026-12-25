let handler = async (m, { conn, command, args, usedPrefix, DevMode }) => {
  let type = (args[0] || '').toLowerCase()
  let _type = (args[0] || '').toLowerCase()
  let user = global.db.data.users[m.sender]
  String.fromCharCode(8206)
  let done = '🔨'
  m.react(done)
  
  global.db.data.users[m.sender].pickaxe = global.db.data.users[m.sender].pickaxe || 0
  global.db.data.users[m.sender].pedang = global.db.data.users[m.sender].pedang || 0
  global.db.data.users[m.sender].fishingrod = global.db.data.users[m.sender].fishingrod || 0
  let botol = 'Guru'
  let wm = 'Asliguru'

  let caption = `
> \`📌 مثال على استخدام الأمر\` 🔧

\`${usedPrefix + command} سيف\`

> \`📜 الأصناف التي يمكن صنعها\` 🛠️
\`• معول ⛏️\`
\`• سيف 🗡️\`
\`• صنارة 🎣\`
\`• درع 🥼\`
\`• بطاقة الصراف الآلي 💳\`

> \`⛏️ متطلبات صنع معول\` 🔨
\`» 55 خشب 🪵\`
\`» 25 حجر 🪨\`
\`» 35 حديد 🔩\`

> \`⚔️ متطلبات صنع سيف\` 🗡️
\`» 45 خشب 🪵\`
\`» 95 حديد 🔩\`

> \`🎣 متطلبات صنع صنارة\` 🐟
\`» 95 خشب 🪵\`
\`» 25 حديد 🔩\`
\`» 35 خيط 🕸️\`

> \`🥼 متطلبات صنع درع\` 🛡️
\`» 95 حديد 🔩\`
\`» 12 زمرد ✧\`
\`» 15 الماس 💎\`

> \`💳 متطلبات صنع بطاقة\` 🏦
\`» 10 زمرد ✧\`
\`» 15 الماس 💎\`
\`» 50k ذهب 🪙\`
\`» 50k نقود 💰\`
`

  try {
    if (/craft|صناعة|صنع|wCrafting/i.test(command)) {
      const count = args[1] && args[1].length > 0 ? Math.min(99999999, Math.max(parseInt(args[1]), 1)) : !args[1] || args.length < 3 ? 1 : Math.min(1, count)
      
      switch (type) {
        case 'معول':
          if (user.pickaxe > 0) return m.reply('\`لديك معول بالفعل ⛏️\`')
          if (user.rock < 20 || user.wood < 55 || user.iron < 35) {
            return conn.sendMessage(m.chat, {
              text: `> \`🚫 لا توجد سلع كافية\` ❌\n\n` +
                    `> \`📋 لصنع معول تحتاج:\` ⛏️\n` +
                    `\`» 55 خشب 🪵\`\n` +
                    `\`» 35 حديد 🔩\`\n` +
                    `\`» 25 حجر 🪨\``,
              quoted: m,
              contextInfo: { mentionedJid: [m.sender] }
            })
          }
          global.db.data.users[m.sender].wood -= 55
          global.db.data.users[m.sender].iron -= 35
          user.rock -= 25
          global.db.data.users[m.sender].pickaxe += 1
          user.pickaxedurability = 40
          conn.sendMessage(m.chat, {
            text: '\`✅ نجحت في صنع معول\` ⛏️',
            quoted: m,
            contextInfo: { mentionedJid: [m.sender] }
          })
          break
          
        case 'سيف':
          if (user.sword > 0) return m.reply('\`لديك سيف بالفعل 🗡️\`')
          if (user.wood < 45 || user.iron < 95) {
            return conn.sendMessage(m.chat, {
              text: `> \`🚫 لا توجد سلع كافية\` ❌\n\n` +
                    `> \`📋 لصنع سيف تحتاج:\` 🗡️\n` +
                    `\`» 45 خشب 🪵\`\n` +
                    `\`» 95 حديد 🔩\``,
              quoted: m,
              contextInfo: { mentionedJid: [m.sender] }
            })
          }
          global.db.data.users[m.sender].wood -= 45
          global.db.data.users[m.sender].iron -= 95
          global.db.data.users[m.sender].sword += 1
          user.sworddurability = 40
          conn.sendMessage(m.chat, {
            text: '\`✅ نجحت في صنع سيف\` 🗡️',
            quoted: m,
            contextInfo: { mentionedJid: [m.sender] }
          })
          break
          
        case 'صنارة':
          if (user.fishingrod > 0) return m.reply('\`لديك صنارة بالفعل 🎣\`')
          if (user.wood < 95 || user.iron < 25 || user.string < 35) {
            return conn.sendMessage(m.chat, {
              text: `> \`🚫 لا توجد سلع كافية\` ❌\n\n` +
                    `> \`📋 لصنع صنارة تحتاج:\` 🎣\n` +
                    `\`» 95 خشب 🪵\`\n` +
                    `\`» 25 حديد 🔩\`\n` +
                    `\`» 35 خيط 🕸️\``,
              quoted: m,
              contextInfo: { mentionedJid: [m.sender] }
            })
          }
          global.db.data.users[m.sender].wood -= 95
          global.db.data.users[m.sender].iron -= 25
          global.db.data.users[m.sender].string -= 35
          global.db.data.users[m.sender].fishingrod += 1
          user.fishingroddurability = 40
          conn.sendMessage(m.chat, {
            text: '\`✅ نجحت في صنع صنارة\` 🎣',
            quoted: m,
            contextInfo: { mentionedJid: [m.sender] }
          })
          break
          
        case 'درع':
          if (user.armor > 0) return m.reply('\`لديك درعًا بالفعل 🥼\`')
          if (user.iron < 95 || user.emerald < 12 || user.diamond < 15) {
            return conn.sendMessage(m.chat, {
              text: `> \`🚫 لا توجد سلع كافية\` ❌\n\n` +
                    `> \`📋 لصنع درع تحتاج:\` 🥼\n` +
                    `\`» 95 حديد 🔩\`\n` +
                    `\`» 12 زمرد ✧\`\n` +
                    `\`» 15 الماس 💎\``,
              quoted: m,
              contextInfo: { mentionedJid: [m.sender] }
            })
          }
          global.db.data.users[m.sender].emerald -= 12
          global.db.data.users[m.sender].iron -= 95
          global.db.data.users[m.sender].diamond -= 15
          global.db.data.users[m.sender].armor += 1
          user.armordurability = 50
          conn.sendMessage(m.chat, {
            text: '\`✅ نجحت في صنع درع\` 🥼',
            quoted: m,
            contextInfo: { mentionedJid: [m.sender] }
          })
          break
          
        case 'بطاقة':
          if (user.atm > 0) return m.reply('\`لديك بطاقة بالفعل 💳\`')
          if (user.emerald < 10 || user.money < 50000 || user.joincount < 50000 || user.diamond < 5) {
            return conn.sendMessage(m.chat, {
              text: `> \`🚫 لا توجد سلع كافية\` ❌\n\n` +
                    `> \`📋 لصنع بطاقة تحتاج:\` 💳\n` +
                    `\`» 50000 نقود 💲\`\n` +
                    `\`» 10 زمرد ✧\`\n` +
                    `\`» 50000 ذهب 🪙\`\n` +
                    `\`» 5 الماس 💎\``,
              quoted: m,
              contextInfo: { mentionedJid: [m.sender] }
            })
          }
          global.db.data.users[m.sender].emerald -= 10
          global.db.data.users[m.sender].money -= 50000
          global.db.data.users[m.sender].joincount -= 50000
          global.db.data.users[m.sender].diamond -= 5
          global.db.data.users[m.sender].atm += 1
          conn.sendMessage(m.chat, {
            text: '\`✅ نجحت في صنع بطاقة\` 💳',
            quoted: m,
            contextInfo: { mentionedJid: [m.sender] }
          })
          break
          
        default:
          return conn.sendMessage(m.chat, {
            text: `> \`🔧 طاولة الصناعة\` 🛠️\n\n${caption}`,
            quoted: m,
            contextInfo: { mentionedJid: [m.sender] }
          })
      }
    }
  } catch (e) {
    conn.reply(m.chat, '\`❌ عذرًا، حدث خطأ أثناء تشغيل الأمر\`', m)
    if (DevMode) {
      m.reply(`\`🔧 خطأ:\` ${util.format(e)}`)
    }
  }
}

handler.help = ['crafting', 'صنع', 'صناعة']
handler.tags = ['rpg']
handler.command = /^(craft|صناعة|صنع)$/i
handler.group = true

export default handler