# Kế hoạch

## Execution Slices

### Slice 1: báo ký tự ẩn (ac-1, chk-tools)

File: `src/core/tools/{office-text,script-runner,types,browser}.ts`, `src/skills/harnix-verify/references/tools.md`, test tương ứng. RED trước. Một helper bọc kết quả cho cả hai nhánh `office-text`; `browser` bật bằng một trường dữ liệu của `ToolDefinition`, không rẽ nhánh theo tên tool. `office-pdf.ts` không đổi.

- [x] office-text báo ký tự ẩn ở docx, xlsx và PDF; nội dung sạch giữ nguyên output (ac-1)
- [x] browser báo ký tự ẩn; `tools.md` nói agent phải làm gì khi thấy cờ (ac-1)

### Slice 2: skill và reference (ac-2, ac-3, ac-4, ac-5, ac-7, ac-8, ac-9, ac-10, ac-11, chk-skills)

File: `src/skills/harnix-{verify,verification-gap,review,debug,implement,plan}/`, `src/skills/{catalog,technique-skills}.ts`, đăng ký ở `scripts/audit/catalog.mjs`, `test/unit/skills/{catalog,technique-skills}.test.ts`, `test/integration/commands/skills.test.ts`. Mỗi reference mới dưới 1200 token và có đúng một dòng trỏ. Test RED: danh sách reference mong đợi thêm ba mục.

- [x] reference performance của harnix-verify (ac-2)
- [x] reference test-audit của harnix-verification-gap (ac-3)
- [x] reference blast-radius của harnix-review (ac-4)
- [x] kiểm tiền đề chung trong harnix-debug (ac-5)
- [x] loại câu tài liệu dễ sót trong harnix-implement (ac-7)
- [x] mã hoá lỗi lặp trong reference feedback (ac-8)
- [x] câu hỏi trạng thái hợp lệ trong root-cause-gate (ac-9)
- [x] tìm theo hành vi và liệt kê loại dữ liệu trong plan-critique (ac-10)
- [x] ba dạng hạ chuẩn trong harnix-verification-gap (ac-11)

### Slice 3: tài liệu và phát hành (ac-6, chk-gates, chk-suite)

File: `docs/{HARNESS_RESEARCH,UPSTREAM_MAPPING,HARNIX_PRD}.md`, `README.md`, `CHANGELOG.md`, `package.json`. Kiểm `docs/HARNESS_FEATURE_PROVENANCE.json` có cần mục mới không. `pnpm version:sync 3.4.2`, rồi các lệnh acceptance ở mục 11 của `IMPLEMENTATION_PLAN.md`.

- [x] tài liệu và ghi công (ac-6)
- [x] bump 3.4.2 và chạy suite (ac-6)

## Kiểm chứng

- `check-static`, `check-types`: lint và typecheck.
- Chạy thật sau `pnpm build` bằng `node dist/...` (không dùng `harnix` trên PATH vì là bản cũ): `office-text` trên một `.docx` có U+200B. `browser` chỉ chạy thật nếu máy có Playwright; không có thì báo là chưa chạy thật.
- Test chỉ chứng minh reference nạp được, đã đăng ký và trong trần token; nội dung được kiểm bằng review.
