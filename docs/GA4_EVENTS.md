# GA4 現行前端事件契約

2026-11-16：本輪增加以下入口意圖訊號。權威白名單與過濾器為 `assets/js/analytics.js`；10/2 Task 為歷史規格，不代表本輪線上 GA4 驗收。

| 操作 | event_name | service_id | destination_host |
| --- | --- | --- | --- |
| 首頁直接申請入口（含共用首頁區域） | direct_apply_open | 無 | 無 |
| 租金標準試算 | service_entry_click | income_standard_calculate | services.arpa.tpctax.dof.gov.taipei |
| 租金標準申請 | service_entry_click | income_standard_apply | services.arpa.tpctax.dof.gov.taipei |
| 線上申請 | service_entry_click | direct_apply_online | service.taipei |
| 親自申請 | service_entry_click | direct_apply_in_person | tpctax.gov.taipei |
| 郵寄/傳真 | service_entry_click | direct_apply_mail_fax | tpctax.gov.taipei |

沿用既有 `service_id`、`destination_host` custom dimensions，不新增 GA4 管理端設定或 key event。`income_standard` 保留白名單供歷史相容；新版 DOM 不再送整卡事件。其他 audience、plan、guide、CX 事件契約保持原樣。

新訊號只在原生 click 啟用時由共用委派 handler 送一次；鍵盤 Enter、觸控由瀏覽器產生同一個 click，不另綁 touchend 或 keydown。渲染、deep link、reload、history 不記 `direct_apply_open`；再次真實啟用則另記一次。外連 hostname 從實際 href 取得，不傳 URL、query、輸入或表單值。無 gtag 或 gtag 拋錯不影響導覽，不等待事件完成。

這些事件只代表入口點擊／申辦意圖，不代表完成申請。正式 Measurement ID、loader/config 未變。Cloudflare test build 持續移除 loader/config，不發 GA4 網路請求；此次僅以本地 mock gtag 驗證，未查看或修改管理端。見 [11/16 證據](evidence/2026-11-16-entry-redesign/REPORT.md)。

## 2026-12-10 使用成效追蹤補強（新增五項事件）

權威白名單與過濾器維持在 `assets/js/analytics.js` 的 `CONTRACT`，正式 Measurement ID 維持 `G-S891SFSMBH`，既有一〇項事件契約與語意全部保留。

| 事件名稱 | 參數與允許值 | 觸發條件與防重複規則 |
| --- | --- | --- |
| `operation_guide_open` | 無 | 僅在使用者主動點選首頁 `.v2-audience` 內的「操作說明」入口（`[data-entry-page="operation-guide"]`）時送出一次；初始化、自動渲染、重新載入、瀏覽器歷史紀錄（`popstate`/`hashchange`）與 deep link 不發送。 |
| `video_start` | `video_version`: `pc` \| `mobile` | 僅在對應版本 `<video>` 首次實際開始播放（`playing` 事件）時送出一次；播放器初始化、自動選片、`loadedmetadata`、播放失敗、暫停後繼續播放及版本切換本身不重複送出。切換至另一版本並實際開始播放時，另記錄該版本首次播放。 |
| `application_form_click` | `form_id`: `house_use_change` \| `rental_tax_reduction`；`form_type`: `blank` \| `example`；`file_format`: `pdf` \| `odt` | 使用者主動點選直接申請頁的六份書表／填寫範例連結時送出一次。透過模板生成的固定 `data-form`、`data-form-type`、`data-file-format` 屬性識別，不依賴畫面文字或 R2 網址，改為 `./assets/forms/` 相對路徑時仍正常運作。 |
| `font_size_change` | `font_size`: `90` \| `100` \| `125` \| `150`（數值型態） | 僅在使用者主動點選頁首字級按鈕且字級實際發生變更時送出；網頁初始化、`localStorage` 還原、已達上下限（`aria-disabled="true"`）、點擊 `A` 但原字級已為 `100%` 時不發送。 |
| `comparison_open` | 無 | 使用者主動點選任一導向 `#comparison` 的完整比較入口連結時送出一次；初始化、重新載入、歷史紀錄、deep link 及比較頁內下拉選單變更不發送。 |

### GA4 管理端自訂維度（事件範圍 Event scope）

已於 2026-12-10 透過公務帳號 `ct-2306@tpctax.gov.taipei` 登入 GA4 管理端核對資源（Account `410465290`／Property `557079318`／網頁串流 `15940914444`，Measurement ID `G-S891SFSMBH`，串流網址 `https://services.arpa.tpctax.dof.gov.taipei`），原有 10 項事件範圍自訂維度均維持原狀，並新增以下 5 項（重整頁面複查已保存，總數 15 項）：

| 維度顯示名稱 | 範圍 | 事件參數 | 狀態（2026-12-10） |
| --- | --- | --- | --- |
| 操作影片版本 | 事件 | `video_version` | 新增成功 |
| 申請書表名稱 | 事件 | `form_id` | 新增成功 |
| 申請書表類型 | 事件 | `form_type` | 新增成功 |
| 申請書表格式 | 事件 | `file_format` | 新增成功 |
| 網頁字級大小 | 事件 | `font_size` | 新增成功 |

Cloudflare 測試站（`https://rental-tax-guide-test.pages.dev/`）持續於建置期移除 `gtag.js` 與 `G-S891SFSMBH` 設定，實測不發送任何 GA4 請求；正式 GA4 實際收件驗證留待合併 `main` 並部署至機關正式站後進行。
