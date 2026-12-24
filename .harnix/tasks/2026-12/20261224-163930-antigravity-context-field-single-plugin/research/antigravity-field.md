# Thử trường context và thư mục plugin (agy 1.6.4, profile tạm, 2026-12-24)

mode: full (hai phiên `agy --print` thật cho mỗi trường)

| Lệnh | Hook được gọi | Context tới model |
|---|---|---|
| `node scripts/exercise-antigravity-hook.mjs --field ephemeralMessage --keep-login` | có, cả 2 phiên | có (trả đúng tiêu đề), exit 0 |
| `node scripts/exercise-antigravity-hook.mjs --field systemMessage` | có, cả 2 phiên | không (trả `NONE`), exit 1 |

Kết luận: tài liệu Antigravity ghi `ephemeralMessage` đã deprecated, nhưng `systemMessage` chưa tới model ở agy 1.6.4. Giữ `ephemeralMessage`. Thử lại khi agy lên bản mới.

Plugin: log của `agy` cho thấy nó cố chuyển `antigravity-cli/plugins` sang `config/plugins` (rename bị "Access is denied" vì đích đã có). Đây là dấu hiệu thư mục CLI là bản cũ. Người dùng không dùng Antigravity Desktop nên không có bằng chứng Desktop; theo ac-2, giữ nguyên cả hai plugin.
