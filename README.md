# BellyMap 食在必行

**AI-powered restaurant recommendation LINE Bot｜LINE 智慧美食推薦機器人**

東吳大學｜互動科技期末專題｜第 26 組｜2026

BellyMap 是一款結合自然語言理解、生成式 AI 與地理資訊的 LINE 聊天機器人。使用者透過對話提供想吃的料理、地點與預算偏好，系統從 OpenStreetMap 的既有店家資料挑選候選餐廳，再計算步行路線，推薦最多三家符合步行條件的餐廳。

本專題以免綁信用卡、使用免費資源完成原型為設計目標，並以可查詢的地圖資料限制 AI 的推薦範圍，降低憑空生成店家名稱或地址的風險。

## 專題成果 | Project materials

- [期末發表簡報 | Presentation](docs/presentation.pdf)
- [專題海報 | Poster](docs/poster.pdf)

課程報告影片依授課要求不對外公開。簡報及海報收錄實際 LINE 操作畫面。

## 主要功能 | Features

| 功能 | 說明 |
| --- | --- |
| 多輪自然語言對話 | Dialogflow ES 辨識 Intent，Node.js 管理對話狀態及歷史推薦 |
| 料理分類 | 自訂分類與關鍵字正規化，例如火鍋、拉麵、義大利麵、夜市美食 |
| 兩種定位方式 | 支援 LINE 位置分享及手動輸入地點，文字地址透過 Nominatim 轉換座標 |
| 四段預算偏好 | NT$200 以下、200–600、600–1,000、1,000 以上；收集偏好，並非實際價格驗證 |
| AI 推薦 | Gemini 從 OSM 候選清單挑選餐廳，後端驗證回傳的候選編號；AI 失敗時可使用原候選排序 |
| 步行路線篩選 | Valhalla 計算預估距離與時間，接受距離 ≤ 2 公里或時間 ≤ 20 分鐘的候選；無法取得路線則排除 |
| 結果呈現 | 最多三家，提供店名、地址、步行距離／時間及 Google Maps 搜尋連結 |
| 換其他家 | 保留原本條件，排除本次對話已推薦的店家 |
| 夜市搜尋 | 以本地夜市位置與附近餐飲資料搜尋候選 |

## 系統架構 | Architecture

```mermaid
flowchart TD
    U[LINE 使用者] --> L[LINE Messaging API]
    L --> N[ngrok HTTPS Webhook]
    N --> B[Node.js / Express]
    B <--> D[Dialogflow ES]
    B --> C[料理分類與 Session 管理]
    C --> G[Nominatim 地點轉座標]
    C --> O[本地 OSM 餐廳及夜市 JSON]
    G --> O
    O --> A[Gemini 候選餐廳挑選]
    A --> V[Valhalla 步行路線與篩選]
    V --> B
    B --> L
```

### 技術堆疊 | Tech stack

| 技術 | 用途 |
| --- | --- |
| JavaScript、Node.js、Express | 後端服務、Session 管理與 Webhook |
| LINE Messaging API / LINE Bot SDK | 接收訊息與位置、回傳推薦 |
| Dialogflow ES | Intent、Entity、Parameter 與語意辨識 |
| Google Gemini API | 候選餐廳輔助篩選 |
| OpenStreetMap、Osmium Tool | 開放地圖資料與餐飲／夜市資料前處理 |
| Nominatim | 地點名稱轉換為座標 |
| Valhalla | 步行路徑計算 |
| ngrok | 本機伺服器的 HTTPS 通道 |

## 個人貢獻 | My contributions

**徐蓓妤 — 後端部署與系統串接（Backend deployment & integration）**

- 負責 LINE Messaging API 與 Node.js / Express 後端整合及部署測試。
- 處理 LINE Webhook、Channel Access Token 驗證及相關 API 串接問題。
- 排查 LINE HTTP 401、Webhook 回傳錯誤與 Cloudflare Tunnel 連線限制，最後改以 ngrok 建立可供 LINE 呼叫的 HTTPS 通道。
- 透過 Terminal 日誌與反覆實機測試，確認後端訊息收發與整體服務流程。

共同開發者：劉永琦（AI 串接）。料理分類、OSM 候選資料、Gemini 輔助篩選、步行路線和推薦流程為小組專題成果。

## 實作重點 | Engineering highlights

- **Grounded recommendations：** 由 OSM 提供實際候選餐廳，Gemini 回傳候選編號而非自行編造餐廳資訊，後端驗證選取範圍及重複項目。
- **Walkability：** 直線距離僅用於初步搜尋，實際推薦另經 Valhalla 步行路徑篩選。
- **Session-based interaction：** 料理、地點、預算與已推薦店家保存在對話 Session 中，支援條件保留與重新推薦。
- **Resilience：** Gemini API 暫時失敗時，改用 OSM 候選順序；路線查詢失敗的候選不列入最終推薦。

課程報告記錄的開發資料快照約有 51,729 筆餐飲相關紀錄；此數量並非目前 OSM 資料的即時筆數，也未包含於本 repository。

## 專案結構 | Repository structure

