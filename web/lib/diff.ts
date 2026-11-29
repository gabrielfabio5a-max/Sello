import DiffMatchPatch from "diff-match-patch";

export type DiffOp = -1 | 0 | 1;

export type DiffPart = {
  op: DiffOp;
  text: string;
};

export type DiffResult = {
  similarity: number;
  changes: number;
  addedChars: number;
  removedChars: number;
  parts: DiffPart[];
};

export function computeDiff(base: string, suspect: string): DiffResult {
  if (base === suspect) {
    return {
      similarity: 1,
      changes: 0,
      addedChars: 0,
      removedChars: 0,
      parts: [{ op: 0, text: base }],
    };
  }

  const dmp = new DiffMatchPatch();
  dmp.Diff_Timeout = 2;
  const diffs = dmp.diff_main(base, suspect);
  dmp.diff_cleanupSemantic(diffs);

  const longest = Math.max(base.length, suspect.length, 1);
  const levenshtein = dmp.diff_levenshtein(diffs);
  const similarity = Math.max(0, 1 - levenshtein / longest);

  let changes = 0;
  let addedChars = 0;
  let removedChars = 0;
  let previousChanged = false;

  for (const [op, text] of diffs) {
    const changed = op !== 0;
    if (changed && !previousChanged) changes++;
    previousChanged = changed;
    if (op === 1) addedChars += text.length;
    if (op === -1) removedChars += text.length;
  }

  return {
    similarity,
    changes,
    addedChars,
    removedChars,
    parts: diffs.map(([op, text]) => ({ op: op as DiffOp, text })),
  };
}