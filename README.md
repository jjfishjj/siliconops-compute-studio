# SiliconOps — Compute Studio

繁體中文的本地互動式展示頁，說明 CPU、GPU 與系統設計的取捨。頁面包含 NVIDIA Vera Rubin NVL72 與 DGX Spark 參考情境、CPU/GPU 資源優先度滑桿、工作負載切換，以及技術／基礎設施與供應鏈／法規痛點整理。

## 本機預覽

無需建置工具或套件。於本資料夾執行：

```bash
python3 -m http.server 4173
```

接著在瀏覽器開啟 `http://localhost:4173`。也可直接開啟 `index.html`；推薦使用本機 HTTP server，以便圖片路徑一致。

## 互動方式

- 切換「Vera Rubin NVL72」與「DGX Spark」，比較系統規格與產品圖片。
- 選擇模型訓練、互動推論或資料前處理，再調整 CPU 資源優先度滑桿，觀察 CPU/GPU 示意分配及工作負載提示。
- 滑桿中的 100 點與工作負載比例為教學示意，不是硬體規格、瓦數配置或效能模擬；實務配置應以 profiler、排程器和量測為準。
- 產品規格、新聞來源與日期直接列於頁面「規格與市場訊號」區。

## 專案檔案

- `index.html` — 單頁互動展示（內嵌 CSS/JavaScript，無外部程式庫）
- `assets/vera-rubin-nvl72.jpg` — Vera Rubin NVL72 產品圖
- `assets/dgx-spark.png` — DGX Spark 產品圖
- `preview.png` — 頁面預覽截圖

## 素材與資料來源

產品圖由 NVIDIA 官方產品頁的圖片搜尋結果取得，供本地展示預覽使用。規格來源為 NVIDIA Vera Rubin NVL72、DGX Spark 官方頁及 Vera Rubin NVL72 系統硬體參考架構；市場與基礎設施新聞來源為頁面所列 Reuters 文章。請以官方頁面及原始報導的最新版本為準。
