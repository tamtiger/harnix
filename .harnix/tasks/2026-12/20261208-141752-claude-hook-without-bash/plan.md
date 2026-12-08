# Implementation Plan: Hook Claude không phụ thuộc Git Bash, điểm doctor và provenance

## Execution Slices

### Slice 1: Implementation & Verification
- [ ] [check-suite] Toàn bộ test của dự án phải xanh (Lệnh: `pnpm run test`)
- [ ] [chk-claude-hook] Test hook Claude toàn cục: hình dạng, nhận diện sở hữu, doctor (Lệnh: `pnpm vitest run test/platform/claude-global.test.ts test/unit/core/doctor/claude-hook-shell-finding.test.ts test/workflow/doctor-finding-fixtures-project.test.ts`)
- [ ] [chk-doctor-score] Test điểm doctor xác định, manifest có provenance và đọc bản cũ (Lệnh: `pnpm vitest run test/unit/core/doctor test/unit/core/global/manifest.test.ts test/migration`)
- [ ] [chk-gates] Các test hợp đồng nhanh: tài liệu, hợp đồng đóng băng, kiến trúc (Lệnh: `pnpm test:gates`)

## Guardrails & Invariants
- Duy trì tính tương thích ngược 100% (Backward Compatibility).
- Tuân thủ các quy ước kiến trúc và giới hạn của dự án (AGENTS.md, .harnix/spec/guides/).

## Verification Matrix
| Criterion | Check ID | Command | Scope |
|---|---|---|---|
| ac-1, ac-2, ac-3, ac-4, ac-5, ac-6, ac-7 | check-suite | `pnpm run test` | full |
| ac-1, ac-2, ac-3 | chk-claude-hook | `pnpm vitest run test/platform/claude-global.test.ts test/unit/core/doctor/claude-hook-shell-finding.test.ts test/workflow/doctor-finding-fixtures-project.test.ts` | focused |
| ac-5, ac-6 | chk-doctor-score | `pnpm vitest run test/unit/core/doctor test/unit/core/global/manifest.test.ts test/migration` | focused |
| ac-4, ac-7 | chk-gates | `pnpm test:gates` | focused |
