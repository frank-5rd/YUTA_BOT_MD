// يقيس حدود السيرفر الفعلية (ذاكرة الحاوية + المعالجات) ويحسب ميزانية كل عملية، فيعمل البوت بكفاءة على 256MB كما على 8GB.
import fs from 'fs'
import os from 'os'

const readNum = (f) => { try { const v = fs.readFileSync(f, 'utf8').trim(); return v === 'max' ? Infinity : Number(v) } catch { return null } }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

/** حد ذاكرة الحاوية بالميغابايت (cgroup v2 ثم v1 ثم ذاكرة الجهاز) */
export function memLimitMB() {
  const total = os.totalmem()
  const lim = [readNum('/sys/fs/cgroup/memory.max'), readNum('/sys/fs/cgroup/memory/memory.limit_in_bytes')].find((v) => v && isFinite(v) && v < 2 ** 50)
  return Math.floor((lim ? Math.min(lim, total) : total) / 1048576)
}
export const cpuCount = () => (os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1

/** ميزانيات العمليات. المتغيرات في .env تتقدم: MAIN_HEAP_MB, MAX_RSS_MB */
export function budgets(limitMB = memLimitMB(), env = process.env) {
  const L = limitMB
  return {
    limitMB: L, cpus: cpuCount(), small: L <= 640,
    mainHeap: Number(env.MAIN_HEAP_MB) || clamp(Math.floor(L * 0.5), 96, 1536),     // تحت حد الحاوية بهامش للعمليات الأخرى وbuffers
    tgHeap: clamp(Math.floor(L * 0.07), 32, 128),
    webHeap: clamp(Math.floor(L * 0.07), 32, 128),
    restartRssMB: Number(env.MAX_RSS_MB) || Math.floor(L * 0.7),                     // حارس إعادة التشغيل النظيفة للعملية الرئيسية
    tgDelayMs: L <= 640 ? 120_000 : 45_000,                                          // تيليجرام احتياطي: يبدأ متأخراً بعد استقرار واتساب
  }
}
export const describeBudget = (b = budgets()) => `ذاكرة ${b.limitMB}MB · ${b.cpus} معالج · heap رئيسي ${b.mainHeap}MB · إعادة تشغيل عند ${b.restartRssMB}MB`
