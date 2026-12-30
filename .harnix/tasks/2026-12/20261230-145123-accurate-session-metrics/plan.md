# Kế hoạch

Mỗi slice: viết test đỏ trước, rồi sửa cho xanh.

- [x] [chk-report] ac-1, ac-2: src/core/tools/session/*.ts: từ lệnh shell nhận ra harnix skill và lệnh harnix; chỉ in số đếm, không in nội dung lệnh. src/core/tools/session-report.ts: hai trường mới.
- [x] [chk-learning] ac-3: src/core/journal/learning-summary.ts: bỏ candidate có điểm liên quan 0 khi có relevantPaths. Luật đã promote không đổi.
- [x] [chk-epic-advice] ac-4: src/core/workflow/epic-init-advisory.ts: lọc theo tiền tố ngày của epic id so với thời điểm hiện tại.
- [x] [chk-ledger] ac-5: test/workflow/audit-ledger.test.ts đỏ trước; rồi thêm mục sổ vào docs/AGENT_USAGE_AUDIT.md, khởi tạo từ hai đợt 26/12, 29/12 và đợt 30/12; chỉ dùng số đếm và bí danh repo.
- [x] [check-static] Lint và format sạch.
- [x] [check-suite] Đồng bộ tài liệu, version theo chính sách epic (3.4.0-dev.N, task cuối đóng 3.4.0), chạy toàn bộ suite.
