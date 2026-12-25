// منطق «ارفع هذا الملف إلى GitHub» (مفصول عن واتساب ليسهل اختباره).
import { ghClient, parseRepo, isSecretPath, GhError } from './github.js'
import { readZip, cleanZipEntries, ZipError } from './zip-read.js'

function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] }
const MAX_SINGLE = 25 * 1024 * 1024
export const githubConfig = (env = process.env) => ({
  hasToken: !!env.GITHUB_TOKEN, repo: parseRepo(env.GITHUB_REPO), branch: env.GITHUB_BRANCH || '', dir: cleanPath(env.GITHUB_DIR || ''), priv: env.GITHUB_PRIVATE !== '0',
})

function cleanPath(p) {
  const s = String(p || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (!s) return ''
  if (s.split('/').some((x) => x === '..' || x === '' || x === '.')) throw new GhError('bad-path', 'مسار غير صالح')
  return s
}
const safeName = (n) => String(n || 'file').split(/[\\/]/).pop().replace(/[^\w.\-@ ()\u0600-\u06FF]/g, '_').slice(0, 120) || 'file'
const join = (...a) => a.filter(Boolean).join('/')

/**
 * @param buffer   محتوى الملف
 * @param fileName اسمه
 * @param target   وسيط المستخدم (مسار/مجلد داخل المستودع) — اختياري
 * @param raw      ارفع الـ zip كما هو بدل فكّه
 */
export async function uploadToGithub({ buffer, fileName, target = '', raw = false, env = process.env, fetchImpl }) {
  const cfg = githubConfig(env)
  if (!cfg.hasToken) throw new GhError('no-token', 'GITHUB_TOKEN غير مضبوط')
  if (!cfg.repo) throw new GhError('no-repo', 'GITHUB_REPO غير مضبوط أو صيغته خاطئة')
  const gh = ghClient({ token: env.GITHUB_TOKEN, fetchImpl })
  const { owner, repo } = cfg.repo

  let info = await gh.getRepo(owner, repo), created = false
  if (!info) {
    const [me, accessible] = [await gh.whoami(), await gh.listRepos()]
    const want = `${owner}/${repo}`.toLowerCase()
    const suggest = accessible.filter((n) => lev(n.toLowerCase(), want) <= 3).slice(0, 3)
    const extra = { want: `${owner}/${repo}`, me, accessible: accessible.slice(0, 8), suggest }
    // الإنشاء التلقائي افتراضي (GITHUB_AUTOCREATE=0 يعطّله). يُمنع إذا وُجد اسم قريب (خطأ إملائي محتمل) إلا مع GITHUB_AUTOCREATE=force
    const auto = env.GITHUB_AUTOCREATE !== '0'
    if (auto && me.toLowerCase() === owner.toLowerCase() && (!suggest.length || env.GITHUB_AUTOCREATE === 'force')) {
      try { info = await gh.createRepo(repo, { priv: cfg.priv }); created = true } catch (e) {
        if (e instanceof GhError && e.code === 'rejected' && /already exists/i.test(e.message)) throw new GhError('exists-invisible', 'المستودع موجود لكن التوكن لا يراه', 422, extra)
        if (e instanceof GhError && ['forbidden', 'not-found'].includes(e.code)) throw new GhError('cannot-create', 'تعذر إنشاء المستودع', 403, extra)
        throw e }
    } else throw new GhError('not-found', 'المستودع غير موجود أو لا صلاحية للتوكن عليه', 404, extra)
  }
  const branch = cfg.branch || info.default_branch || 'main'
  const message = 'Upload via YUTA BOT'

  const tgt = String(target || '').trim().replace(/\\/g, '/')
  const asDir = tgt.endsWith('/')
  let files = [], skipped = []
  const isZip = !raw && buffer.length > 4 && buffer.readUInt32LE(0) === 0x04034b50
  if (isZip) {
    const entries = cleanZipEntries(readZip(buffer))
    const prefix = cleanPath(tgt)
    for (const e of entries) { const p = join(cfg.dir, prefix, e.path); (isSecretPath(p) ? skipped : files).push(isSecretPath(p) ? p : { path: cleanPath(p), data: e.data }) }
    if (!files.length) throw new GhError('empty', 'لا توجد ملفات صالحة للرفع داخل الـ zip')
  } else {
    if (buffer.length > MAX_SINGLE) throw new GhError('too-big', 'الملف أكبر من 25MB')
    const path = asDir || !tgt ? join(cfg.dir, cleanPath(tgt), safeName(fileName)) : join(cfg.dir, cleanPath(tgt))
    if (isSecretPath(path)) throw new GhError('secret', 'هذا الملف حساس ولن يُرفع')
    files = [{ path: cleanPath(path), data: buffer }]
  }

  const res = files.length === 1
    ? await gh.putFile({ owner, repo, branch, path: files[0].path, data: files[0].data, message })
    : await gh.putFiles({ owner, repo, branch, files, message })
  return { owner, repo, branch, created, count: files.length, skipped, names: files.slice(0, 8).map((f) => f.path), updated: !!res.updated, unchanged: !!res.unchanged,
    repoUrl: `https://github.com/${owner}/${repo}`, commitUrl: res.commitSha ? `https://github.com/${owner}/${repo}/commit/${res.commitSha}` : null, wasZip: isZip }
}
export { GhError, ZipError }
