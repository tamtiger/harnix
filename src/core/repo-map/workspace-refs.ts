import { assertRefsOptions, findRepoMapReferences, type RepoMapSymbolReferenceV1 } from "./refs.js";
import { readWorkspaceMembers, type WorkspaceMemberResultSummary } from "./workspace.js";

export interface WorkspaceRefsResult {
  scope: "workspace";
  symbol: string;
  members: WorkspaceMemberResultSummary[];
  results: (RepoMapSymbolReferenceV1 & { project: string })[];
  truncated: boolean;
}

/** `--refs` over every project of the workspace: members in discovery order, at most `limit` references in all. */
export async function findWorkspaceReferences(options: {
  root: string;
  symbol: string;
  limit: number;
}): Promise<WorkspaceRefsResult> {
  const { limit, root } = options;
  const symbol = options.symbol.trim();
  assertRefsOptions({ limit, symbol });
  const { ready, summaries } = await readWorkspaceMembers(root);
  const results: WorkspaceRefsResult["results"] = [];
  let truncated = false;
  for (const { map, member, source } of ready) {
    const scanRoot = source === "member" ? member.path : root;
    const found = await findRepoMapReferences(map, { limit, root: scanRoot, symbol });
    truncated ||= found.truncated;
    for (const reference of found.references) {
      const path = source === "member" ? `${member.name}/${reference.path}` : reference.path;
      results.push({ ...reference, path, project: member.name });
    }
  }
  return {
    members: summaries,
    results: results.slice(0, limit),
    scope: "workspace",
    symbol,
    truncated: truncated || results.length > limit,
  };
}
