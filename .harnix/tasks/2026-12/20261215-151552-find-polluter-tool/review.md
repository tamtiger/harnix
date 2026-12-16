# Thêm công cụ harnix tool find-polluter

- **ID:** 20261215-151552-find-polluter-tool
- **Mode:** full
- **Follow-up of:** 20261215-151535-scenario-dimensions-reference
- **Status:** completed/finishing
- **Created:** 2026-12-15 15:15:52 +07:00
- **Updated:** 2026-12-16 09:14:07 +07:00

**Verdict:** PASS — all acceptance criteria met or waived

## Summary

| Item | Progress | Details |
| --- | --- | --- |
| Acceptance criteria | 100% | 7/7 met or waived |
| Required checks | 100% | 6/6 passed |
| Residual risks | 3 | r-pair: medium, r-slow: low, r-falsepos: low |

## Goal

Cho agent tìm file test nào làm xuất hiện một file hay trạng thái thừa, bằng công cụ harnix tool find-polluter viết lại từ ý tưởng ak-debug/find-polluter.sh

## Relevant paths

- `AGENTS.md`
- `CHANGELOG.md`
- `README.md`
- `docs/HARNIX_PRD.md`
- `scripts/audit/catalog.mjs`
- `scripts/exercise-find-polluter.mjs`
- `scripts/smoke-tarball.mjs`
- `src/core/tools/find-polluter.ts`
- `src/core/tools/registry.ts`
- `src/skills/harnix-flaky-test`
- `src/utils/tool-process.ts`
- `test/unit/core/tools/find-polluter.test.ts`

## Artifacts

- [`prd.md`](./prd.md) — outcome, scope, acceptance criteria narrative.
- [`plan.md`](./plan.md) — implementation checklist and slices.

## Code impact

| File | Status | Changes |
| --- | --- | --- |
| `AGENTS.md` | modified | +1 / -1 |
| `CHANGELOG.md` | modified | +6 / -0 |
| `README.md` | modified | +2 / -2 |
| `docs/HARNIX_PRD.md` | modified | +1 / -1 |
| `package.json` | modified | +1 / -1 |
| `scripts/audit/catalog.mjs` | modified | +1 / -0 |
| `scripts/exercise-find-polluter.mjs` | added | - |
| `src/core/tools/find-polluter.ts` | added | - |
| `src/core/tools/int-option.ts` | added | - |
| `src/core/tools/registry.ts` | modified | +2 / -0 |
| `src/core/tools/with-server.ts` | modified | +1 / -14 |
| `src/skills/harnix-arch-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-bugfix-preserve/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-debug/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-exercise/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-flaky-test/SKILL.md` | modified | +2 / -1 |
| `src/skills/harnix-implement/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-migration-safety/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-plan/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-research/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-review/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-security-lens/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-sequential-thinking/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verification-gap/SKILL.md` | modified | +1 / -1 |
| `src/skills/harnix-verify/SKILL.md` | modified | +1 / -1 |
| `test/unit/core/tools/find-polluter.test.ts` | added | - |
| `test/unit/core/tools/int-option.test.ts` | added | - |

## Acceptance criteria

