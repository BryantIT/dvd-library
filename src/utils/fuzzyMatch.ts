function levenshteinDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(0));

  for (let i = 0; i < rows; i++) dp[i][0] = i;
  for (let j = 0; j < cols; j++) dp[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }

  return dp[rows - 1][cols - 1];
}

/**
 * Lower is better; null means "not a match at all". A substring match always
 * scores 0 (best) so exact/partial matches outrank fuzzy typo-tolerant ones.
 */
export function titleMatchScore(query: string, title: string): number | null {
  const q = query.trim().toLowerCase();
  const t = title.trim().toLowerCase();
  if (!q) return null;

  if (t.includes(q)) return 0;

  const wholeDistance = levenshteinDistance(q, t);
  const wholeThreshold = Math.max(2, Math.floor(q.length * 0.34));
  if (wholeDistance <= wholeThreshold) return wholeDistance;

  let bestWordDistance = Infinity;
  for (const word of t.split(/\s+/)) {
    const d = levenshteinDistance(q, word);
    if (d < bestWordDistance) bestWordDistance = d;
  }
  const wordThreshold = Math.max(1, Math.floor(q.length * 0.34));
  if (bestWordDistance <= wordThreshold) return bestWordDistance + 0.5;

  return null;
}
