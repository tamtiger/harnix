# Implementation Plan: Sửa các điểm yếu từ audit

## Execution Slices

### Slice 1: Hook nhắc khi skill bị cắt bằng pipe (ac-1)
- [x] [chk-hook] RED rồi GREEN trong `test/unit/commands/pretool-hint.test.ts` và `src/commands/pretool-hint.ts`: lệnh Bash khớp `harnix skill ... | head|tail|sed` trả một dòng nhắc tĩnh (dùng `--raw` không pipe, kết thúc bằng `-- end of skill --`); lệnh khác, `harnix skill` không pipe và `harnix skill ... | wc` vẫn im lặng. Không thêm trạng thái, không chạy repo-map. Cập nhật bản ghi hook trong `AGENTS.md` và `docs/HARNIX_WORKFLOW.md`.

### Slice 2: pre-ready-risk trong reviewChecklist (ac-2)
- [x] [chk-checklist] RED rồi GREEN trong `test/unit/core/workflow/ready-review.test.ts` và `src/core/workflow/ready-review.ts`: thêm một dòng cho task Full nhắc `harnix skill harnix-plan --reference pre-ready-risk`; cập nhật các số "13 mục" ở AGENTS.md, tài liệu workflow và golden `test/workflow/behavior-snapshot.golden.json` chỉ cho đúng chuỗi mới (`HARNIX_UPDATE_GOLDEN=1`).

### Slice 3: Mẫu số triggers (ac-3)
- [x] [chk-audit] RED rồi GREEN trong `test/workflow/audit/metrics-accuracy.test.ts` và `scripts/audit/metrics/`: `triggers.pre-ready-risk` chỉ đếm lần `ready --reviewed` của task Full (đọc từ lệnh `--mode full` hoặc `--init-epic --mode full` trong cùng session); cập nhật `docs/AGENT_USAGE_AUDIT.md`.

### Slice 4: --correlate (ac-4)
- [x] [chk-audit] RED rồi GREEN: cờ `--correlate` trong `scripts/audit/run.mjs` và `report.mjs` in, mỗi reference MUST (`ready-review`, `pre-ready-risk`, `brownfield`, `evidence`, `delegation`), hai nhóm `loaded` và `notLoaded` với `sessions`, `failures`, `replanSaves`, `finishes`, `repeatedReads`; chỉ là số đếm; thêm cờ vào `scripts/audit/catalog.mjs` (test `catalog-drift`) và test `privacy.test.ts` phải vẫn xanh.

### Slice 5: Tách lỗi other (ac-5)
- [x] [chk-audit] RED rồi GREEN: thêm loại đóng cho lỗi hiện rơi vào `other` (nhận diện theo thông điệp lỗi chung của CLI, chỉ giữ tên loại), kiểm trên fixture mới rằng `other` dưới 15% số lệnh lỗi; không giữ thông điệp hay lệnh.

### Slice 6: Đồng bộ, phát hành và cổng (ac-6)
- [x] [chk-gates] `pnpm version:sync <patch> --summary ... --kind changed`, CHANGELOG, rà README/AGENTS.md/PRD/workflow docs, `pnpm selfhost:sync` nếu template workflow đổi, `pnpm format`, `pnpm lint`, `pnpm typecheck`.
- [x] [check-suite] Chạy `pnpm run test` toàn bộ.

## Patterns to Mirror
- `src/commands/pretool-hint.ts` và `test/unit/commands/pretool-hint.test.ts`: hint tĩnh, không chặn, im lặng ngoài khớp.
- `scripts/audit/metrics/` và `test/workflow/audit/metrics.test.ts`: cách thêm chỉ số, cộng dồn chỉ số đếm.

## NOT Building
- Không đổi nội dung `harnix-plan/SKILL.md` (1698/1700 token) và không nâng trần token.
- Không thêm lệnh public, không lưu dấu vết review vào TaskRecord (phương án "notice ở `--finish` khi thiếu review" cần quyết định sản phẩm riêng, hoãn).
- Không đụng khối chỉ dẫn luôn nạp cho nền tảng không có hook (mẫu còn nhỏ, hoãn).
- Không thêm API ghi file, tiến trình hay mạng vào audit.
- Không mở rộng hint tìm kiếm (đã bác theo audit trước).

## Guardrails & Invariants
- Hook không chặn, không trạng thái, không chạy repo-map, im lặng ngoài dự án đã khởi tạo.
- Golden chỉ chạy `HARNIX_UPDATE_GOLDEN=1` cho đúng chuỗi mới.
- Task này làm sau `speckit-adaptations` (cùng sửa CHANGELOG và version), nên bump patch tiếp theo.

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1 | chk-hook | `pnpm vitest run test/unit/commands/pretool-hint.test.ts` | focused |
| ac-2 | chk-checklist | `pnpm vitest run test/unit/core/workflow/ready-review.test.ts` | focused |
| ac-3, ac-4, ac-5 | chk-audit | `pnpm vitest run test/workflow/audit` | focused |
| ac-6 | chk-gates | `pnpm test:gates` | focused |
| ac-1..ac-6 | check-suite | `pnpm run test` | full |