- [x] `ac-1` (met): harnix tool find-polluter xuất hiện trong danh sách của harnix tool (kind builtin, requires rỗng) với các tham số --check <đường-dẫn>, --timeout <giây, mặc định 300, tối đa 1800>, các file test là tham số vị trí và lệnh chạy sau --; harnix tool find-polluter --help in đúng các tham số đó
- [x] `ac-2` (met): Với ba file test a, b, c đưa theo thứ tự mà chỉ b tạo ra đường dẫn --check, kết quả JSON có ok false, exitCode 1, polluter là b, checked 2 và total 3, và file c không bao giờ được chạy
- [x] `ac-3` (met): Khi không file nào tạo ra đường dẫn --check, kết quả JSON có ok true, exitCode 0, polluter null và checked bằng total
- [x] `ac-4` (met): Khi đường dẫn --check đã tồn tại trước khi chạy, tool từ chối với ok false, reason already-exists và không chạy file test nào; tool không bao giờ xoá hay ghi đường dẫn đó
- [x] `ac-5` (met): Đường dẫn --check hoặc file test nằm ngoài thư mục làm việc (tuyệt đối, có .., hoặc symlink/junction thoát ra) bị từ chối bằng lỗi dùng sai kèm hint và không chạy tiến trình nào; quá 200 file test cũng bị từ chối
- [x] `ac-6` (met): Mỗi file được chạy bằng đúng lệnh sau -- cộng file đó làm đối số cuối, qua src/utils/tool-process.ts (không shell, có giới hạn thời gian), output được che secret và đường dẫn máy; một lần chạy quá --timeout được báo timedOut và dừng tool với ok false, không tính là polluter
- [x] `ac-7` (met): Bề mặt công khai đồng bộ: tool nằm trong registry, scripts/audit/catalog.mjs, scripts/smoke-tarball.mjs, README.md, AGENTS.md, docs/HARNIX_PRD.md và CHANGELOG.md; tham chiếu tới tool trong harnix-flaky-test; số công cụ nêu ở các tài liệu được cập nhật; các test hợp đồng (catalog-drift, cli-contract, docs, golden, architecture) xanh; version bump patch 2.46.6 (task đơn lẻ, sau 2.46.5 của task scenario-dimensions)

## Required checks

- [x] `check-suite` (full): Toàn bộ test của dự án phải xanh — pass (2026-12-16 09:13:51 +07:00)
- [x] `check-lint` (full): Lint của dự án phải xanh — pass (2026-12-16 09:10:59 +07:00)
- [x] `check-typecheck` (full): Kiểm kiểu TypeScript chỉ-đọc — pass (2026-12-16 09:10:29 +07:00)
- [x] `chk-polluter-tool` (focused): Tool find-polluter: kết quả, từ chối, giới hạn, đăng ký — pass (2026-12-16 09:09:58 +07:00)
- [x] `chk-gates` (focused): Test hợp đồng nhanh: catalog, CLI, docs, golden, kiến trúc, ngân sách token — pass (2026-12-16 09:10:22 +07:00)
- [x] `chk-exercise-polluter` (focused): Exercise chạy thật bản build trong repo tạm: tìm đúng polluter, không polluter, đã tồn tại, thoát cwd, quá timeout — pass (2026-12-16 09:10:05 +07:00)

## Decisions

- **d-source** — Nguồn ý tưởng: ak-debug/scripts/find-polluter.sh (đã đọc nguyên file, 63 dòng): chạy từng file test theo thứ tự và dừng ở file đầu tiên làm xuất hiện một đường dẫn. Chỉ lấy ý tưởng, viết lại bằng TypeScript; không chép bash, không gắn cứng npm test.
  - _Why:_ UPSTREAM_MAPPING: AgentKit là ý tưởng, không chép; Harnix chỉ có tool TypeScript chạy tiến trình qua tool-process.ts.
- **d-cli** — Cú pháp: harnix tool find-polluter --check <đường-dẫn> [--timeout <giây>] <file-test>... -- <exe> [args...]. Mỗi file chạy bằng <exe> args... <file>. Tìm tuyến tính theo thứ tự đưa vào, dừng ở file đầu tiên làm đường dẫn xuất hiện; polluter tìm thấy trả ok false exitCode 1, không thấy trả ok true.
  - _Why:_ Giống with-server và run-summary (executable cộng mảng đối số sau --); thứ tự do người gọi quyết định nên kết quả tái lập được.
- **d-readonly** — Tool không bao giờ xoá, tạo hay sửa đường dẫn --check và không dọn nó sau khi tìm thấy; chỉ đọc sự tồn tại (lstat). Việc test chạy ghi file là việc của lệnh người dùng đưa vào.
  - _Why:_ Ranh giới sản phẩm: tool chỉ đọc dưới thư mục làm việc (src/core/tools/safety.ts).
