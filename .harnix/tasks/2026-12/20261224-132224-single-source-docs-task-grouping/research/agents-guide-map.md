# Đối chiếu `AGENTS.md` cũ và mới

Bản cũ có 135 dòng luật: 114 dòng giữ nguyên từng chữ, 21 dòng dưới đây đổi. Phần chuyển đi giữ nguyên văn, trừ ba chỗ đã cũ được sửa cho đúng mã: `TaskRecordV2` ở mục Epics và hai câu nói `--init-epic` chỉ in `notice:`.

| Dòng cũ | Mở đầu | Nơi chứa mới |
| --- | --- | --- |
| 30 | - Packaged tools (user decision, 2026-12-11, a limited relaxation of t… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Packaged tools; câu tóm tắt ở lại |
| 50 | - Directory layout: hidden workflow logic lives in `src/core/workflow/… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Directory layout; câu tóm tắt ở lại |
| 53 | - Syntax-tree symbols (from 2.44.0): `src/core/repo-map/tree-sitter/`… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Syntax-tree symbols; câu tóm tắt ở lại |
| 55 | - Normalize project paths to repository-relative POSIX form and global… | giữ tại chỗ, chỉ bỏ mốc phiên bản |
| 70 | Engineering guidance selected for this project lives in `.harnix/spec/… | giữ tại chỗ, chỉ bỏ mốc phiên bản |
| 71 | Use `harnix repo-map --query <text> [--format <json/compact/outline>]… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Repository map; câu tóm tắt ở lại |
| 87 | Create new tasks as TaskRecord schema v3 (breaking change D1/D11; v1/v… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Task record and digest; câu tóm tắt ở lại |
| 102 | - Bố cục lưu trữ (từ 2.23.0-dev.1): task và epic mới nằm ở `.harnix/ta… | giữ tại chỗ, chỉ bỏ mốc phiên bản |
| 103 | - Optional `epicId` on TaskRecordV2 groups related tasks under one epi… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Epics; câu tóm tắt ở lại |
| 105 | - Exercise runtime (từ 2.38.0-dev.1): `workflow --transition ready/rea… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Skill source and exercise runtime; câu tóm tắt ở lại |
| 106 | - Advisory độ tin của bằng chứng (từ 2.50.0-dev.1, chỉ thông tin ở `re… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Skill source and exercise runtime; câu tóm tắt ở lại |
| 107 | - Skill content scan (từ 2.39.0): `harnix doctor` cảnh báo `skill-susp… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Skill content scan; câu tóm tắt ở lại |
| 108 | - Hidden `workflow --transition` and `--evidence` are bounded partial… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Workflow transports; câu tóm tắt ở lại |
| 109 | - Project `AGENTS.md` (from 2.47.0-dev.1, `src/core/managed/agents-blo… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Project AGENTS.md block; câu tóm tắt ở lại |
| 113 | - Claude Code uses `~/.claude/skills/harnix-*`, a marker block in `~/.… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Claude Code adapter; câu tóm tắt ở lại |
| 117 | - The hidden `harnix context` command must be a fast, no-write/no-netw… | giữ tại chỗ, chỉ bỏ mốc phiên bản |
| 121 | `harnix workflow --finish` captures learning automatically from the fi… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Project learning; câu tóm tắt ở lại |
| 157 | Agent usage audit (từ 2.41.1, `docs/AGENT_USAGE_AUDIT.md`; từ 2.44.4 c… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Agent usage audit; câu tóm tắt ở lại |
| 159 | `pnpm release:check` (`scripts/release-check.mjs`) runs the acceptance… | giữ tại chỗ, chỉ bỏ mốc phiên bản |
| 165 | Prettier (`printWidth` 120, `endOfLine: auto`) formats `src`, `test`,… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Lint exemptions; câu tóm tắt ở lại |
| 171 | `pnpm test:gates` runs the contract tests (test-structure, cli-contrac… | nguyên văn ở `docs/MAINTAINER_REFERENCE.md`, mục Test gates; câu tóm tắt ở lại |
