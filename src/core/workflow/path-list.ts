/** A comma inside a brace group belongs to the glob (`src/{a,b}.ts`); one outside means two paths were joined. */
function joinsPaths(value: string): boolean {
  let depth = 0;
  for (const character of value) {
    if (character === "{") depth += 1;
    else if (character === "}") depth = Math.max(0, depth - 1);
    else if (character === "," && depth === 0) return true;
  }
  return false;
}

/** Refuses a comma-joined value: stored as is, it would be one path that does not exist. */
export function assertSinglePaths(flag: "--relevant-path" | "--relevant-spec", values: readonly string[]): void {
  const joined = values.find(joinsPaths);
  if (joined !== undefined)
    throw new Error(
      `${flag} takes one path, not a comma-joined list: ${joined}\nGợi ý: lặp cờ cho từng đường dẫn: harnix workflow --set-paths ${flag} <path> ${flag} <path>.`,
    );
}
