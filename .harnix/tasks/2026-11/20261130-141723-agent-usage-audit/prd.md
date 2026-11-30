# PRD: Audit đo cách agent dùng Harnix (v2.41.1)

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
`scripts/audit-skill-usage.mjs` (v2.41.0) chỉ đếm việc nạp skill và reference. Khảo sát 40 phiên mỗi agent (ngày 2026-11-30, chi tiết ở `design.md`) cho thấy:
- Mẫu số sai: "30/40 phiên không nạp skill" tính cả phiên ở repo không dùng Harnix (chỉ khoảng một nửa số phiên có chạy `harnix`).
- Cỡ mẫu 12 đã dẫn tới kết luận sai về Kiro (0 lần nạp skill) mà 40 phiên bác bỏ (35 lần).
- Chưa đo được: tỷ lệ lệnh `harnix` lỗi (87/1349 ở Claude, nhiều nhất là tổ hợp cờ sai), hướng dẫn lỗi thời (Kiro còn dùng `--audit-ready`, `roadmap`, skill không tồn tại), điều hướng mã (Kiro 7 lần `repo-map` so với 818 lệnh grep-kiểu), chi phí token, và việc agent có làm theo advisory.
Mục tiêu: một công cụ đo chỉ đọc, cục bộ, tổng hợp được theo thời gian, để người bảo trì Harnix có số liệu quyết định cải tiến. Việc cải tiến thực tế nằm ở task riêng `20261130-141734-audit-driven-improvements`.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Đổi tên `scripts/audit-skill-usage.mjs` thành `scripts/audit-agent-usage.mjs`, tên cũ còn một bản chuyển tiếp mỏng; tách adapter vào `scripts/audit/adapters/`.
  - Danh mục tính năng `scripts/audit/catalog.mjs` và test chống lệch với `WORKFLOW_ACTIONS`, `src/skills/*`, reference và lệnh công khai.
  - Các nhóm chỉ số: tuân thủ quy trình, dùng CLI (lỗi, lỗi thời, `--brief`/`--inspect`), điều hướng mã, nạp skill theo điều kiện MUST, token, theo dõi advisory.
  - Tổng hợp: `--since`, `--repo-only`, `--compare`, `--format json|markdown`.
  - Tài liệu `docs/AGENT_USAGE_AUDIT.md`, đồng bộ AGENTS.md, README.md, test/README.md, CHANGELOG, phiên bản 2.41.1.
- **Out-of-Scope (Non-Goals)**:
  - Không thêm lệnh `harnix` công khai, không đụng `src/` (người dùng chọn giữ là script, 2026-11-30).
  - Không sửa hint, doctor, skill hay khối luôn nạp: thuộc task `audit-driven-improvements`.
  - Không hỗ trợ OpenCode (SQLite) và Cursor (không có transcript đọc được); Codex vẫn `unverified` cho tới khi có phiên thật.
  - Không telemetry, không mạng, không ghi file lịch sử: `--compare` chỉ đọc một file do người dùng chỉ định.
  - Không nâng trần token hay chạm `harnix update --global` trên home thật.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Mỗi agent (claude, antigravity, kiro, codex) có adapter riêng trong scripts/audit/adapters, cùng dạng sự kiện gồm lệnh, sửa file, kết quả công cụ và thứ tự; script đổi tên thành scripts/audit-agent-usage.mjs, tên cũ còn như lời chuyển tiếp; đầu ra một dòng JSON có schemaVersion, sampleSize và confidence.
