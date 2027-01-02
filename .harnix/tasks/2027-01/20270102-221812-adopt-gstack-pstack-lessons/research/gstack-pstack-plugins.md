# Nghiên cứu gstack, pstack và cursor/plugins

- Task: `20270102-221812-adopt-gstack-pstack-lessons`, ngày 2027-01-02.
- Câu hỏi quyết định: cơ chế nào trong ba nguồn Harnix còn thiếu, hợp ranh giới `AGENTS.md`, và đáng tốn token?

## Nguồn

| Nguồn | Commit đã đọc | License |
| --- | --- | --- |
| https://github.com/garrytan/gstack | `7b999e9e2d706ab6613f4ea55bef3ec662cc58a7` | MIT (`LICENSE`) |
| https://github.com/cursor/plugins/tree/main/pstack | `a5edb84a705ff364f9892d4489bde657e4a99cfe` | MIT (`pstack/LICENSE`) |
| https://github.com/cursor/plugins | cùng commit | MIT theo từng plugin; gốc repo không có `LICENSE` |

Ba subagent rẻ kiểm kê; phần lớn thân skill của gstack chỉ được đọc mô tả. Các file đứng sau mục nhận được mở lại trực tiếp: pstack `benchmark-checklist`, `blast-radius`, `correct`, `principle-attack-the-premise`, `principle-test-behavior-not-implementation`; gstack `test-audit`, `document-release`, `write-skill`; cursor-team-kit `verify-this` (phần đầu). Trước khi chốt đã mở thêm `browse/src/content-security.ts`, `bin/gstack-plan-reality` (phần đầu), `complexity-killer`, pstack `interrogate` và `no-prose`.

## Đã nhận (viết lại, không chép)

| Mục | Loại | Nguồn | Harnix hiện có | Lỗi được ngăn |
| --- | --- | --- | --- | --- |
| Báo ký tự ẩn trong nội dung đọc từ file và web | cải tiến | ý "nội dung ẩn trong trang không tin cậy" từ gstack `browse/src/content-security.ts` (`markHiddenElements` tìm phần tử DOM bị ẩn; ký tự zero-width ở đó là watermark gstack tự chèn). Cơ chế là mở rộng `hasInvisibleCharacter` của Harnix, không lấy từ gstack | `partial`: chỉ dùng cho skill và `text-check`; `office-text.ts` không dùng | chỉ dẫn giấu bằng ký tự vô hình; không bắt chữ ẩn bằng định dạng hay CSS |
| Đo hiệu năng | mới | pstack `benchmark-checklist` | `missing`: chỉ có nhãn số đo ở `harnix-verify/references/evidence.md` | tuyên bố nhanh hơn từ một lần chạy |
| Soát test vô nghĩa | mới | gstack `test-audit`, pstack `principle-test-behavior-not-implementation` | `partial`: `prove-test` và `harnix-verification-gap`, chưa có quy trình soát và quy tắc "đổi nội bộ thì test vẫn xanh" | test xanh không chứng minh gì, hoặc gãy khi refactor |
| Blast radius | mới | pstack `blast-radius` | `partial`: mục 6 của `harnix-debug/references/root-cause-gate.md` chỉ liệt kê caller | review nghe thuyết phục nhưng sự thật then chốt chưa được chạy |
| Kiểm tiền đề chung | cải tiến | pstack `principle-attack-the-premise` | `partial`: dừng sau ba giả thuyết sai | vá nhiều lần trên cùng một giả định sai |
| Rà câu tài liệu bị làm sai | cải tiến | gstack `document-release` | `partial`: mục Documentation synchronization nêu file, không nêu loại câu dễ sót | số đếm, "chỉ", mặc định, giới hạn cũ còn sót |
| Lỗi lặp lần hai thì mã hoá | cải tiến | pstack `correct` | `partial`: `.harnix/spec/rules.yaml` có sẵn nhưng skill feedback không dẫn tới; `learning --suggest-rules` chỉ gợi ý vùng hay bị sửa theo lịch sử Git, không nhận ra loại lỗi lặp | bài học chỉ nằm ở văn xuôi nên lặp lại |

