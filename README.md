# SiliconOps — Compute Studio

繁體中文互動展示，說明 CPU、GPU 與系統設計的取捨。包含 NVIDIA Vera Rubin NVL72、DGX Spark 參考情境、CPU/GPU 資源優先度沙盒，以及六種工作負載的算力規劃器。

## 本機預覽

無需建置工具或套件。於本資料夾執行：

```bash
python3 -m http.server 4173
```

接著在瀏覽器開啟 `http://localhost:4173`。推薦使用本機 HTTP server，以便相對路徑的圖片、CSS 與 JavaScript 正確載入。

## 互動方式

- 切換 Vera Rubin NVL72 與 DGX Spark，查看系統規格與產品圖片。
- 使用既有 CPU/GPU 資源優先度沙盒，切換模型訓練、互動推論與資料前處理情境。
- 在「工作負載式算力規劃」區比較 AI 模型訓練、LLM 互動推論、CPU 密集型資料處理、RAG 檢索增強生成、模型微調與視覺模型（訓練／推論）。
- 分別調整 CPU、GPU、記憶體、互連／網路、儲存／資料 I/O 五軸的教學配置指數，查看相對需求層級、可能值得檢查的面向及建議量測項目。
- 切換工作負載時會保留目前配置；「套用此情境示意配置」會將滑桿設為該情境的教學示意配置。

## 教學模型限制

規劃器中的 0–100 滑桿是各自獨立的教學配置指數，不是效能、資源占比、瓦數或實際硬體配置；相對低／中／高需求是定性輪廓，不能視為精確效能數字或預測。各資源軸沒有共同物理單位，也不代表真實硬體規格、benchmark、部署建議或採購建議。RAG、微調與視覺工作負載會隨自管或外部服務、模型、資料、批次、並行策略、系統拓樸及軟體而變。實務瓶頸判斷應使用 profiler／tracing 和實際量測。

## 專案檔案

- `index.html` — 網站內容與既有互動
- `workload-planner.css` — 工作負載規劃區樣式與響應式版面
- `workload-planner.js` — 六種情境、五軸配置滑桿、定性比較輪廓與瓶頸提示
- `assets/vera-rubin-nvl72.jpg` — Vera Rubin NVL72 產品圖
- `assets/dgx-spark.png` — DGX Spark 產品圖
- `preview.png` — 專案全頁預覽圖
- `planner-preview.png` — 公開版工作負載規劃區截圖

## 素材與資料來源

產品規格來源為 NVIDIA Vera Rubin NVL72、DGX Spark 官方頁及 Vera Rubin NVL72 系統硬體參考架構；市場與基礎設施新聞來源為頁面「規格與市場訊號」區所列 Reuters 文章。產品圖片由 NVIDIA 官方產品頁相關圖片取得，供教育展示使用；請以官方頁面及原始報導的最新版本為準。