```text
BellyMap-LineBot/
├── README.md
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── .gitignore
│   ├── index.js
│   ├── gemini-recommend.js
│   ├── cuisine-filter.js
│   ├── restaurant-search.js
│   ├── local-restaurant-search.js
│   ├── night-market-search.js
│   ├── convert-restaurants.js
│   ├── build-night-markets.js
│   ├── package.json
│   └── package-lock.json
├── dialogflow/
│   └── bellymap-dialogflow-agent.zip
└── docs/
    ├── presentation.pdf
    └── poster.pdf
```

## 執行方式 | Local setup

這是課程專題原始碼展示版本，不是已部署的公共服務。執行前須自行取得 LINE／Google Cloud 憑證及 OSM 資料。

### 1. 安裝依賴

使用符合 `package-lock.json` 中依賴版本需求的 Node.js 環境。

```bash
cd backend
npm ci
cp .env.example .env
```

### 2. 設定環境變數

編輯本機 `backend/.env`，填入自己的 LINE Channel Secret、Channel Access Token、Dialogflow ES 所在的 Google Cloud 專案 ID、Gemini API Key，以及 Nominatim 使用的聯絡 Email。PORT 預設為 3000，語系預設 zh-TW。

Dialogflow 使用 Google Cloud Application Default Credentials (ADC)；本機開發可參考 [Google Cloud ADC 文件](https://docs.cloud.google.com/docs/authentication/provide-credentials-adc)。如已安裝並設定 Google Cloud CLI，可依帳號權限執行 `gcloud auth application-default login`，並確認具備 Dialogflow API 所需權限。

請勿將 `.env` 或任何雲端憑證提交至 GitHub。

### 3. 設定 Dialogflow ES

在 Dialogflow ES 的測試 Agent 匯入 `dialogflow/bellymap-dialogflow-agent.zip`，設定相應 Google Cloud 專案並確認意圖及實體。公開匯出檔已清空敏感疑慮欄位 `secondaryKey`，保留 Intent 和 Entity；清理後的重新匯入尚未進行實機驗證。請在新建或測試 Agent 上操作，不要覆寫原本運作中的 Agent。

參考：[Dialogflow ES Agent settings — Export and import](https://docs.cloud.google.com/dialogflow/es/docs/agents-settings#export_and_import)。

### 4. 準備 OSM 資料

大型資料沒有包含在本 repository，而後端會直接載入兩個 JSON，因此需在啟動前取得或重建：

```text
backend/osm-data/
├── taiwan-food.geojson
├── taiwan-night-markets.geojson
├── restaurants.json
└── night-markets.json
```

若已有原始專案資料，只需將原本的 `restaurants.json` 和 `night-markets.json` 複製到上述位置。若從原始 GeoJSON 重新建立，請使用課程專題的 OSM 台灣圖資流程：以 Osmium Tool 篩選餐廳（restaurant、fast_food、food_court、cafe）及夜市相關地點，匯出為對應 GeoJSON，再於 backend 目錄執行：

```bash
node convert-restaurants.js
node build-night-markets.js
```

完整的原始 PBF 與 Osmium 擷取參數未隨本公開版本提供；新資料快照可能與課程展示不同。詳細指令可參考 [Osmium tags-filter 文件](https://docs.osmcode.org/osmium/latest/osmium-tags-filter.html) 及 [Osmium Tool](https://osmcode.org/osmium-tool/)。

### 5. 啟動本機後端及 LINE Webhook

```bash
node index.js
```

預設本機服務在 `http://localhost:3000/`，正常啟動會回傳 `BellyMap Server is running!`。

另開一個 Terminal，使用自己的 ngrok 帳號及設定啟動：

```bash
ngrok http 3000
```

將實際 HTTPS 公開網址加上 `/webhook` 填至 LINE Developers 的 Webhook URL，啟用 Webhook 並透過自己的測試 LINE Bot 驗證。若更改 PORT，ngrok 也需使用相同埠號。外部 API、模型與免費服務額度可能隨供應商調整。

## 限制與未來方向 | Limitations & future work

- OSM 的價格、營業狀態、星等與評論資料未經即時商家驗證；不宣稱提供真實價格篩選或 Google 評價。
- 地圖資料可能缺漏或過期；步行時間為路由服務估算，並非實際行走保證。
- 原型依賴外部 API 與本機資料；公共服務及免費額度可能影響可用性。
- 未來可評估商業店家資料查證、雲端部署或自架路由、推薦圖卡與使用者回饋。上述為未實作方向。

## English summary

BellyMap is a university team project that integrates LINE Messaging API, Node.js/Express, Dialogflow ES, Gemini, OpenStreetMap and Valhalla. It collects cuisine, location and budget preferences, selects existing restaurant candidates from OSM, and recommends up to three venues that meet its walking-distance or duration criteria. The backend supports conversational state management, alternative recommendations and night-market search.

My role focused on backend deployment, webhook and messaging integration, API troubleshooting, HTTPS tunneling and end-to-end testing. The project uses freely accessible resources for its prototype while acknowledging the limitations of unverified restaurant prices, opening hours, ratings and reviews.

## 資料來源 | Attribution

- © OpenStreetMap contributors — [OpenStreetMap copyright and license](https://www.openstreetmap.org/copyright).
- 使用公開地理資訊及路由服務時，請遵循各服務的使用政策及資料授權條款。
- 課程專題為小組成果，公開展示及再利用應尊重共同開發者權利。
