# PRD: Pipeline hiểu mã nguồn phân tầng: scout rẻ ghi tri thức có bằng chứng, model mạnh suy luận

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)
`harnix-plan --reference delegation` đã bắt buộc uỷ thác việc đọc hàng loạt cho subagent model rẻ nhất, và `repo-map` đã là lớp tri thức tĩnh. Còn thiếu ba thứ: (1) báo cáo của scout chỉ là lời dặn văn xuôi, chưa có mẫu cấu trúc có bằng chứng; (2) hiểu biết scout tạo ra mất sau mỗi session nên lần sau phải khám phá lại, và không có quy tắc biết khi nào nó cũ; (3) chưa có cách đo xem phân tầng có thật sự rẻ hơn mà không giảm chất lượng.

Quyết định của người dùng (2026-12-14): dùng cache git-ignored và chỉ làm mức nhẹ, tức là quy ước và tài liệu được test ghim, không thêm lệnh public, không thêm mã đo mới.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)
- **In-Scope**:
  - Mở rộng `src/skills/harnix-plan/references/delegation.md` với mẫu báo cáo scout, quy ước cache tri thức `.harnix/cache/knowledge/<module>.json`, quy tắc stale, quy tắc "summary là bản đồ, không thay mã nguồn" và cách đo thử.
  - Một test ghim các quy tắc đó (`test/workflow/scout-report-reference.test.ts`).
  - Bump phiên bản patch một lần và cập nhật `CHANGELOG.md`.
- **Out-of-Scope (Non-Goals)**:
  - Không thêm lệnh public (`harnix knowledge`, ...), không đổi `harnix repo-map`, không đổi schema TaskRecord, hook hay manifest.
  - Không thêm mã đo vào `scripts/audit` hay `catalog.mjs`; chỉ dùng số đếm sẵn có.
  - Không vector database, không daemon, không mạng, không bộ nhớ toàn cục, không multi-agent mới.
  - Không thêm dòng trỏ vào `harnix-plan/SKILL.md` (đang sát trần token); nội dung nằm trong reference đã được trỏ sẵn.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)
- **ac-1**: Reference delegation định nghĩa mẫu báo cáo scout có cấu trúc (module, responsibilities, dependencies, entry points, facts có `path:line`, inferences, unknowns, confidence, commitSha); test ghim các trường.
- **ac-2**: Reference quy ước cache `.harnix/cache/knowledge/<module>.json` (git-ignored, tái tạo được, không phải evidence hay quyết định), mục gắn commitSha và đường dẫn nguồn, kèm quy tắc stale bằng `git diff --name-only <commitSha>`.
- **ac-3**: Summary chỉ là bản đồ: evidence mở lại bằng `harnix repo-map --outline --symbol --body` trước khi một quyết định dựa vào nó; test ghim.
- **ac-4**: Reference nêu cách đo thử 10 đến 20 task thật bằng `mainBulkReads`, `repeatedReads`, `childRepoMapShare` và tổng token hai model, kèm điều kiện thành công.

## Assumptions
- `delegation.md` hiện khoảng 540 token và trần reference là 1200: `validated` bằng `measure-tokens`; phần thêm phải dưới khoảng 600 token. Nếu vượt thì rút chữ, không nâng trần.
- `.harnix/cache/` được `.harnix/.gitignore` loại và không lệnh nào của Harnix xoá nó ngoài `repo-map` cache riêng: `assumed`, kiểm khi triển khai bằng tìm trong `src` các chỗ xoá thư mục cache; tác động nếu sai: mục tri thức bị mất, chỉ tốn thêm một lần scout.
- Subagent model rẻ tuân theo mẫu JSON: `assumed`; tác động nếu sai: báo cáo thiếu trường, model chính phải đọc lại nguồn (đúng quy tắc kiểm trước khi dùng).

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)
- Chỉ đổi Markdown của skill và test; không đổi mã `src/**` ngoài catalog nếu cần. Trần token reference (1200) và skill `harnix-plan` (1700, đang 100%) không được nâng.
- Cache là dữ liệu không tin cậy: nội dung mục cache không bao giờ thành decision, risk hay learning khi chưa mở nguồn kiểm lại; không ghi secret, đường dẫn tuyệt đối hay prompt vào mục cache.
- Reference viết bằng lời riêng, không trích đoạn từ bài nguồn; `test/workflow/skill-reference-audit.test.ts` không được đỏ (không nêu lệnh hay cờ không tồn tại).
- Tuân thủ AGENTS.md (phát hành: patch một lần qua `pnpm version:sync`) và guide trong `.harnix/spec/guides/`.
