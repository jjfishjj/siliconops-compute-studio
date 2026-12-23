# SiliconOps — Compute Studio

繁體中文互動展示，說明 CPU、GPU 與系統設計的取捨。包含 NVIDIA Vera Rubin NVL72、DGX Spark 參考情境、CPU/GPU 資源優先度沙盒，以及新的工作負載式算力規劃器。

## 本機預覽

無需建置工具或套件。於本資料夾執行：

```bash
python3 -m http.server 4173
```

接著在瀏覽器開啟 `http://localhost:4173`。推薦使用本機 HTTP server，以便相對路徑的圖片、CSS 與 JavaScript 正確載入。

## 互動方式

- 切換 Vera Rubin NVL72 與 DGX Spark，查看系統規格與產品圖片。
- 使用既有 CPU/GPU 資源優先度沙盒，切換模型訓練、互動推論與資料前處理情境。
- 在「工作負載式算力規劃」區比較 AI 模型訓練、LLM 互動推論及 CPU 密集型資料處理；分別調整 CPU、GPU、記憶體、互連／I/O 的示意配置指數，檢視提示的可能瓶頸與量測方向。
- 選擇不同工作負載時，規劃器會保留目前配置，呈現同一配置在不同情境下的差異；「載入此情境示意起始值」可重設各項滑桿。

## 教學模型限制

規劃器使用 0–100 的各資源軸教學指數、定性需求輪廓與缺口提示門檻，均為解說用途：不同資源軸沒有共同物理單位，也不代表真實硬體規格、實際部署配置、benchmark、效能預測或採購建議。工作負載需求會隨模型、資料、批次、並行策略、系統拓樸與軟體而變。實務瓶頸判斷應使用 profiler／tracing 和實際量測。

## 專案檔案

- `index.html` — 網站內容與既有互動
- `workload-planner.css` — 新規劃區樣式與響應式版面
- `workload-planner.js` — 情境切換、四軸資源滑桿、比較輪廓與瓶頸提示
- `assets/vera-rubin-nvl72.jpg` — Vera Rubin NVL72 產品圖
- `assets/dgx-spark.png` — DGX Spark 產品圖
- `preview.png` — 專案預覽圖

## 素材與資料來源

產品規格來源為 NVIDIA Vera Rubin NVL72、DGX Spark 官方頁及 Vera Rubin NVL72 系統硬體參考架構；市場與基礎設施新聞來源為頁面「規格與市場訊號」區所列 Reuters 文章。產品圖片由 NVIDIA 官方產品頁相關圖片取得，供教育展示使用；請以官方頁面及原始報導的最新版本為準。