## Không nhận

Ghi "mô tả" khi chỉ đọc dòng mô tả hoặc bản kiểm kê, chưa đọc thân file.

| Nhóm | Lý do | Mức đọc |
| --- | --- | --- |
| Stop hook verify, hook `freeze`, `careful` | trái §14 và thiết kế hook không chặn; `harnix tool guard` đã có | mô tả |
| `ralph-loop`, autonomous loop, `hillclimb`, breaker chi phí | nền tảng đã có vòng lặp (§14); quy tắc một thay đổi một phép đo nằm trong reference performance | mô tả |
| `arena`, `swarm`, `orchestrate`, `thermos`, `captain`/crew, `benchmark-models`, `advisor` | swarm và multi-model đã loại (§7, §14) | mô tả |
| `interrogate` | ý "chỉ giữ finding đã chạy ra" đã có một phần ở `multi-lens` ("reproduce it or read the exact lines"); bắt buộc chạy mọi finding cần worktree và nhiều model | toàn văn |
| `no-prose` | ablation mù ba điều kiện, mỗi điều kiện ba lần, tốn lượt chạy model; ý "ưu tiên mã hoá hơn văn xuôi" vào ac-8 | toàn văn |
| `complexity-killer`, `ci-audit`, `build-check`, `health` | gắn với GitHub Actions và điểm số; `verify-plan` đã nêu lệnh, Harnix không gọi mạng | `complexity-killer` đọc phần chính, còn lại mô tả |
| `gstack-plan-reality` | buộc mỗi khẳng định trong review kèm `file:line`; Harnix đã yêu cầu ở review và ready-review, thêm parser là cổng mới | phần đầu |
| `office-hours`, `spec`, `plan-*-review`, `autoplan`, `architect` | `harnix-plan`, `grilling`, `plan-critique`, verdict `go/clarify/stop` đã có | mô tả |
| `how`, `why`, `teach` | `harnix-research` và `repo-map` đã trả lời được | mô tả |
| `create-verification-skill`, `verify-this` | `harnix-exercise` cùng runbook đã có; verdict baseline so với treatment vào reference performance | `verify-this` đọc phần đầu, còn lại mô tả |
| nhóm formal verification, `statechart` | cần TLA+ hoặc Lean; `verification-gap` đã nói chỉ dùng model check khi dự án có sẵn | mô tả |
| `write-skill`, `create-plugin`, `eval-plan` | repo đã có checklist skill, trần token và routing test; Harnix không phát hành skill creator | `write-skill` đọc phần đầu, còn lại mô tả |
| `digital-twin`, `ios-*`, `design-*`, browser daemon, cookie import, video | ngoài phạm vi harness gọn, footprint lớn | mô tả |
| `ship`, `land-and-deploy`, `canary`, `merge-queue`, `fix-ci`, `pr-review-canvas` | không tự commit, push, PR; xem diff đã có `review-page` | mô tả |
| `recall`, `reflect`, `automate-me`, `continual-learning`, gbrain, telemetry | khai thác transcript, bộ nhớ mở rộng, telemetry bị loại | mô tả |
| `unslop`, `deslop`, `comment-sicko`, `technical-writing` | `anti-slop` đã có; phần còn lại theo gu (§13) | `deslop` đọc toàn văn, còn lại mô tả |
| `agent-compatibility` | chấm điểm repo bằng subagent; không ngăn lỗi cụ thể | mô tả |
| `tdd`, `pause-safely`, `session-pickup`, `show-me-your-work`, `learn`, `context-save` | đã có: test-first, `pause`/`resume`, decisions, `learning` | mô tả |

## Đề nghị để riêng, chưa đưa vào task

1. Quét bẫy cấu hình agent trong repo lạ (gstack `bin/gstack-repo-trap-scan.ts`, quét `.claude`, `.cursor`, `.codex`, `mcp.json`). `skill-scan` hiện chỉ đọc `.md`. Cần thiết kế và mô hình đe dọa riêng.
2. Guide thiết kế CLI cho agent (`cli-for-agent`). Cần cơ chế chọn guide theo loại dự án.

