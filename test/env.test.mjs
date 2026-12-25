import assert from 'assert'; import fs from 'fs'; import os from 'os'; import path from 'path'
const { parseEnv, loadEnv } = await import('../lib/env.js')
let n = 0; const ok = (name, fn) => { try { fn(); n++; console.log('✓', name) } catch (e) { console.error('✗', name, e.message); process.exitCode = 1 } }
ok('تحليل: تعليقات، اقتباس، مسافات، export، CRLF، قيم عربية', () => {
  const o = parseEnv('# c\r\nA=1\r\nB = "x y"\r\nexport C=\'q\'\r\nD=val # تعليق\r\nE=\r\nGITHUB_REPO=frank-5rd/Yuta-Wep\r\nbad line\r\nF=ضع-هنا')
  assert.deepEqual(o, { A: '1', B: 'x y', C: 'q', D: 'val', E: '', GITHUB_REPO: 'frank-5rd/Yuta-Wep', F: 'ضع-هنا' }) })
ok('التحميل: يضبط الناقص ولا يستبدل متغير اللوحة الموجود', () => {
  const f = path.join(os.tmpdir(), 'envtest-' + process.pid); fs.writeFileSync(f, 'T_NEW=a\nT_EXIST=fromfile\nT_EMPTY=filled')
  process.env.T_EXIST = 'fromhost'; process.env.T_EMPTY = ''; delete process.env.T_NEW
  const r = loadEnv([f]); assert.equal(process.env.T_NEW, 'a'); assert.equal(process.env.T_EXIST, 'fromhost'); assert.equal(process.env.T_EMPTY, 'filled'); assert.deepEqual(r.loaded.sort(), ['T_EMPTY', 'T_NEW']); fs.unlinkSync(f) })
ok('لا ملف → لا انهيار', () => assert.deepEqual(loadEnv(['/nonexistent/.env']), { file: null, loaded: [] }))
console.log(n, 'اختبارات')
