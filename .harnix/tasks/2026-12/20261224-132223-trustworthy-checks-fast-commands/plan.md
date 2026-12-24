# Kế hoạch: bằng chứng tin được, suite ổn định và lệnh nhanh

## Các slice

- [x] [chk-slow-files] Tìm nguyên nhân timeout rồi sửa (ac-1, ac-2)
- [x] [chk-check-output] Phân loại output (ac-3, ac-4, ac-5, ac-6)
- [x] [chk-exercise-zero-test] Kiểm phân loại qua CLI (ac-3, ac-5, ac-6)
- [x] [chk-scans] Bỏ hai vòng lặp thừa (ac-7, ac-8)
- [x] [chk-gaps] Vá gate hở, gỡ nguồn bài học rỗng và export thừa (ac-9, ac-10, ac-12)
- [x] [chk-frozen-install] Nâng pnpm đang ghim (ac-11)
- [x] [chk-gates] Tài liệu, bump 2.51.0-dev.2 và test hợp đồng (ac-2, ac-9)
- [x] [check-lint] Định dạng và ESLint
- [x] [check-typecheck] Kiểm kiểu
- [x] [chk-suite-repeat] Suite đầy đủ xanh hai lần liên tiếp (ac-1)
- [x] [check-suite] Suite đầy đủ, lần thứ ba (ac-1)

## Chi tiết

1. **Timeout.** Đo thời gian I/O, tạo tiến trình và dọn thư mục của 5 test chậm nhất với 1, 3 và 6 worker. Cùng 13 file, cùng 3 worker và timeout 60 giây, trong một ngày mất 77 giây rồi 27,5 giây, nên tải máy là nghi phạm đầu tiên. Chốt nguyên nhân rồi mới sửa fixture hoặc cấu hình. Test đỏ là chính các file đang timeout.
2. **Phân loại.** `check-output.ts`: mẫu 0 test cho từng runner, thêm dạng xanh của Go vào `TESTS_PASSED`; `launcherFailure` không kết luận khi output có tổng kết của test runner. Mỗi mẫu một ca dương, một ca âm.
3. **Vòng lặp.** `findNextEpic` và `findEpicContext` gọi `collectEpicMembersByEpic` một lần; `graph.ts` nhớ kết quả theo tên import trong một lần dựng. Test đỏ: bộ đếm lượt đọc và lượt phân giải. Đo lại `status`, `preflight`, `repo-map --query` để báo cáo.
4. **Gate và dọn mã.** Rút mô tả skill về 520 token rồi thêm test chặn; test cho `suite-gate.ts:79`; kiểm `ENOENT` ở `init.test.ts`; gỡ `autoBugfixObservation`, `isBugfixTask`, `WORKFLOW_SOURCE_ID`, `GlobalUninstallLock`, `GlobalSetupLock`, `ResumeProjectTaskOptions`. Giữ hai kiểu `...LockAcquirer` vì đang được dùng.
5. **pnpm.** Đổi `packageManager` và dòng nêu phiên bản trong README.

## Quay lui

Mỗi slice revert riêng được.