- **d-nonbisect** — Không làm bisect nhị phân và không tìm cặp test tương tác: chỉ tìm test đơn lẻ làm đường dẫn xuất hiện.
  - _Why:_ Bản gốc cũng tuyến tính; bisect cần chạy nhóm file một lệnh, vượt phạm vi và khó tái lập. Giới hạn này được ghi ở rủi ro dư.
- **d-version** — Task đơn lẻ (follow-up của scenario-dimensions-reference, không thuộc epic) bump patch một lần: 2.46.6, sau 2.46.5 của task scenario-dimensions. Làm sau task đó.
  - _Why:_ Chính sách phiên bản trong AGENTS.md: task standalone bump patch; epic chỉ từ 3 task trở lên (quyết định của người dùng 2026-12-15).
- **trace-door** — Cửa hai chiều: thêm một tool builtin và một dòng trong skill; một revert khôi phục hết, không đổi schema, dữ liệu hay hợp đồng đã công bố. Vẫn Full vì chạm bề mặt public (harnix tool, tài liệu, catalog).
  - _Why:_ Pass một-chiều của pre-ready-risk.
- **trace-loadbearing** — Điều kiện chịu tải: (1) runProcess trả exitCode không ném lỗi khi test fail (đã thấy with-server dùng result.exitCode; độ tin cậy cao); (2) resolveInsideCwd nhận đường dẫn chưa tồn tại (đã đọc safety.ts; cao); (3) lstat thấy đường dẫn do tiến trình con vừa tạo ngay sau khi nó thoát (cao, cùng máy); (4) junction trên Windows bị từ chối (trung bình, kiểm bằng test ở slice 1 và exercise).
  - _Why:_ Pass hai của pre-ready-risk; điều kiện trung bình đã có test.

## Residual risks

- **r-pair** (medium) — Premortem: ô nhiễm chỉ xuất hiện khi hai test chạy liền nhau (A tạo trạng thái, B mới ghi file) nên quét từng file riêng không thấy polluter và tool báo ok true gây tin sai. Tripwire: agent kết luận không có polluter nhưng suite đầy đủ vẫn tạo đường dẫn. Mitigation: kết quả ghi rõ chỉ kiểm từng file riêng lẻ; reference harnix-flaky-test nói thứ tự và cặp phải thử tay. Stop condition: gặp lặp lại thì mở task riêng cho chế độ tích luỹ.
- **r-slow** (low) — Premortem: tối đa 200 file x 300 s làm tool chạy hàng giờ. Tripwire: một lần chạy vượt 30 phút. Mitigation: --timeout mỗi file, tối đa 200 file, tổng thời gian tool giới hạn 30 phút (timeoutMs của định nghĩa tool như with-server) và báo số file đã kiểm. Stop condition: quá hạn thì dừng, báo checked/total, không tính là polluter.
- **r-falsepos** (low) — Premortem: đường dẫn xuất hiện do tiến trình nền khác (watcher, IDE) chứ không do file test, nên polluter sai. Tripwire: chạy lại cùng file riêng lẻ không tái hiện. Mitigation: kết quả nêu lệnh chạy lại một file; hướng dẫn chạy lại để xác nhận. Stop condition: không có, chỉ là cảnh báo.

## Evidence

- `chk-polluter-tool` — pass (2026-12-16 09:09:58 +07:00): pnpm exec vitest run test/unit/core/tools/find-polluter.test.ts test/unit/core/tools/registry.test.ts — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-gates` — pass (2026-12-16 09:10:22 +07:00): pnpm test:gates — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `chk-exercise-polluter` — pass (2026-12-16 09:10:05 +07:00): node scripts/exercise-find-polluter.mjs — exit 0 _(2 earlier reruns not shown; see task.json for full history)_
- `check-suite` — pass (2026-12-16 09:13:51 +07:00): pnpm test — exit 0 _(4 earlier reruns not shown; see task.json for full history)_
- `check-lint` — pass (2026-12-16 09:10:59 +07:00): pnpm lint — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
- `check-typecheck` — pass (2026-12-16 09:10:29 +07:00): pnpm typecheck — exit 0 _(1 earlier rerun not shown; see task.json for full history)_
