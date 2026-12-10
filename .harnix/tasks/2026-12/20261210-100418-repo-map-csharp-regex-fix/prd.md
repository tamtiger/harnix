# PRD: Sửa regex trích xuất symbol C#

## 1. Context & Problem Statement (Bối cảnh & Vấn đề)

`harnix repo-map --outline`, `--refs` và `--query` dựa vào `extractFileSymbols` (`src/core/repo-map/outline.ts`) để biết file khai báo symbol nào. Với C# bộ regex theo dòng hiện tại bỏ sót nhiều. Đo trên 6 repo C# thật (`payment-hub`, 2.045 file, 204K dòng) so với tree-sitter C#:

| | recall | precision | endLine đúng |
|---|---|---|---|
| type (class, struct, record, enum, interface, namespace) | 89,5% | 100% | 100% |
| method và constructor | 48,2% | 98,2% | 100% |

Nguyên nhân đọc được trong mã (không phải cú pháp hiếm):

1. `topContainerRe` chỉ nhận `public|internal` cộng đúng một trong `abstract|sealed|final|partial`: `public static class`, `private class`, `public sealed partial class` bị bỏ.
2. Chỉ xét type ở cấp cao nhất; type lồng nhau không bao giờ được xét.
3. Method chỉ được lấy khi nằm trong type đã nhận ra, nên một type bị bỏ kéo theo mọi method bên trong (nguồn mất mát lớn nhất; repo `trade_proof` mất 100% method).
4. `methodRe` không nhận khai báo kết thúc bằng `;` (method của interface, abstract).
5. Chữ ký nhiều dòng, kiểu generic có dấu cách (`Task<Dictionary<string, int>>`) và ràng buộc `where` không khớp.

Bản sửa thử trên bản sao ngoài repo đưa type lên 99,7% và method lên 92,7% (precision 99,5%, endLine đúng 96,5%). Task này đưa bản sửa đó vào repo một cách có kiểm thử.

## 2. Scope & Boundaries (Phạm vi & Ranh giới)

- **In-Scope**:
  - Tách logic ngôn ngữ ngoặc nhọn khỏi `outline.ts` sang `src/core/repo-map/outline-brace.ts` (cần để `outline.ts` giữ dưới 300 dòng code), kèm test `test/unit/core/repo-map/outline-brace.test.ts`.
  - Sửa bốn điểm ở trên: modifier tùy ý cho type, ngăn xếp phạm vi cho type lồng nhau, method kết thúc bằng `;` hoặc `=>`, chữ ký nhiều dòng với generic có dấu cách và `where`.
  - Bump phiên bản pre-release của epic và mục CHANGELOG.
- **Out-of-Scope (Non-Goals)**:
  - Không dùng tree-sitter hay thêm dependency (thuộc member `repo-map-tree-sitter-layer`).
  - Không trích property, field, operator, event, delegate.
  - Không đổi định dạng cache `.harnix/cache` hay `extractorVersion`, trừ khi bước kiểm tra ở slice 2 cho thấy `extract.ts` dùng chung hàm đã sửa.
  - Không đổi hành vi Python, Go, Markdown, TS/JS, Java và mọi ngôn ngữ ngoặc nhọn khác: các sửa chỉ bật khi phần mở rộng là `cs`.

## 3. Anchored Acceptance Criteria (Tiêu chí Nghiệm thu Cốt lõi)

- **ac-1**: `extractFileSymbols` với `cs` trích type với mọi tổ hợp modifier, tên và dòng bắt đầu/kết thúc đúng.
- **ac-2**: Type lồng nhau và method của chúng được trích với `container` đúng; method sau một type lồng vẫn thuộc type ngoài.
- **ac-3**: Method interface/abstract kết thúc bằng `;` và method expression-bodied `=>` được trích, `endLine` là dòng cuối khai báo.
- **ac-4**: Hành vi ngôn ngữ khác và các ca C# đang pass không đổi (`test/unit/core/repo-map` và test migration extractor pass); gồm một test gọi cùng fixture C# với `ts` và `java` và so với kết quả cũ.
- **ac-5**: `pnpm test:gates` pass sau khi tách module: file src dưới 300 dòng code, mỗi module có test tương ứng.
- **ac-6**: Chữ ký nhiều dòng, generic có dấu cách và ràng buộc `where` được trích, `endLine` đúng của thân ngoặc nhọn.
- **ac-7**: Một dòng C# dài 20.000 ký tự được xử lý dưới 200 ms.

