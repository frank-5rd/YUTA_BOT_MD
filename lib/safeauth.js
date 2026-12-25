// حالة المصادقة الآمنة: كتابة ذرّية + نسخة احتياطية للـ creds + أقفال لكل ملف
// الهدف: عدم تلف الجلسة أبداً حتى لو انقطعت الكهرباء أثناء الكتابة.
import fs from 'fs'
import path from 'path'
import { initAuthCreds, BufferJSON, proto } from '@whiskeysockets/baileys'

const locks = new Map()
function withLock(key, fn) {
  const prev = locks.get(key) || Promise.resolve()
  const run = prev.catch(() => {}).then(fn)
  locks.set(key, run.catch(() => {}))
  return run
}

const fixName = (f) => String(f).replace(/\//g, '__').replace(/:/g, '-')

async function atomicWrite(file, data) {
  const tmp = `${file}.${process.pid}.tmp`
  await fs.promises.writeFile(tmp, data)
  await fs.promises.rename(tmp, file)
}

function readJSONSync(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8'), BufferJSON.reviver) } catch { return null }
}

const validCreds = (c) => c && c.noiseKey && c.signedIdentityKey && c.advSecretKey

export async function useSafeAuthState(folder) {
  fs.mkdirSync(folder, { recursive: true })
  const credsFile = path.join(folder, 'creds.json')
  const credsBak = path.join(folder, 'creds.bak.json')

  let creds = readJSONSync(credsFile)
  if (!validCreds(creds)) {
    const bak = readJSONSync(credsBak)
    if (validCreds(bak)) {
      console.log(`[session] تم استرجاع الجلسة من النسخة الاحتياطية: ${folder}`)
      creds = bak
      fs.writeFileSync(credsFile, JSON.stringify(bak, BufferJSON.replacer))
    } else {
      creds = initAuthCreds()
    }
  }

  const keyFile = (type, id) => path.join(folder, `${type}-${fixName(id)}.json`)

  const state = {
    creds,
    keys: {
      get: async (type, ids) => {
        const data = {}
        await Promise.all(ids.map(async (id) => {
          const file = keyFile(type, id)
          const val = await withLock(file, async () => {
            try { return JSON.parse(await fs.promises.readFile(file, 'utf8'), BufferJSON.reviver) } catch { return null }
          })
          if (val && type === 'app-state-sync-key') data[id] = proto.Message.AppStateSyncKeyData.fromObject(val)
          else if (val) data[id] = val
        }))
        return data
      },
      set: async (data) => {
        const tasks = []
        for (const category in data) {
          for (const id in data[category]) {
            const value = data[category][id]
            const file = keyFile(category, id)
            tasks.push(withLock(file, async () => {
              try {
                if (value) await atomicWrite(file, JSON.stringify(value, BufferJSON.replacer))
                else await fs.promises.unlink(file).catch(() => {})
              } catch (e) { console.error('[session] key write error:', e.message) }
            }))
          }
        }
        await Promise.all(tasks)
      },
    },
  }

  let saving = false, again = false
  const saveCreds = async () => {
    if (saving) { again = true; return }
    saving = true
    try {
      do {
        again = false
        const json = JSON.stringify(state.creds, BufferJSON.replacer)
        await withLock(credsFile, async () => {
          await atomicWrite(credsFile, json)
          // نسخة احتياطية فقط إذا كانت الجلسة صالحة
          if (validCreds(state.creds)) await atomicWrite(credsBak, json).catch(() => {})
        })
      } while (again)
    } catch (e) { console.error('[session] creds save error:', e.message) }
    saving = false
  }

  return { state, saveCreds }
}

// عند تسجيل الخروج الحقيقي: ننقل الجلسة لمجلد أرشيف بدل الحذف
export function archiveSession(folder, backupsDir) {
  try {
    if (!fs.existsSync(folder)) return
    fs.mkdirSync(backupsDir, { recursive: true })
    const dest = path.join(backupsDir, `${path.basename(folder)}_loggedout_${Date.now()}`)
    fs.renameSync(folder, dest)
    return dest
  } catch (e) { console.error('[session] archive error:', e.message) }
}
