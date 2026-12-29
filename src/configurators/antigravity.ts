import type { DesiredGlobalManagedFile } from "src/core/global/managed-files.js";
import { globalSkillDesiredFiles, HARNIX_GLOBAL_ACTIVATION_DOCUMENT } from "src/templates/harnix/global-surface.js";

export const ANTIGRAVITY_GLOBAL_CONTEXT_HOOK_COMMAND = "harnix context --platform antigravity";

/** The official plugin marker schema accepts this namespaced name and no extra fields. */
export const ANTIGRAVITY_GLOBAL_PLUGIN_MANIFEST = { name: "harnix" } as const;

export const ANTIGRAVITY_GLOBAL_CONTEXT_HOOK = {
  "harnix-context": {
    PreInvocation: [
      {
        type: "command",
        command: ANTIGRAVITY_GLOBAL_CONTEXT_HOOK_COMMAND,
        timeout: 5,
      },
    ],
    // Output is ignored here: the hook only marks a symbol search for the next PreInvocation to mention.
    PostToolUse: [
      {
        matcher: "^(run_command|grep_search)$",
        hooks: [{ type: "command", command: ANTIGRAVITY_GLOBAL_CONTEXT_HOOK_COMMAND, timeout: 5 }],
      },
    ],
  },
} as const;

export const ANTIGRAVITY_GLOBAL_RULE = HARNIX_GLOBAL_ACTIVATION_DOCUMENT;

/**
 * Pure plugin plan shared unchanged by the Desktop and CLI plugin roots. The
 * user-global lifecycle supplies the verified root and performs reconciliation.
 */
export function antigravityGlobalPluginDesiredFiles(): DesiredGlobalManagedFile[] {
  return [
    {
      path: "plugin.json",
      sourceId: "antigravity-plugin-manifest",
      kind: "file",
      content: JSON.stringify(ANTIGRAVITY_GLOBAL_PLUGIN_MANIFEST, null, 2) + "\n",
    },
    ...globalSkillDesiredFiles("antigravity-skill"),
    {
      path: "rules/AGENTS.md",
      sourceId: "antigravity-global-rule",
      kind: "file",
      content: ANTIGRAVITY_GLOBAL_RULE,
    },
    {
      path: "hooks.json",
      sourceId: "antigravity-context-hook",
      kind: "file",
      content: JSON.stringify(ANTIGRAVITY_GLOBAL_CONTEXT_HOOK, null, 2) + "\n",
    },
  ];
}
