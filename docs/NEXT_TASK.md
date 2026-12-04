# NEXT_TASK — 2026-12-05 V6 影片整合

狀態：**MEDIA_UPDATED_PENDING_PLAYBACK_REVIEW**。指定分支：`feat/direct-apply-operation-guide-20261031`。

2026-12-05（Asia/Taipei）：使用者已將 V6 女聲 PC／手機影片上傳至既有 R2 `rental-guide-videos-test`，原物件名稱不變。唯讀 API 回讀：PC 21,810,937 bytes、119.6 秒、1920×1080；手機 28,805,138 bytes、116.5 秒、1080×1920；皆 `video/mp4`，2026-12-05 07:21 更新。只更新 `site/media.json` 的 `?v=6`、生成 HTML 與影片回歸基準，保留播放器及所有業務功能；未修改 R2、main、正式站或 CX/GA4。生成器在受限環境以原始程式的渲染邏輯重建，沿用未改資產的現有雜湊，舊基準逐字比對一致，新舊 HTML 僅四處影片網址變更。完整 Node 測試、公開 HTTP Range／瀏覽器播放與實機待驗證；不得以 R2 metadata 或 Pages 部署推定播放成功。

後續：確認 Cloudflare 測試站部署與 V6 播放，依 Workflow 完成 Node 建置、測試及必要播放回歸；既有 iOS／Android／LINE 實機、業務與正式交付待辦仍保留。前輪小幫手任務（含待人工視覺審查）保留於[固定 SHA](https://github.com/taipei-tax-lab/taipei-rental-tax-guide/blob/044f4cde67f3b6453f4681a50dcb83658f3145c1/docs/NEXT_TASK.md)。未授權其他開發。
