# NEXT_TASK — GA4 使用成效追蹤補強收尾及後續交付

2026-12-10：本輪 GA4 使用成效追蹤補強（五項新事件埋點、建置測試、Cloudflare 測試站驗證、GA4 管理端五項事件範圍自訂維度設定）已完成實作與驗證，現況停在 `feat/direct-apply-operation-guide-20261031` 待審查狀態。

## 本輪已完成項目
- 新增五項 GA4 前端事件契約與實作：`operation_guide_open`、`video_start`、`application_form_click`、`font_size_change`、`comparison_open`。
- 建置與自動化測試：`node scripts/build.mjs --check`、`node --test tests/*.test.mjs`（80/80 通過）、`node scripts/performance-budget.mjs`、`git diff --check`。
- Cloudflare 測試站（`https://rental-tax-guide-test.pages.dev/`）自動部署與 GA4 隔離驗證（0 筆 GA4/GTM 請求、逐位元一致）。
- GA4 管理端（`G-S891SFSMBH`）新增並複查保存五項事件範圍自訂維度（操作影片版本、申請書表名稱、申請書表類型、申請書表格式、網頁字級大小）。

## 後續待辦（須另行核定執行）
1. 由使用者及 GPT 審查本輪 `feat/direct-apply-operation-guide-20261031` 差異與驗證結果。
2. 核定後將功能分支合併至 `main`。
3. 依最新 `main` 製作包含 V7 影片、六份書表與全部圖片的資訊室正式交付 ZIP。
4. 機關正式站部署後，於正式 GA4 Realtime／報表驗證五項新事件及五項自訂維度實際收件狀況。

前輪任務保留於 [固定 SHA](https://github.com/taipei-tax-lab/taipei-rental-tax-guide/blob/258dbf3adf564d9e562d2c4eff01c6d5ce8b536f/docs/NEXT_TASK.md)。
