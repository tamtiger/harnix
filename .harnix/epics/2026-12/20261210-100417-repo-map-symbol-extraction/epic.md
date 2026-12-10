# Epic: Nâng cấp trích xuất symbol của repo-map

Code Map chính xác hơn mà không phình ngữ cảnh: sửa regex C# (đo thử trên thư mục dự án cá nhân: method C# 18,5% lên 92,7%, type 86,4% lên 100%), rồi thêm lớp web-tree-sitter với grammar C# và Rust (hai ngôn ngữ regex kém nhất) làm hạ tầng cho ngôn ngữ về sau, regex giữ làm dự phòng. Không thêm config, skill, cờ CLI hay trần token mới; mỗi member ghi số đo benchmark vào evidence.

- **Cập nhật:** 2026-12-10 10:52:48 +07:00

## Non-goals

- Không thêm Token Budget Manager, Smart Model Router hay lớp cache ngữ cảnh mới: repo-map đã có cache và kiểm tra độ tươi, delegation đã có; prompt caching để provider xử lý.
- Không thêm database, daemon, bộ định tuyến AI riêng, config, skill hay cờ CLI mới chỉ để tiết kiệm token; ưu tiên logic TypeScript xác định.
- Không nén đầu ra của lệnh ngoài Harnix (grep, build, test): cần hook sau công cụ và có thể che lỗi; phía Harnix đã gọn (briefWrites 95 đến 97%, inspectShare 1 đến 4%).
- Không đổi định dạng cache, extractorVersion, trích import hay tên symbol trong bản ghi cache.
- Không đổi hành vi TS/JS, Java, Python, Go, Markdown ở member regex C#; TypeScript, Python, JavaScript, tsx giữ regex ở member tree-sitter vì đã đạt 90 đến 99%.

## Next task

Không còn task nào chưa hoàn tất.

## Members (3 tasks)

| # | Task ID | Title | Mode | Status |
|---|---------|-------|------|--------|
| 1 | `20261210-100418-repo-map-csharp-regex-fix` | Sửa regex trích xuất symbol C# | `full` | `completed` |
| 2 | `20261210-100419-repo-map-tree-sitter-layer` | Thêm lớp web-tree-sitter cho C# và Rust | `full` | `completed` |
| 3 | `20261210-131713-repo-map-agent-adoption` | Đo và tăng mức dùng repo-map của agent | `full` | `completed` |

## Task Overview & Scope

### 1. `20261210-100418-repo-map-csharp-regex-fix` — Sửa regex trích xuất symbol C#

- **Trạng thái:** `completed`
- **Mục tiêu:** Sửa regex trích xuất symbol C#
- **Tiêu chí nghiệm thu:** 7 tiêu chí

### 2. `20261210-100419-repo-map-tree-sitter-layer` — Thêm lớp web-tree-sitter cho C# và Rust

- **Trạng thái:** `completed`
- **Mục tiêu:** Thêm lớp web-tree-sitter cho C#, TypeScript, Python
- **Tiêu chí nghiệm thu:** 7 tiêu chí

### 3. `20261210-131713-repo-map-agent-adoption` — Đo và tăng mức dùng repo-map của agent

- **Trạng thái:** `completed`
- **Mục tiêu:** Tăng tỷ lệ agent dùng repo-map thay cho tìm kiếm thủ công mà không thêm chữ vào khối luôn nạp, skill, config hay cờ CLI: đo hình dạng lời gọi tìm kiếm, ghi số trước và sau khi cài hook, và chỉ mở rộng hook PreToolUse khi số đo chỉ ra khoảng trống.
- **Tiêu chí nghiệm thu:** 2 tiêu chí

## Supporting Artifacts

- [`research.md`](./research.md) — Khảo sát công nghệ & đối sánh giải pháp.
