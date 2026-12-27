# Tính năng mới của tool tương tự và lý luận harness: khảo sát 2026-12-28

- Prompt: `docs/prompts/ecosystem-and-harness-theory-update.md`. Ngày truy cập mọi nguồn: 2026-12-28.
- Nối tiếp `ecosystem.md` và `new-features.md` ngày 27/12.
- Cách thu thập: 8 subagent model rẻ gom, model chính tự mở lại nguồn của các mục được chọn và đọc 4 paper thực nghiệm. **Không ai mở mã nguồn của tool khác**: cột cơ chế là điều tài liệu của họ nói. oh-my-openagent chỉ đọc được phần đầu README, coi như chưa khảo sát.

## 1. Kết luận

1. Không tool nào trong 11 tool cũ có bản ổn định mới hơn bản đã ghi ngày 27/12 (Beads có 1.5.0-rc.1). Phần mới nằm ở danh mục đầy đủ và năm tool chưa từng xem.
2. Lý luận mới nhất nói khá nhất quán: harness đổi **chi phí** nhiều hơn đổi **tỷ lệ thành công**. Thêm thành phần phải có lý do; nhắc bằng lời kém tin cậy hơn kiểm bằng mã.
3. Chọn 3 việc mới nhỏ, 1 cải tiến, 1 việc bớt đi.

## 2. Số đo trên máy (28/11 đến 28/12, chỉ đếm)

| Số đo | Giá trị | Ý nghĩa |
|---|---|---|
| Output của tool trong tổng context gửi đi | khoảng 15% (85 phiên ở repo khác) | Cắt output chỉ tác động lên phần nhỏ này |
| Phần vượt 8.000 ký tự | khoảng 17% của 15%, tức trần 2,6% context | Bác ý hook tự cắt output |
| Output của lệnh `harnix` chạy riêng | dưới 1% context | Harnix không phải nguồn tốn chính. Lần đếm đầu ra 37,8% là sai: regex bắt cả đường dẫn có chữ harnix |
| Người dùng phải giục "làm tiếp" | 35/1.640 tin nhắn, 21/106 phiên | Bác vòng lặp tự chạy |
| Lỗi của lệnh `harnix` | 692/6.395 lời gọi (10,8%) | Trong đó 41 và 22 lỗi là hai nửa của một vòng luẩn quẩn (mục 5, việc 4) |
| Reference ghi MUST có được nạp trước lúc cần | `ready-review` 17/31, `brownfield` 11/35, `pre-ready-risk` 7/31 | Luật bằng lời hay bị bỏ qua |
| Repo có luật đã duyệt trong `learned.md` | 2/13 | Learning ít được dùng |
| Phiên có dùng Harnix theo nền tảng | Claude Code 63, Antigravity 13, Kiro, Codex, OpenCode 0, Cursor không đọc được | Ưu tiên theo nền tảng |

## 3. Lý luận về harness

