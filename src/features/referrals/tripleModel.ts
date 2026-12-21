import type { TripleModelProgress } from "@/api/referrals";

export function tripleModelFillCount(progress: TripleModelProgress | undefined) {
  if (!progress) return { filled: 0, total: 13 };
  const directs = progress.directs.slice(0, 3);
  const filled = (progress.self_qualified ? 1 : 0)
    + directs.filter(branch => branch.qualified).length
    + directs.reduce((sum, branch) => sum + branch.second_level.filter(Boolean).length, 0);
  return { filled, total: 13 };
}
