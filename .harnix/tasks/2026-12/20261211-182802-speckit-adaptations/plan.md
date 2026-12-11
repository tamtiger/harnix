# Implementation Plan: Tiếp thu Spec Kit: clarify taxonomy, quy tắc slice và cổng go/stop

## Execution Slices

### Slice 1: RED, test pin nội dung (ac-1, ac-2, ac-3)
- [x] [chk-speckit-refs] Viết `test/workflow/speckit-adaptations.test.ts` (dùng đọc file skill qua helper hiện có của `skill-reference-audit.test.ts`): kiểm `grilling.md` chứa taxonomy Clear/Partial/Missing, trần 5 câu và thứ tự ưu tiên; `plan-critique.md` chứa quy tắc slice (đường dẫn file, kiểm thử độc lập, `[P]`, hợp đồng một chủ sở hữu); `harnix-research/SKILL.md` chứa verdict go/clarify/stop. Chạy thấy đỏ.

### Slice 2: GREEN, `grilling.md` (ac-1)
- [x] [chk-speckit-refs] Thêm mục "Ambiguity scan" vào `src/skills/harnix-plan/references/grilling.md`: 10 nhóm (phạm vi, miền/dữ liệu, luồng, phi chức năng, tích hợp, edge case, ràng buộc, thuật ngữ, tín hiệu hoàn thành, placeholder), mỗi nhóm Clear/Partial/Missing; chỉ hỏi khi câu trả lời đổi kiến trúc, dữ liệu, test hoặc vận hành; tối đa 5 câu, xếp theo phạm vi > bảo mật > UX > kỹ thuật; câu hỏi đầy đủ kèm một câu "vì sao quan trọng"; chọn đúng mặc định hợp lý và ghi thành `assumed` thay vì hỏi khi không đổi phạm vi. Câu trả lời ghi bằng `--add-decision`, không thêm mục vào `prd.md`.

### Slice 3: GREEN, `plan-critique.md` (ac-2)
- [x] [chk-speckit-refs] Thêm vào `src/skills/harnix-plan/references/plan-critique.md`: mỗi slice nêu file chạm tới, một kiểm thử độc lập và điểm checkpoint; `[P]` chỉ khi khác file và không phụ thuộc slice chưa xong; slice cùng file chạy tuần tự; hợp đồng ngoài (CLI, hook, giao thức) có một chủ sở hữu, bên dùng ghim phiên bản, có test âm (đầu vào sai, lặp, thứ tự, hết hạn).

### Slice 4: GREEN, `harnix-research` (ac-3)
- [x] [chk-speckit-refs] Thêm vào `src/skills/harnix-research/SKILL.md` (hoặc reference mới nếu SKILL vượt trần): verdict `go`, `clarify` hoặc `stop` (dừng là kết quả thành công), chi phí của việc không làm, nghiên cứu phải phản biện ý tưởng, giả định không có nguồn không phải sự thật.

### Slice 5: Đồng bộ, phát hành và cổng (ac-4)
- [x] [chk-gates] Nếu thêm reference mới thì thêm dòng pointer, `scripts/audit/catalog.mjs`; cập nhật dòng phiên bản trong SKILL.md bị đổi; `pnpm version:sync <patch> --summary ... --kind changed`; CHANGELOG; ghi quyết định adopt/adapt/reject vào `docs/HARNESS_RESEARCH.md` và `docs/UPSTREAM_MAPPING.md`; rà README/AGENTS.md; chạy `pnpm format`, `pnpm lint`, `pnpm typecheck`.
- [x] [check-suite] Chạy `pnpm run test` toàn bộ.

## Patterns to Mirror
- `src/skills/harnix-plan/references/ready-review.md` và `pre-ready-risk.md`: văn phong ngắn, gạch đầu dòng, được `reasoning-references.test.ts` ghim.
- `test/workflow/reasoning-references.test.ts`: cách test pin nội dung reference.

## NOT Building
- Không thêm lệnh, cờ, advisory hay mã CLI; không thêm lại `analyze`/`audit-ready` (đã gỡ ở 2.0.0).
- Không tiếp thu extensions, presets, bundles, catalogs, workflow overlays, integration ngoài 6 nền tảng, MCP, đổi template (vi phạm ranh giới AGENTS.md).
- Không thêm mục `## Clarifications` vào `prd.md` (lan sang `scaffold-docs` và golden).
- Không bỏ test-first (Spec Kit coi test là tùy chọn, trái quy tắc 4 của Harnix).
- Không nâng trần token; không đổi tên hay xóa nội dung hiện có của skill.
- Không bắt buộc subagent thực thi (Spec Kit giao việc cài đặt cho sub-agent; Harnix chỉ giao thu thập).

## Guardrails & Invariants
- Tương thích ngược 100%; `harnix-plan/SKILL.md` đang 1698/1700 và `epic.md` 1200/1200, nên không thêm gì vào hai file này.
- Mọi file đổi phải còn trong trần token (`token-budgets.json`) và qua `skill-reference-audit`, `skill-routing`, `catalog-drift`.
- Không dùng `\` trong chuỗi script; chỉ sửa bằng Edit/Write.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3 | chk-speckit-refs | `pnpm vitest run test/workflow/speckit-adaptations.test.ts` | focused |
| ac-4 | chk-gates | `pnpm test:gates` | focused |
| ac-1, ac-2, ac-3, ac-4 | check-suite | `pnpm run test` | full |