| Nguồn | Luận điểm | Chất lượng và điều kiện | Với Harnix |
|---|---|---|---|
| [HarnessTax, 2612.05657](https://arxiv.org/abs/2612.05657) (3/12, đọc phần chính) | Cùng model, harness ít đổi tỷ lệ thành công nhưng đổi chi phí tới 5,1 lần (trung vị 1,33). Bật subagent trong Codex: tốn 3,0 lần, không tăng thành công. Cắt mỗi output còn 2.000 token: giảm 14 đến 26% chi phí | Có đối chứng, 8 model, benchmark công khai; không đo người dùng thật | **Nghi vấn** luật bắt buộc giao việc cho subagent, nhưng paper không thử subagent rẻ chỉ đọc. Ủng hộ `run-summary` |
| Cùng paper, phụ lục E.5 | Chỉ 24% prompt cho subagent nhắc lại luật của đề. Subagent được nhắc: 0/187 vi phạm; không được nhắc: 26/680 | Quan sát, một cặp harness và model | **Phản bác** phần mẫu prompt của Harnix: chưa bảo chép lời dặn của người dùng. Thành việc 3 |
| [An Empirical Study of Harness Design, 2609.20804](https://arxiv.org/abs/2609.20804) (17/9, đọc phần chính) | Lập kế hoạch giúp model yếu làm đúng hơn; với model mạnh chủ yếu giảm chi phí (khoảng 30%), thành công giảm nhẹ 0,4 đến 2 điểm | Có đối chứng, Nemotron và Mistral, mỗi ô một lần chạy; là danh sách việc, không phải PRD hay cổng duyệt | Ủng hộ một phần. Không kết luận được về cổng `ready` |
| [The Scaffold Effect, 2607.22585](https://arxiv.org/abs/2607.22585) (8/6) | Chênh tới 40 lần token cho mỗi task giải được, tỷ lệ qua chỉ chênh 0 đến 8 điểm; kiểu lỗi đi theo harness | 300 lần chạy, 2 model | Đo Harnix bằng chi phí và kiểu lỗi, không chỉ bằng "xong task" |
| [Identical Runs, 2609.33812](https://arxiv.org/abs/2609.33812) (27/9) | Cần khoảng 39 đến 113 lần chạy mỗi nhánh để phân biệt hai agent | 584 lần chạy, một bài toán | **Phản bác** cách đo "3 phiên mỗi ô" của prompt cũ: 3 phiên chỉ cho biết agent có tìm ra tính năng |
| [Eleven Systems, 2609.00006](https://arxiv.org/abs/2609.00006) (đọc 18 khuyến nghị) | Dùng skill cho quy trình, tree-sitter thay embedding, luật an toàn là dữ liệu, bắt đầu với một agent | Đọc mã 11 hệ thống, không đo kết quả | Harnix đã theo |
| [WebDev-Skills-Bench, 2608.23067](https://arxiv.org/abs/2608.23067) (tóm tắt) | Nhét skill vào prompt từ đầu làm giảm 1,3 đến 4,2% và tăng 72 đến 394% token; luật "đừng làm" tốt hơn ví dụ dài | Có đối chứng độ dài; không thử nạp theo nhu cầu | Ủng hộ nạp skill khi cần, **phản bác** chỉ dẫn luôn nạp dài |
| [Looping Is Not Reliability, 2607.24604](https://arxiv.org/abs/2607.24604) (tóm tắt) | Kết quả kiểm cũ làm hỏng 34/135 bản đúng, so với 4/135 khi kết quả còn mới | Có đối chứng, bài nhỏ; trên repo thật không có ý nghĩa thống kê | **Ủng hộ** digest gắn bằng chứng với đúng trạng thái mã |
| [Who Is Watching Now, 2612.36092](https://arxiv.org/abs/2612.36092) (tóm tắt) | 88% lời chỉnh hướng khi từ chối nêu yêu cầu chưa từng nói trước đó | Quan sát log thật, 437 câu | Yêu cầu tiếp tục đến giữa chừng, nên sửa tiêu chí phải dễ. Ủng hộ việc 4 |
| [DejaVuBench, 2612.10884](https://arxiv.org/abs/2612.10884) (tóm tắt) | Bộ nhớ ngoài giảm công dò nhưng không đều đặn tăng thành công | 9 model | Không mở rộng learning |
| [Anthropic: components of agent memory](https://www.anthropic.com/research/components-of-agent-memory) (6/11) | Bắt model "chỉ ghi thất bại" làm mất phần lớn lợi ích; đối chiếu ghi chú với log gốc sửa được ghi chú sai | Tự báo cáo, bài nhỏ | Không siết learning theo một loại ghi chú |
| [Harness engineering, martinfowler.com](https://martinfowler.com/articles/harness-engineering.html) (2/4) | Cần cả chỉ dẫn trước và cảm biến sau; kiểm bằng máy đáng tin hơn suy luận | Ý kiến | Harnix nên đưa lời nhắc vào output của cổng. Ủng hộ việc 5 |

**Chưa có bằng chứng:** không tìm thấy nghiên cứu nào đo riêng cổng duyệt plan, PRD bắt buộc, hook nhắc mỗi lượt, hay subagent rẻ chỉ đọc.

## 4. Bảng tính năng

"Có", "một phần", "chưa" là trạng thái của Harnix, kiểm bằng lệnh hoặc mã.

### Được chọn

| Tính năng | Tool có nó | Harnix | Đề xuất |
|---|---|---|---|
| Góp ý ngay trên giao diện đang chạy | [Plannotator](https://github.com/backnotprop/plannotator) `annotate http://localhost` (Apache-2.0) | Một phần: `review-page` góp ý trên chữ, `browser check` chỉ chụp ảnh | **Việc 1**, viết lại theo cách không cần proxy |
| Biết hook có thật sự chạy | [GSD 1.26.0](https://github.com/open-gsd/gsd-core/blob/next/CHANGELOG.md) sửa lỗi hook ghi vào chỗ Antigravity không bao giờ nạp (MIT) | Chưa: doctor chỉ xét file cài đặt | **Việc 2** |
| Lời dặn đi theo subagent | HarnessTax, phụ lục E.5 | Một phần: mẫu prompt không nhắc | **Việc 3** |

### Loại hoặc hoãn

| Tính năng | Tool có nó | Harnix | Lý do |
|---|---|---|---|
| Hook tự cắt output dài | [Claude Code `updatedToolOutput`](https://code.claude.com/docs/en/hooks) | Một phần (`run-summary`) | Bác: trần 2,6% context, phần lớn là đọc file nên cắt dễ mất ý |
| Chạy tới khi đạt mục tiêu | [`/goal` của Claude Code](https://code.claude.com/docs/en/goal), [Codex](https://developers.openai.com/codex/changelog), [Archon](https://github.com/coleam00/Archon), `/harness-loop`, Task Master `loop` | Chưa | Bác: nền tảng đã có; chỉ 2% tin nhắn là giục |
| Tắt tạm harness để so sánh | [`trellis ablate`](https://github.com/mindfold-ai/Trellis) | Chưa | Cần người dùng quyết định: muốn kết luận cần hàng chục phiên mỗi nhánh |
| Cảnh báo sửa ngoài phạm vi ngay lúc ghi | [Claude Code Harness `scope_leash`](https://github.com/Chachamaru127/claude-code-harness) | Một phần: finish đã liệt kê file ngoài `relevantPaths` | Hoãn: chưa có số cho thấy hay xảy ra |
| Chặn đọc secret, chặn lệnh phá hủy | GSD, Claude Code Harness, [ECC](https://github.com/affaan-m/ECC) | Một phần: `guard`, `redact`, lời nhắc | Bác: hook của Harnix không chặn; người dùng của họ báo chặn nhầm ([#431](https://github.com/Chachamaru127/claude-code-harness/issues/431)) và lọt ([#2642](https://github.com/affaan-m/ECC/issues/2642)) |
| Hook Stop giữ agent khi việc còn dở | Claude Code Harness | Chưa | Bác: khóa cả phiên không liên quan ([#420](https://github.com/Chachamaru127/claude-code-harness/issues/420)) |
| Hàng đợi thao tác chờ duyệt | Claude Code Harness `defer`, Archon | Chưa | Bác: cần tiến trình chạy không người trông |
| Bắt điều tra trước lần sửa đầu | ECC GateGuard | Một phần (`brownfield`) | Bác: chính họ báo thêm khoảng 45% lượt |
| Preset, bundle, catalog, extension | [Spec Kit](https://github.com/github/spec-kit), [OpenSpec 2.4](https://github.com/Fission-AI/OpenSpec), BMAD, Compound Packs | Chưa | Bác: ngoài ranh giới, đã bác ngày 11/12. Gói luật chung cho nhiều repo: hoãn vì mới 2/13 repo có luật riêng |
| Hành động gắn vào mốc quy trình | OpenSpec lifecycle, Spec Kit hooks | Một phần: check, luật dự án | Bác: check bắt buộc đã làm việc này và có bằng chứng |
| Kho spec sống, gộp delta | OpenSpec archive | Chưa | Đã hoãn; người dùng của họ còn tranh luận cách gộp ([#2033](https://github.com/Fission-AI/OpenSpec/issues/2033)) |
| Lint câu yêu cầu | [BMAD `spec_lint.py`](https://github.com/bmad-code-org/BMAD-METHOD) | Có: advisory tiêu chí mơ hồ | Đã có |
| Truy vết yêu cầu tới test | BMAD `trace`, GSD `coverage` | Có: tiêu chí gắn check | Đã có |
| Đánh giá ý tưởng, sửa lỗi có báo cáo | Spec Kit assess, bug | Có: `go`, `clarify`, `stop`; `harnix-debug`, `harnix-bugfix-preserve` | Đã có |
| Mức review và nhiều người review | BMAD 7.3, GSD nhiều model, ECC council, `/code-review` | Có: `harnix-review`, `multi-lens` | Bác phần nhiều model: người kiểm từ hãng khác không tìm thêm lỗi ([2610.28667](https://arxiv.org/abs/2610.28667), tóm tắt) |
| Review PR trong worktree tạm | BMAD 7.3 | Một phần: review theo dải commit | Bác: không tự tạo worktree |
| Trang tiến độ và nghiệm thu HTML | Claude Code Harness, ECC Plan Canvas | Có: `review.md`, `epic.md`, `review-page` | Đã có |
| Bản mẫu giao diện, sửa trên canvas | ECC UI Canvas, [Superpowers](https://github.com/obra/superpowers) | Có: `compare-page` | Phần sửa trực tiếp: bác, quá lớn |
| Hộp thư góp ý qua MCP | Plannotator Inbox | Chưa | Bác: MCP và tiến trình nền |
| Chẩn đoán một phiên chạy lệch | Superpowers `diagnosing-superpowers` | Một phần: `session-report`, script audit | Hoãn: mới chỉ người bảo trì cần |
| Đồ thị việc, đồng bộ nhiều máy, HTTP | [Beads](https://github.com/gastownhall/beads) | Chưa | Bác: cần dịch vụ và cơ sở dữ liệu |
| Khóa ghi, chống mất dữ liệu | Task Master 0.42, BMAD 7.3 | Có: khóa workflow, ghi atomic | Đã có |
| Đẩy task lên GitHub hoặc Jira | [ccpm](https://github.com/automazeio/ccpm), Archon | Chưa | Bác: dịch vụ ngoài và Git tự động |
| Worktree, tmux, swarm, sóng song song | [oh-my-codex](https://github.com/Yeachan-Heo/oh-my-codex), GSD, Archon, Antigravity `/swarm` | Chưa | Bác: ngoài ranh giới; HarnessTax không thấy lợi ích |
| Chỉ thị có hạn dùng | oh-my-codex `project-memory` ttl | Một phần: ghi chú tự hết hạn sau 28 ngày | Bác: learning ít dùng |
| Rút bài học thành tài liệu | [compound-engineering](https://github.com/EveryInc/compound-engineering-plugin), Trellis, GSD | Có: `learning --promote` | Đã có, không mở rộng theo DejaVuBench |
| Nén, dreaming, wiki, bộ nhớ ngoài | Beads, ECC, GSD mempalace | Một phần: `mem`, `knowledge` | Bác theo DejaVuBench |
| Cập nhật ba chiều, giữ bản sửa tay | [repository-harness](https://github.com/hoangnb24/repository-harness) | Có: khối có marker, sao lưu, giữ bản sửa tay | Đã có |
| Chuẩn viết mã rút từ repo | [Agent OS](https://github.com/buildermethods/agent-os) | Có: guides, `learning --suggest-rules` | Đã có |
| Hỏi làm rõ, từ điển thuật ngữ, ADR | [Matt Pocock Skills](https://github.com/mattpocock/skills) | Có: `grilling`, decisions | Đã có |
| Tạo và chấm skill | BMAD Smithy và `bmad-eval`, Claude Code `/eval-builder`, Tessl | Chưa | Bác: nền tảng có sẵn |
| Quản lý model theo vai | Claude Code Harness, BMAD, Task Master | Một phần: gợi ý model rẻ nhất | Bác: nền tảng quản lý |
| Telemetry, hỏi sao, bot | Archon, OpenSpec, BMAD, ECC | Không | Bác: ranh giới sản phẩm |

### Có sẵn trong nền tảng

- **OpenCode** có sự kiện trước khi nén `experimental.session.compacting` ([kiểu SDK](https://unpkg.com/@opencode-ai/plugin/dist/index.d.ts)). Hoãn: tên còn `experimental`, và 30 ngày qua không có phiên OpenCode nào dùng Harnix.
- **Cursor** chỉ có `preCompact` để quan sát; `sessionStart` nhận `additional_context` nhưng vẫn ghi là fire-and-forget ([hooks](https://cursor.com/docs/hooks)). Giữ quyết định cũ.
- **Antigravity** vẫn ghi `ephemeralMessage` là deprecated ([hooks](https://antigravity.google/docs/hooks/)). Không đổi: thử thật ngày 24/12 cho thấy `systemMessage` không tới model.
- **Kiro** có `PostCompact` và spec riêng ([hook types](https://kiro.dev/docs/hooks/types/)). Hoãn như cũ.
- Bốn thứ nền tảng chưa có, theo tài liệu đã đọc: hợp đồng task, bằng chứng gắn digest, cổng `ready`, cổng finish. Đây là phần Harnix nên giữ.

## 5. Phản chứng cho từng việc được chọn

| Việc | Phản chứng | Kết quả |
|---|---|---|
| 1. Ghim góp ý lên ảnh | `review-page` mới ra ngày 27/12, chưa có số liệu ai dùng. Nhu cầu: 84 tin nhắn về giao diện ở 11 repo (đếm ngày 27/12) | `weakens` |
| 2. Hook chạy lần cuối | "Chưa thấy" có thể chỉ vì chưa mở nền tảng đó ở repo này, nên chỉ báo sự kiện, không cảnh báo | `weakens` |
| 3. Lời dặn cho subagent | Số liệu từ một cặp harness và model, đo việc tra mạng chứ không phải sửa mã | `weakens`, giá rất rẻ |
| 4. Tiêu chí và check trong một lệnh | `--batch` đã làm được việc này; nhưng gợi ý lỗi không nhắc tới nó. Đã tái hiện: `--set-check` bảo tạo tiêu chí trước, `--add-criterion` bảo khai check trước | `supports` |
| 5. Gộp phần rủi ro vào checklist | Agent có thể đọc checklist mà vẫn làm qua loa | `unresolved` |

Số lần gặp của việc 4 là gần đúng: 41 lần "unknown criterion" và 22 lần "requires --check" trong 692 lỗi; 35 lần "check is not declared" có thể đến từ lệnh khác.

## 6. Cần người dùng quyết định, ngoài task này

1. **Luật giao việc gom cho subagent** (quyết định 2026-12-01): giữ MUST hay chỉ khi khối lượng lớn. HarnessTax là lý do để nghi ngờ, chưa đủ để lật.
2. **So có và không có Harnix bằng agent thật**: tốn hàng chục phiên mỗi nhánh.
3. **`AGENTS.md` của chính repo này nặng 45,7 KB**, đa số repo khác khoảng 6 KB, và được nạp ở mọi phiên.
4. **Luật chung nạp hai lần** khi máy có khối toàn cục và repo có khối dự án (khoảng 1.560 token, chừng 4% của lượt đầu). Hoãn: gộp lại có thể làm agent bỏ sót luật ở nền tảng chỉ đọc một trong hai.

## 7. Giới hạn

- Issue chỉ đọc tiêu đề. Kiro chỉ xem được changelog từ 17/12. Cursor tới 7/12.
- Nhiều paper chỉ đọc tóm tắt, đã ghi ở từng dòng.
- Số đo cục bộ là của một người dùng, chủ yếu trên Claude Code.
