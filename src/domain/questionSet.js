// 질문 세트 뽑기 (F-01). 난수는 주입받는다 — 같은 난수면 같은 세트.
import { AXES, PACKS, PER_AXIS } from './questions.js';

const fail = (code) => ({ ok: false, error: { code } });

function pick(list, n, rng) {
  const arr = [...list];
  for (let i = 0; i < n; i++) {
    const r = rng();
    if (!(typeof r === 'number' && r >= 0 && r < 1)) return null;
    const j = i + Math.floor(r * (arr.length - i));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, n);
}

export function drawSet(rng, { exclude = [], pack = 'friend' } = {}) {
  if (typeof rng !== 'function') return fail('INVALID_RNG');
  if (!Object.hasOwn(PACKS, pack)) return fail('INVALID_PACK');
  const POOL = PACKS[pack].questions;
  const skip = new Set(exclude);
  const chosen = [];
  for (const ax of AXES) {
    const all = POOL.filter((q) => q.axis === ax.id).map((q) => q.id);
    const fresh = all.filter((id) => !skip.has(id));
    const picked = fresh.length >= PER_AXIS
      ? pick(fresh, PER_AXIS, rng)
      : [...fresh, ...(pick(all.filter((id) => skip.has(id)), PER_AXIS - fresh.length, rng) || [null])];
    if (!picked || picked.includes(null)) return fail('INVALID_RNG');
    chosen.push(...picked);
  }
  const order = pick(chosen, chosen.length, rng);
  return order ? { ok: true, value: order } : fail('INVALID_RNG');
}