- **ac-2**: Danh mục tính năng scripts/audit/catalog.mjs phủ mọi action của WORKFLOW_ACTIONS, mọi skill, reference và lệnh công khai kèm mức đo Đ/R/M/K; một test lỗi khi thêm cờ, skill hay reference mà quên danh mục.
- **ac-3**: Chỉ số tuân thủ và dùng CLI: lọc phiên theo repo có .harnix/config.yaml, tỷ lệ sửa code có preflight, có task, có review, tỷ lệ lệnh harnix lỗi theo loại lỗi từ danh sách đóng, lệnh/skill/cờ lỗi thời, dùng --brief và --inspect.
- **ac-4**: Chỉ số điều hướng và skill: repo-map so với grep kiểu symbol, đọc lại cùng file, nạp reference MUST đúng điều kiện kích hoạt, nạp skill trước hay sau khi sửa, token từ kết quả công cụ, theo dõi advisory ghi rõ là heuristic.
- **ac-5**: Tổng hợp: --since, --repo-only, --compare <file> (chỉ đọc, script không ghi file), --format json|markdown; mọi tỷ lệ kèm mẫu số.
- **ac-6**: Riêng tư: đầu ra không chứa đường dẫn, cwd, nội dung lệnh hay thông điệp thô; thông điệp lỗi ánh xạ về mã loại lỗi, không khớp là other; test đầu vào có secret giả khẳng định đầu ra sạch.
- **ac-7**: Tài liệu docs/AGENT_USAGE_AUDIT.md với quy tắc từ số liệu đến cải tiến, AGENTS.md, README.md, test/README.md đồng bộ; phiên bản gói 2.41.1 và CHANGELOG.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Chỉ đọc: script không ghi file, không mạng, không spawn tiến trình; chỉ dùng `node:fs`, `node:os`, `node:path`.
- Quyền riêng tư (người dùng đã cho phép đọc `cwd` để kiểm tra `.harnix/config.yaml` và đọc kết quả công cụ, 2026-11-30): cwd và kết quả công cụ chỉ dùng để phân loại tại chỗ, không bao giờ vào đầu ra; không giữ chuỗi thô; thông điệp lỗi chỉ ánh xạ về mã loại trong danh sách đóng.
- Adapter bỏ qua dòng lạ và đếm `unparsedLines`, không bao giờ ném lỗi vì một dòng hỏng; có trần số file và trần dung lượng mỗi file.
- Mỗi tỷ lệ kèm `denominator`, `sampleSize` và `confidence` thấp khi mẫu nhỏ hoặc agent không có kết quả công cụ để đọc.
- Test dùng home giả dùng một lần, không đụng home thật; mỗi file test không quá 400 dòng; `scripts/` theo Prettier và ESLint của repo (`printWidth` 120).
- Văn bản có dấu `\` (regex, `\n`) chỉ sửa bằng Edit hoặc Write, không dùng script node.
- Mọi thay đổi tuân thủ AGENTS.md và các guide trong .harnix/spec/guides/.

## 5. Assumptions (Giả định)
| Giả định | Trạng thái | Tác động nếu sai |
|---|---|---|
| Claude: mỗi dòng có `cwd`, và `tool_result` ghép với `tool_use` theo `tool_use_id` | validated (khảo sát 2026-11-30) | Mất chỉ số lỗi và lọc repo cho Claude |
| Kiro: `tool_result` ghép 1:1 với `tool_call` (5952/5952) và có khóa cwd trong khoảng 1927 dòng | validated (đếm kiểu payload) | Mất chỉ số lỗi cho Kiro |
| Antigravity: kết quả công cụ nằm trong dòng `GENERIC/MODEL` (trường `content`), không có khóa cwd, nhưng có số token thật (`input_tokens`, `output_tokens`) và loại `ERROR_MESSAGE` | validated phần cấu trúc, assumed phần ghép kết quả với lệnh | Chỉ số lỗi của Antigravity có `confidence: low`; lọc repo dùng đường dẫn file sửa đi ngược lên tìm `.harnix/config.yaml` |
| Codex có rollout `~/.codex/sessions/YYYY/MM/DD` | unknown (0 phiên trên máy) | Adapter giữ `unverified` |
| Thông điệp lỗi của `harnix` là chuỗi cố định, đủ để ánh xạ vào danh sách đóng | assumed (87 lỗi quan sát thuộc khoảng 12 nhóm) | Lỗi lạ rơi vào `other`; ngưỡng đo vẫn đúng |
| Tên `harnix audit` đã dùng cho lệnh kiểm task | validated (`src/commands/audit.ts`) | Phải tránh trùng tên |
| Một người dùng, một máy | validated | Số liệu không suy ra cho mọi người dùng Harnix; tài liệu phải nói rõ |