## Sự kiện, suy luận, còn bất định

- Sự kiện: các dòng "Harnix hiện có" dựa trên grep và đọc file trong repo tại `c2df8e4e`.
- Suy luận: lợi ích của các reference mới chưa được đo bằng eval.
- Có thể bác kết luận: `HarnessTax` (§14) cho thấy thêm quy trình tốn token mà không chắc tăng thành công; vì vậy chỉ thêm reference nạp theo nhu cầu, không thêm skill, không nâng trần token.

## Vòng đọc sâu (2027-01-02, theo yêu cầu người dùng)

Vòng đầu đọc gstack chủ yếu qua dòng mô tả. Vòng này hai subagent đọc toàn văn: 21 skill gstack (`ship` chỉ phần review và test) được chọn về lập kế hoạch, review, debug, kiểm chứng (`investigate` không tồn tại); mọi `SKILL.md`, reference, playbook, agent và guide của pstack. Các dòng nguồn của mục nhận đã được mở lại trực tiếp.

### Nhận thêm

| Mục | Nguồn | Harnix hiện có |
| --- | --- | --- |
| Khẳng định phủ định có cặp dương, giá trị mong đợi không tính bằng code đang test (trong test-audit) | pstack `principle-test-behavior-not-implementation:16` | `verification-blindspots` mới nêu test tautology với mock |
| Cùng test ở bản trước và sau khi sửa (trong blast-radius) | gstack `review/SKILL.md.tmpl:79,89` | `root-cause-gate` mới có hoàn tác fix để thấy test đỏ |
| Chứng minh phép đo nhạy, baseline trước khi sửa (trong performance) | pstack `hillclimb.md:8`, `figure-it-out:29` | chưa có |
| Trạng thái không hợp lệ thì tìm nơi sinh ra | pstack `principle-fix-root-causes:12` | chưa có |
| Tìm theo hành vi, liệt kê mọi loại, so từng phần | gstack `right-thing.ts:11`, `plan-eng-review:53-54` | chưa có trong `plan-critique` |
| Nới timeout/retry/ngưỡng, snapshot sinh lại, rẽ nhánh theo môi trường test | gstack `review/gate-integrity.md:49,88,115` | floor guard mới nêu assertion, regex, skip, file bị xoá |

`gate-integrity.md` trích các bước không còn trong skill `review` hiện tại, nên chỉ dùng như danh mục mẫu lỗi.

### Không nhận ở vòng này

| Quy tắc | Lý do |
| --- | --- |
| Hoàn tác code của giả thuyết bị bác (pstack `bug-fix`) | đã có: `feedback-loop` bước 2 |
| Mutation để chứng minh test, forced mutation | đã có: `feedback-loop`, `verification-blindspots`, `prove-test` |
| Pin hành vi trước refactor | đã có: characterization test trong `bugfix-preserve` |
| Reviewer không phải tác giả, reviewer mới mỗi vòng | đã có: `finding-triage`, `multi-lens` |
| Chỉ gọi lỗi có sẵn sau khi thấy ở commit gốc (gstack `build-check:64`) | baseline đã cần người dùng cho phép; `harnix-verify` gần đầy hơn nơi khác |
| Làm theo tài liệu từ thư mục trống (`devex-review`), sổ theo commit (`document-release`) | tốn lượt; chỉ lấy danh sách loại câu dễ sót |
| Dry-run vẫn chạm mạng, không kill theo tên, kết quả worker thiếu, lock cũ nhận ra được | guide chung và skill `exercise` đã nói gần đủ; chưa thấy lỗi thật ở Harnix |
| Eval trước khi cắt skill, ablation | cần nhiều lượt chạy model |

### Chưa đọc

Script của pstack (`poteto-mode/scripts`, `statechart/scripts`); hook, phần lớn `bin/`, `lib/` và các skill gstack về design, iOS, browser, ship, hạ tầng. Không nguồn nào trong hai vòng đưa ra số đo rằng quy tắc của họ cải thiện kết quả agent.
