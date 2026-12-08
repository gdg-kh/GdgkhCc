# TOOCON 講者報名 Google Apps Script 部署指南

透過本腳本，講者在 `/toocon/apply/` 送出報名後，系統會自動將「表單 `22` 個欄位 + `3600 x 1800` 宣傳圖連結」寫入既有 Google 試算表，並將圓形裁切照片與宣傳圖 `PNG` 存入 Google 雲端硬碟。

## 5 步驟完成綁定

1. **開啟既有試算表**：前往你的「TOOCON 資料」Google 試算表（預設 `SPREADSHEET_ID` 已設定為 `13AmLPJq6HLijfVulM6xKHDjxWC__UoFobqeQmB2-qqo`）。
2. **開啟 Apps Script 編輯器**：上方選單點選「擴充功能 > Apps Script」。
3. **貼上程式碼與設定**：將同資料夾內的 [Code.gs](Code.gs) 完整貼入編輯器中：
   - 確認 `SHEET_NAME` 與你想寫入的分頁名稱一致（若分頁尚不存在，程式會在第一次收到報名時自動建立標準 `23` 欄標題；若既有分頁已有標題列，程式會依標題關鍵字自動對齊欄位寫入，不會破壞舊資料與公式）。
   - 若希望圖片存進特定雲端硬碟資料夾，將該資料夾網址尾端的 ID 填入 `DRIVE_FOLDER_ID`（留空則會自動存放在試算表同一層資料夾）。
4. **部署為網頁應用程式**：
   - 點選右上角「部署 > 新增部署作業」。
   - 類型選擇「網頁應用程式」。
   - 「執行身分」選擇「我」，「誰可以存取」選擇「所有人」。
   - 完成授權後，複製系統產生的網頁應用程式網址（結尾為 `/exec`）。
5. **填入網站設定檔**：開啟 [open-slots.json](../data/open-slots.json)，將剛才複製的網址填入 `gasEndpointUrl` 欄位並提交儲存即可。

> [!TIP]
> 每次新增或關閉開放報名的未來場次，只需編輯 `toocon/data/open-slots.json` 的 `slots` 陣列（修改 `open: true / false` 與場次日期時間），無須重新部署 Apps Script。