## 3b. Assumptions

- **validated**: số đo recall/precision ở mục 1 (chạy trong phiên này bằng `extractFileSymbols` thật so với tree-sitter C#; công cụ đo nằm ngoài repo).
- **validated**: nguyên nhân 1 đến 5 ở mục 1 (đọc trực tiếp `outline.ts:39-43` và `outline.ts:213-248`).
- **assumed**, tác động trung bình: danh sách bốn nơi gọi `extractFileSymbols` (`outline.ts:64`, `class-lookup.ts:30`, `refs.ts:198`, `symbol-matches.ts:60`) do subagent thu thập, chưa tự kiểm. Nếu sai, một nơi gọi có thể dùng kết quả mới mà chưa có test; slice 3 chạy toàn bộ test repo-map để bắt.
- **validated**: giới hạn bản sửa cho `cs` (`dec-cs-only`) là đúng: áp bản sửa thử cho mọi ngôn ngữ ngoặc nhọn làm recall method TypeScript giảm từ 94,2% xuống 89,3% (1.686 file `.ts` của thư mục dự án cá nhân, đo ngoài repo), còn `cs` tăng từ 18,5% lên 92,7% method và từ 86,4% lên 100% type (110 file `.cs`).
- **assumed**, tác động thấp: `extract.ts` và `extract-symbols.ts` không gọi hàm đã sửa, nên không cần nâng `extractorVersion`. Slice 2 kiểm tra bằng `harnix repo-map --refs` trước khi chốt.
- **assumed**, tác động thấp: giữ được complexity dưới 20 bằng profile cấu hình thay vì rẽ nhánh theo ngôn ngữ; lint ở slice 4 xác nhận.

## 3c. Quyết định và rủi ro đã ghi

- `dec-cs-only`: các sửa chỉ bật cho `cs` qua một profile; TS/JS/Java giữ regex cũ.
- `trace-door`: two-way door, một lần revert khôi phục toàn bộ.
- Rủi ro (mỗi cái có tripwire, mitigation, stop condition trong task): `risk-shared-path`, `risk-regex-backtrack`, `risk-extract-cache`.

Bằng chứng bổ sung, không phải check bắt buộc vì dùng repo ngoài: chạy lại phép đo trên `payment-hub` với mục tiêu type recall từ 99% và method recall từ 90%, precision từ 99%; ghi kết quả vào evidence ở bước verify.

## 4. Architectural & Safety Constraints (Ràng buộc Kiến trúc & An toàn)

- Hướng phụ thuộc `commands/configurators -> core -> utils/pure types` giữ nguyên; `outline-brace.ts` chỉ import `src/utils/...` và các file cùng thư mục `repo-map`.
- Imports qua alias `src/...`, không dùng `../`; ESLint: `max-lines` 300, `complexity` 20.
- Không regenerate `test/workflow/behavior-snapshot.golden.json` để qua test.
- Regex mới phải tuyến tính: không có lượng từ lồng nhau gây backtracking bậc hai; có test hiệu năng với một dòng dài bất thường.
- Chỉ đọc file người dùng, không ghi, không mạng, không in đường dẫn tuyệt đối.
- Không thêm config, skill, cờ CLI, dependency hay thay đổi trần token (`dec-token-principles`): chỉ logic TypeScript xác định. Benchmark ghi vào evidence: recall và precision type/method trên `payment-hub`, và tỷ lệ token outline trên token file (đo trước sửa: 4,0% trên `payment-hub`, 1,4% trên `wms`; đo thử sau sửa: 5,5% và 1,6%, tức outline đầy đủ hơn nhưng vẫn rẻ hơn đọc cả file hơn 18 lần).
