# `harnix tool rules`: kiểm luật dự án tự động

## Vấn đề

Luật kiểu "thư mục A không được import B" hiện chỉ là lời văn trong tài liệu, agent có thể bỏ qua. Archgate biến quyết định thành kiểm tra chạy được, nhưng luật của nó là file mã phải thực thi.

## Kết quả mong muốn

Người dùng khai luật một lần trong một file dữ liệu. Vi phạm thì check đỏ, kèm file, dòng và lý do của luật.

## Hợp đồng

File do người dùng sở hữu: `.harnix/spec/rules.yaml`. Harnix không tự tạo và không sửa.

```yaml
schemaVersion: 1
rules:
  - id: core-no-commands
    reason: Lõi không được phụ thuộc lớp lệnh
    files: ["src/core/**"]
    except: ["src/core/legacy/**"]
    forbidImport: ["src/commands/**", "commander"]
  - id: no-console
    reason: Dùng logger của dự án
    files: ["src/**"]
    forbidText: ["console.log("]
```

- Mỗi luật có đúng một trong hai: `forbidImport` hoặc `forbidText`. Trường lạ, `id` trùng, glob ra ngoài repo là lỗi.
- `forbidImport` đọc JavaScript/TypeScript, C#, Python và PHP. Đường dẫn tương đối được đổi về đường dẫn trong repo; còn lại so nguyên tên, tên con (`a` khớp `a/b` và `a.b`) hoặc glob. Ngôn ngữ khác được nêu trong `unsupported` và kết quả không đạt.
- `forbidText` so chữ nguyên văn, phân biệt hoa thường. Không nhận regex ở bản đầu, để file luật của repo lạ không làm treo máy.
- `harnix tool rules [<path>...] [--changed]`: thoát 0 khi sạch, 1 khi có vi phạm hoặc có file chưa đọc được, 2 khi file luật thiếu hay sai.
- Tối đa 100 luật, 20.000 file, 100 vi phạm được in; vượt giới hạn thì kết quả không đạt và nói rõ.
- `harnix verify-plan` thêm trường `rules` với lệnh kiểm khi file tồn tại. Lúc vào `ready`, một advisory nhắc nếu task chưa có check chạy lệnh đó. Không chặn finish.

## Vì sao không dùng bản đồ repo sẵn có

`extractImports` giữ tối đa 32 import mỗi file, không có số dòng, và `graph.ts` ghép tên gói theo đuôi đường dẫn. Dùng nó để chặn sẽ bỏ sót im lặng và báo nhầm, nên cần bộ đọc import riêng.

## Ngoài phạm vi

Chạy mã trong file luật, regex, tự sinh luật từ learning, tự sửa vi phạm, chặn trong hook.

## Giả định

- `validated`: `yaml` đã là phụ thuộc của gói; glob dùng `globby` sẵn có.
- `assumed`: có ích ngoài JS/TS, nơi ESLint chưa phủ. ac-5 chạy trên fixture C#. Nhu cầu là yếu nhất trong bốn tính năng.
