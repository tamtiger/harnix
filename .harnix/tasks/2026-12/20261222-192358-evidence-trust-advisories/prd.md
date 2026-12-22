# Cảnh báo ở ready khi bằng chứng không kiểm lại được hoặc giao diện chưa được chạy thật

## Bối cảnh và vấn đề

Audit session 15 đến 22/12/2026 (xem `research.md` của epic):

- 12 required check trong 11 trên 108 task (4 trên 8 repo) chạy lệnh trỏ vào `.harnix/tmp`, không check nào nêu file đó trong `inputs`. Thư mục này bị git-ignore và bị bỏ khỏi digest, nên sửa script không làm evidence stale và commit không tái lập được phép kiểm. Một session đã nới script so sánh ba lần cho đến khi exit 0.
- Nguyên nhân một phần nằm ở chính hướng dẫn của Harnix: quy tắc State của khối toàn cục cho phép đặt test harness trong `.harnix/tmp/`, không nói rằng check không nên phụ thuộc file ở đó.
- 13 trên 22 task đã hoàn thành có file giao diện trong `relevantPaths` không có check exercise. Advisory bề mặt hiện chỉ nhận đường dẫn của chính repo Harnix (`src/commands`, `src/cli*`, `src/skills`, `bin`).

## Phạm vi

Hai advisory chỉ-thông-tin ở `ready/ready`.

Ngoài phạm vi: đổi công thức `inputDigest`, chặn ready hay finish, tự chạy exercise, sửa token trong skill.

## Tiêu chí chấp nhận

Theo `task.json`: ac-1 (check trỏ vào `.harnix/tmp`, hoặc `.harnix/` khác ngoài inputs), ac-2 (file giao diện chưa exercise), ac-3 (không đổi valid, exit code, TaskRecord; tài liệu khớp).

## Giả định

- validated: `inputs` nêu rõ đoạn `.harnix` thì file được tính vào digest (AGENTS.md).
- assumed: phần mở rộng file là đủ để nhận ra thay đổi giao diện.
- unknown: thiếu exercise có gây ra các lần người dùng phải sửa sau finish hay không; một session có nhiều lần sửa nhất là lỗi nghiệp vụ, không phải giao diện.

## Ràng buộc

Theo `AGENTS.md`: advisory không thêm trường vào TaskRecord; file trong `src/core/workflow` tối đa 300 dòng code.
