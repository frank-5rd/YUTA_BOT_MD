// عميل GitHub صغير لرفع الملفات: ملف واحد (Contents API) أو عدة ملفات في commit واحد (Git Data API).
const API = 'https://api.github.com'

export class GhError extends Error { constructor(code, msg, status, extra) { super(msg || code); this.code = code; this.status = status; this.extra = extra || {} } }

/** يقبل owner/repo أو رابط github.com/owner/repo(.git) */
export function parseRepo(v) {
  const m = String(v || '').trim().replace(/\.git$/, '').match(/^(?:https?:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+)$/)
  return m ? { owner: m[1], repo: m[2] } : null
}

/** ملفات حساسة لا تُرفع أبداً (حتى لا تتسرب أسرار البوت إلى مستودع عام) */
const SECRET = [/(^|\/)(node_modules|\.git)(\/|$)/, /(^|\/)\.env(\.(?!example$).*)?$/, /(^|\/)creds\.json$/, /\.(pem|key|p12|pfx)$/i, /(^|\/)id_(rsa|ed25519|ecdsa)/, /(^|\/)[^/]*session[^/]*\//i, /(^|\/)YutaJadiBot\//, /(^|\/)database\.json$/]
export const isSecretPath = (p) => SECRET.some((r) => r.test(p))

export function ghClient({ token, fetchImpl = globalThis.fetch }) {
  if (!token) throw new GhError('no-token', 'GITHUB_TOKEN غير مضبوط')
  async function call(method, path, body) {
    let r
    try {
      r = await fetchImpl(API + path, { method, signal: AbortSignal.timeout(30000), body: body ? JSON.stringify(body) : undefined,
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'yuta-bot', ...(body ? { 'Content-Type': 'application/json' } : {}) } })
    } catch (e) { throw new GhError('network', 'تعذر الاتصال بـ GitHub') }
    const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null } catch {}
    return { status: r.status, ok: r.ok, data, remaining: r.headers?.get?.('x-ratelimit-remaining') }
  }
  const fail = (r, what) => {
    if (r.status === 401) throw new GhError('bad-token', 'التوكن غير صالح أو منتهي', 401)
    if (r.status === 403 || r.status === 429) throw new GhError(r.remaining === '0' || r.status === 429 ? 'rate' : 'forbidden', 'لا صلاحية أو حد الطلبات', r.status)
    if (r.status === 404) throw new GhError('not-found', what || 'غير موجود (أو لا صلاحية للتوكن عليه)', 404)
    if (r.status === 413 || r.status === 422) throw new GhError('rejected', r.data?.message || 'رفضه GitHub', r.status)
    throw new GhError('api', r.data?.message || `خطأ ${r.status}`, r.status)
  }
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/')

  const api = {
    async whoami() { const r = await call('GET', '/user'); if (!r.ok) fail(r); return r.data.login },
    /** المستودعات التي يراها التوكن فعلاً (للتشخيص) */
    async listRepos() { const r = await call('GET', '/user/repos?per_page=100&sort=updated'); return r.ok && Array.isArray(r.data) ? r.data.map((x) => x.full_name) : [] },
    async getRepo(owner, repo) { const r = await call('GET', `/repos/${owner}/${repo}`); if (r.status === 404) return null; if (!r.ok) fail(r); return r.data },
    async createRepo(name, { priv = true } = {}) { const r = await call('POST', '/user/repos', { name, private: priv, auto_init: true }); if (!r.ok) fail(r); return r.data },

    /** ملف واحد: ينشئه أو يحدّثه */
    async putFile({ owner, repo, branch, path, data, message }) {
      const q = branch ? `?ref=${encodeURIComponent(branch)}` : ''
      const cur = await call('GET', `/repos/${owner}/${repo}/contents/${enc(path)}${q}`)
      const sha = cur.ok && !Array.isArray(cur.data) ? cur.data.sha : undefined
      const r = await call('PUT', `/repos/${owner}/${repo}/contents/${enc(path)}`, { message, content: data.toString('base64'), ...(branch ? { branch } : {}), ...(sha ? { sha } : {}) })
      if (!r.ok) fail(r)
      return { commitSha: r.data.commit.sha, updated: !!sha }
    },

    /** عدة ملفات في commit واحد */
    async putFiles({ owner, repo, branch, files, message }) {
      const base = `/repos/${owner}/${repo}`
      let ref = await call('GET', `${base}/git/ref/heads/${branch}`)
      if (ref.status === 404 || ref.status === 409) {                      // مستودع فارغ: أول ملف عبر Contents API ينشئ الفرع
        const first = files[0]; await api.putFile({ owner, repo, path: first.path, data: first.data, message })
        files = files.slice(1); if (!files.length) return { commitSha: null, count: 1 }
        ref = await call('GET', `${base}/git/ref/heads/${branch}`)
      }
      if (!ref.ok) fail(ref)
      const parent = ref.data.object.sha
      const pc = await call('GET', `${base}/git/commits/${parent}`); if (!pc.ok) fail(pc)
      const baseTree = pc.data.tree.sha
      const tree = []; let i = 0
      const worker = async () => { while (i < files.length) { const f = files[i++]
        const b = await call('POST', `${base}/git/blobs`, { content: f.data.toString('base64'), encoding: 'base64' }); if (!b.ok) fail(b)
        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.data.sha }) } }
      await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker))
      tree.sort((a, b) => a.path.localeCompare(b.path))
      const t = await call('POST', `${base}/git/trees`, { base_tree: baseTree, tree }); if (!t.ok) fail(t)
      if (t.data.sha === baseTree) return { commitSha: parent, count: files.length, unchanged: true }
      const c = await call('POST', `${base}/git/commits`, { message, tree: t.data.sha, parents: [parent] }); if (!c.ok) fail(c)
      const u = await call('PATCH', `${base}/git/refs/heads/${branch}`, { sha: c.data.sha }); if (!u.ok) fail(u)
      return { commitSha: c.data.sha, count: files.length }
    },
  }
  return api
}
