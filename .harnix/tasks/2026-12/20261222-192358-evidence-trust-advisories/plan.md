# Kế hoạch

## Lát thực thi

- [x] [chk-advisory] ac-1: RED rồi GREEN. Module mới `src/core/workflow/untracked-evidence-advisory.ts` (mẫu: `static-check-advisory.ts`), đọc `validationPlan`, `.harnix/tmp/` trong `command` thì luôn cảnh báo, `.harnix/` khác thì khớp với glob `inputs`; nối vào `ready.ts`. Test biên: đường dẫn viết bằng `\`, check không có `command`, check không required, glob `**` (không bao gồm `.harnix`).
- [x] [chk-advisory] ac-2: RED rồi GREEN. Trong `exercise-advisory.ts` thêm danh sách phần mở rộng giao diện, bỏ file test; im lặng khi advisory tiêu chí quan sát được hoặc advisory bề mặt đã phát.
- [x] [chk-exercise] ac-1, ac-2: `pnpm build` rồi mở rộng `scripts/exercise-advisories.mjs` cho hai trường hợp trên repo nháp (script gọi `assertBuilt`).
- [x] [chk-gates] ac-3: cập nhật `docs/HARNIX_WORKFLOW.md`, `AGENTS.md`; tăng phiên bản `2.50.0-dev.1` bằng `pnpm version:sync`.
- [x] [chk-lint] [check-lint] [check-typecheck] [check-suite] chạy lint và toàn suite.

## Invariant

`behavior-snapshot.golden.json` không tạo lại để cho qua; thông điệp không in đường dẫn tuyệt đối hay nội dung lệnh.

## Không làm

Không đổi digest, không thêm gate, không thêm dòng vào khối luôn nạp.

## Ma trận kiểm chứng

| Check | Chứng minh |
| --- | --- |
| chk-advisory | điều kiện phát và không phát của hai advisory |
| chk-exercise | hành vi trên bản build |
| chk-gates, check-suite, check-lint | không hồi quy |
