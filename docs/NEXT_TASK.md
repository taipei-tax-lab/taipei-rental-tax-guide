# NEXT_TASK — 2026-12-09 第六張卡片名稱與頁首字級控制

狀態：**IMPLEMENTED_TEST_SITE_VERIFIED_PENDING_REVIEW**（2026-12-09，Asia/Taipei）。
本輪驗證與限制見 [報告](evidence/2026-12-09-header-font/REPORT.md)。下一項開發需求尚待核定。

指定分支：`feat/direct-apply-operation-guide-20261031`。開工參考 HEAD：`2332250068b247d6baa9cb856be2ca97f60b11d8`；Codex 開工仍須核對即時遠端 HEAD，不可強制覆寫。

## 1. 本輪核定需求

1. 首頁第六張卡片標題精確改成 **「一般出租房屋所得達租金標準」**。保留「試算／申請」兩個既有按鍵、網址、互動、配色、icon 及原卡片高度配置；必要時讓標題自然分兩行，例如「一般出租房屋／所得達租金標準」，確保完整標題沒有被截斷、不造成按鍵變窄至難以操作。只改此入口名稱，不擅改方案政策、FAQ、稅率、日期或外部連結。來源是 `site/template.html`（`index.html` 是生成結果）；注意既有同義文字的測試斷言。
2. 網頁**右上角頁首**新增字級調整控制，與臺北市稅捐稽徵處識別區並列，延續既有深青／淺綠設計及文字按鍵風格。採用三按鍵 **「A−」「A」「A＋」**，分別逐級縮小、回復標準、逐級放大；在旁標示「字級」，並能知道目前級別。預設標準 100%，建議級距 90%、100%、125%、150%，上／下限不可再越界。三個皆為真正可操作的 button，不只裝飾或改動圖示；切換立即生效且不刷新頁面，切換內容路由、返回、重新載入後仍維持選擇（可用 localStorage，儲存失敗時應正常降級）。
3. 尺寸設定應影響本專區主要文字（包含六入口、屋主方案、房客、四方案詳情、比較、FAQ、直接申請書表、操作說明文字及頁尾），**不以 transform:scale 或 CSS zoom** 硬縮放整個頁面，不縮小可點擊目標。根字級／rem 相依的既有樣式須確實量測，並避免干擾 Dialogflow Messenger vendor Shadow DOM、輸入框、短窗關閉以及右下角已核定 150px／132px 角色立繪；若技術上無法完全隔離，明確記載取捨並以實測驗證，不得犧牲聊天關閉及必要入口可點擊性。
4. 手機、平板頁首應合理換行：桌機控制在右上角；手機狹寬可改在機關識別下方靠右或另列，**不得**與標誌／專區名稱重疊、擠壓或產生水平捲動。保留既有頁首高度自適應，不改動 Hero 背景或入口順序。

## 2. UI 與無障礙驗收

- 參照現有按鍵配色：淺綠底／深綠字，選用狀態明確、hover/focus 可辨，觸控目標至少 44×44 CSS px，字級按鍵各自有明確的 `aria-label`（縮小字級／恢復標準字級／放大字級），當前級別以有意義的文字或 `aria-live` 提供回饋；不可只用色彩表示狀態。鍵盤 Tab、Enter、Space 均能操作，焦點可見；達上限或下限時適度 disabled，功能與提示一致。
- 檢查 320、375／390、414、701／768、1024、1440px，以及 844×390 橫向；所有主要路由及字級四級，並納入瀏覽器 200% zoom／預設文字放大的風險組合。確認卡片、頁首與書表不遮擋、截斷、橫溢出，尤其第六卡長標題與試算／申請按鈕均可操作。不可只驗 `scrollWidth`，還須檢查實際文字盒、操作 hit-test 與 tab 順序。
- 不改 GA4 事件定義／Measurement ID，字級切換本輪無須新增 GA4 事件。保留歷史／深層連結／回上一頁、選擇中的屋主／房客狀態、比較與影片、六書表、原有 Messenger 的可開關和避擋策略。避免把字級調整加入瀏覽器 history。

## 3. 技術與工作界線

- 先讀 `AGENTS.md`、`README.md`、`docs/PROJECT_WORKFLOW.md`、`docs/PROJECT_STATE.md`，確認原分支 HEAD 與工作樹狀態；實作於已授權的 `feat/direct-apply-operation-guide-20261031`，不要新建分支或重置未提交工作。
- 優先修改 `site/template.html`、`assets/css/guide-v2.css`、合適的前端 JS 來源，必要時增加獨立字級模組並按既有 `scripts/build.mjs` 的 hash／白名單完整接入。修改後必須 `npm run build` 重建 `index.html`。不得只改生成產物；若新增 JS／CSS，須同步更新 `scripts/build-pages-test.mjs` 的 Pages 白名單與相關測試。
- 依 Workflow 完成 `node scripts/build.mjs --check`、`npm test`、performance budget、Pages 測試包、RWD／真實點擊回歸，正常 TLS 驗證測試站的版本／資產與 GA4 隔離。若已有 V6 操作影片尚待播放驗收，不得因此輪改壞影片來源或誤稱前輪 V6 已完成實機驗收。
- 更新 `docs/NEXT_TASK.md`、`docs/PROJECT_STATE.md`、`docs/WORKLOG.md` 與文字／JSON 測試報告。畫面截圖、錄屏只能存在被忽略的 `.preview/`，不得提交 GitHub。
- 完成後 Commit／Push 原分支，確認 Cloudflare 測試站建置結果，回報精確 SHA、功能及 RWD／實際按鍵測試證據和未驗證事項。**不合併 main、不正式部署、不改 R2、CX、GA4、GitHub Pages 或 Cloudflare 設定。**

## 4. 前輪未結案事項（延續，不是本輪新開發範圍）

前輪 V6 操作影片整合與回歸規格保存在[本輪開工前 NEXT_TASK](
https://github.com/taipei-tax-lab/taipei-rental-tax-guide/blob/2332250068b247d6baa9cb856be2ca97f60b11d8/docs/NEXT_TASK.md)；V6 測試站播放及實機核對仍按前輪證據獨立判斷。右下角角色比例、現有書表／影片、GitHub Pages 暫維持現況、未來 Repo 私有化／Cloudflare 託管、機關正式交付包，以及既有外站業務 URL／iOS／Android／LINE／真實 CX 驗收，均不因本輪文字與 UI 修正而視為完成。
