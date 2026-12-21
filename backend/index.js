require("dotenv").config({ override: true });

const express = require("express");
const line = require("@line/bot-sdk");
const dialogflow = require("@google-cloud/dialogflow");
const crypto = require("node:crypto");

const { recommendRestaurant } = require("./gemini-recommend");
const { geocodeLocation } = require("./restaurant-search");

const {
  resolveCategory,
  isKnownCategory
} = require("./cuisine-filter");


const app = express();
const PORT = Number(process.env.PORT || 3000);
const DRY_RUN = process.env.DRY_RUN === "true";
const PROJECT_ID = process.env.DIALOGFLOW_PROJECT_ID;
const LANGUAGE_CODE = process.env.DIALOGFLOW_LANGUAGE_CODE || "zh-TW";
const CHANNEL_SECRET = process.env.CHANNEL_SECRET;
const CHANNEL_ACCESS_TOKEN = process.env.CHANNEL_ACCESS_TOKEN;

if (!PROJECT_ID || !CHANNEL_SECRET || (!DRY_RUN && !CHANNEL_ACCESS_TOKEN)) {
  console.error("缺少 LINE 或 Dialogflow 環境變數，請檢查 .env");
  process.exit(1);
}

// ========================================
// 1. 初始化
// ========================================

const lineClient = DRY_RUN ? null : new line.messagingApi.MessagingApiClient({
  channelAccessToken: CHANNEL_ACCESS_TOKEN
});

const dfClient = new dialogflow.SessionsClient();
const sessions = new Map();

// 快取已計算過的步行路線
const routeCache = new Map();

const BUDGET_OPTIONS = {
  "200元以下": { min: 0, max: 200 },
  "200-600元": { min: 200, max: 600 },
  "600-1000元": { min: 600, max: 1000 },
  "1000元以上": { min: 1000, max: null }
};

const normalize = value =>
  String(value || "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .trim();

const restaurantKey = r =>
  normalize(`${r.name}|${r.address}`);

const cleanFoodCategory = text =>
  String(text || "不限")
    .replace(/^(?:我想要吃|我想吃|我要吃|想吃)\s*/, "")
    .trim() || "不限";

// ========================================
// 2. 使用者 Session
// ========================================

function getSessionId(event) {
  const s = event.source || {};

  const identity = [
    s.type || "unknown",
    s.groupId || s.roomId || "",
    s.userId || "anonymous"
  ].join(":");

  return crypto
    .createHash("sha256")
    .update(identity)
    .digest("hex")
    .slice(0, 32);
}

function getSession(event) {
  const id = getSessionId(event);

  if (!sessions.has(id)) {
    sessions.set(id, {
      foodCategory: null,
      location: null,
      budget: null,
      step: "start",
      shownRestaurantKeys: [],
      searching: false,
      generation: 0
    });
  }

  return sessions.get(id);
}

function resetSession(session) {
  session.generation++;

  Object.assign(session, {
    foodCategory: null,
    location: null,
    budget: null,
    step: "start",
    shownRestaurantKeys: [],
    searching: false
  });
}

// ========================================
// 3. Dialogflow
// ========================================

async function askDialogflow(event, text) {
  const sessionPath =
    dfClient.projectAgentSessionPath(
      PROJECT_ID,
      getSessionId(event)
    );

  const [response] = await dfClient.detectIntent({
    session: sessionPath,
    queryInput: {
      text: {
        text,
        languageCode: LANGUAGE_CODE
      }
    }
  });

  const result = response.queryResult || {};

  const intent =
    result.intent?.displayName || "Unknown";

  const answer =
    result.fulfillmentText || "我收到你的訊息了。";

  console.log("Dialogflow Intent：", intent);
  console.log("Dialogflow 回覆：", answer);

  return { intent, answer };
}

// ========================================
// 4. LINE 回覆功能
// ========================================

async function replyMessage(replyToken, messages) {
  if (DRY_RUN) {
    console.log(
      "[模擬回覆]",
      JSON.stringify(messages, null, 2)
    );
    return;
  }

  await lineClient.replyMessage({
    replyToken,
    messages
  });
}

async function replyText(replyToken, text) {
  await replyMessage(replyToken, [
    {
      type: "text",
      text: String(text).slice(0, 5000)
    }
  ]);
}

function getRecipient(event) {
  const s = event.source || {};

  return s.type === "user"
    ? (s.userId || null)
    : (s.groupId || s.roomId || null);
}

async function pushMessages(to, messages) {
  if (DRY_RUN) {
    console.log(
      "[模擬推播]",
      JSON.stringify(messages, null, 2)
    );
    return;
  }

  if (!to) {
    throw new Error("找不到 LINE 推播對象");
  }

  await lineClient.pushMessage({
    to,
    messages
  });
}

// ========================================
// 5. 預算按鈕
// ========================================

function createBudgetButtons() {
  return {
    type: "template",
    altText: "請選擇每人用餐預算",
    template: {
      type: "buttons",
      text: "請問你的每人用餐預算是多少？",
      actions: Object.keys(BUDGET_OPTIONS).map(
        value => ({
          type: "message",
          label: value,
          text: value
        })
      )
    }
  };
}

// ========================================
// 6. 長方形「換其他家」按鈕
// ========================================

function createChangeRestaurantButton() {
  return {
    type: "flex",
    altText: "🔄 換其他家",
    contents: {
      type: "bubble",
      size: "mega",
      body: {
        type: "box",
        layout: "vertical",
        paddingAll: "0px",
        contents: [
          {
            type: "box",
            layout: "horizontal",
            backgroundColor: "#E4F3FA",
            cornerRadius: "18px",
            paddingAll: "18px",
            alignItems: "center",
            spacing: "md",
            action: {
              type: "message",
              label: "換其他家",
              text: "換其他家"
            },
            contents: [
              {
                type: "box",
                layout: "vertical",
                width: "64px",
                height: "64px",
                backgroundColor: "#FFFFFF",
                cornerRadius: "18px",
                justifyContent: "center",
                alignItems: "center",
                contents: [
                  {
                    type: "text",
                    text: "🔄",
                    size: "xxl",
                    align: "center"
                  }
                ]
              },
              {
                type: "box",
                layout: "vertical",
                flex: 1,
                spacing: "sm",
                justifyContent: "center",
                contents: [
                  {
                    type: "text",
                    text: "換其他家",
                    weight: "bold",
                    size: "xl",
                    color: "#16476B"
                  },
                  {
                    type: "text",
                    text: "探索更多美食選擇",
                    size: "sm",
                    color: "#56758B",
                    wrap: true
                  }
                ]
              },
              {
                type: "text",
                text: "❯",
                size: "lg",
                color: "#16476B",
                align: "end"
              }
            ]
          }
        ]
      }
    }
  };
}

// ========================================
// 7. 步行路線計算 - Valhalla
// ========================================

// 檢查經緯度是否有效
function validCoordinate(p) {
  return (
    p &&
    p.latitude != null &&
    p.longitude != null &&
    Number.isFinite(Number(p.latitude)) &&
    Number.isFinite(Number(p.longitude)) &&
    Number(p.latitude) >= -90 &&
    Number(p.latitude) <= 90 &&
    Number(p.longitude) >= -180 &&
    Number(p.longitude) <= 180
  );
}

// 使用 OSM 道路與步道資料計算實際步行路線
async function getWalkingRoute(start, end) {
  if (!validCoordinate(start) || !validCoordinate(end)) {
    throw new Error("起點或終點缺少有效經緯度");
  }

  const key = [
    start.latitude,
    start.longitude,
    end.latitude,
    end.longitude
  ]
    .map(v => Number(v).toFixed(5))
    .join(",");

  // 相同起終點不重複查詢
  if (routeCache.has(key)) {
    return routeCache.get(key);
  }

  const controller = new AbortController();

  // 避免公開路線服務卡住
  const timer = setTimeout(
    () => controller.abort(),
    7000
  );

  try {
    const response = await fetch(
      "https://valhalla1.openstreetmap.de/route",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Client-Id": "bellymap-student-project"
        },
        body: JSON.stringify({
          locations: [
            {
              lat: Number(start.latitude),
              lon: Number(start.longitude)
            },
            {
              lat: Number(end.latitude),
              lon: Number(end.longitude)
            }
          ],
          costing: "pedestrian",
          units: "kilometers"
        }),
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `路線 API HTTP ${response.status}`
      );
    }

    const data = await response.json();
    const summary = data.trip?.summary;

    if (
      !summary ||
      !Number.isFinite(summary.length) ||
      !Number.isFinite(summary.time)
    ) {
      throw new Error(
        "路線回覆缺少距離或時間"
      );
    }

    // length 單位為公里
    // time 單位為秒
    const route = {
      meters: Math.round(summary.length * 1000),
      minutes: Math.max(
        1,
        Math.ceil(summary.time / 60)
      )
    };

    // 保留少量快取
    if (routeCache.size >= 150) {
      routeCache.clear();
    }

    routeCache.set(key, route);

    return route;

  } finally {
    clearTimeout(timer);
  }
}

// ========================================
// 8. 為推薦餐廳加入步行距離
// ========================================

async function addWalkingRoutes(
  result,
  location,
  place,
  isCancelled
) {
  if (
    !result.success ||
    !result.recommendations?.length
  ) {
    return;
  }

  let start;

  try {
    // LINE 定位：直接使用經緯度
    // 文字地址：透過 Nominatim 取得經緯度
    start = validCoordinate(location)
      ? {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude)
      }
      : await geocodeLocation(place);

  } catch (error) {
    console.warn(
      "⚠️ 無法取得步行路線起點：",
      error.message
    );
    return;
  }

  // 只計算最終選出的三家餐廳
  for (
    const item of result.recommendations.slice(0, 3)
  ) {
    if (isCancelled()) {
      return;
    }

    const restaurant = item.restaurant;

    try {
      const route = await getWalkingRoute(
        start,
        restaurant
      );

      restaurant.walkingDistance = route.meters;
      restaurant.walkingMinutes = route.minutes;

      console.log(
        `🚶 ${restaurant.name}：步行 ` +
        `${route.meters} 公尺，` +
        `約 ${route.minutes} 分鐘`
      );

    } catch (error) {
      // 路線失敗不影響原本的餐廳推薦
      restaurant.walkingDistance = null;
      restaurant.walkingMinutes = null;

      console.warn(
        `⚠️ ${restaurant.name} 路線無法取得：`,
        error.message
      );
    }
  }
}

// ========================================
// 9. 製作 LINE 推薦訊息
// ========================================

function formatOpeningHours(restaurant) {
  const hours =
    restaurant.openingHours ??
    restaurant.opening_hours ??
    restaurant.opening_hours_text ??
    "";

  if (
    typeof hours !== "string" ||
    !hours.trim()
  ) {
    return "未提供";
  }

  const value = hours.trim();

  if (value === "24/7") {
    return "24 小時營業";
  }

  // 保留原始 OSM 營業時間規則，
  // 避免錯誤解讀星期、跨日或特殊假日
  return value;
}


function createRecommendationMessages(
  result,
  category,
  place,
  budget
) {
  if (
    !result.success ||
    !result.recommendations?.length
  ) {
    return [
      {
        type: "text",
        text: (
          "🍽️ " +
          (result.message ||
            "目前找不到更多符合條件的餐廳。")
        ).slice(0, 5000)
      }
    ];
  }

  const intro = {
    type: "text",
    text: (
      "✨ BellyMap AI 精選推薦\n\n" +
      `🍴 料理：${category}\n` +
      `📍 地點：${place}\n` +
      `💰 每人預算：${budget}\n\n` +
      `本次推薦 ${result.recommendations.length} 家餐廳。\n` +
      "提醒：價格與營業資訊尚未核實。"
    ).slice(0, 5000)
  };

  const items = result.recommendations
    .slice(0, 3)
    .map((item, i) => {
      const r = item.restaurant;

      // 優先顯示實際步行距離
      // 服務無法取得時才顯示直線距離
      const distanceText =
        r.walkingDistance != null
          ? (
            `🚶 步行距離：約 ` +
            `${r.walkingDistance} 公尺\n` +
            `⏱️ 預估步行：約 ` +
            `${r.walkingMinutes} 分鐘\n`
          )
          : (
            `📏 直線距離：約 ` +
            `${r.distance} 公尺` +
            "（步行路線暫不可用）\n"
          );

      return {
        type: "text",
        text: (
          `🍽️ 推薦 ${i + 1}：${r.name}\n\n` +
          `📍 地址：${r.address}\n` +
          distanceText +
          `🍴 料理：${r.cuisine || "未標記"}\n` +
          `💰 價格：待確認\n` +
          `🕒 營業時間：${formatOpeningHours(r)}\n\n` +
          `🗺️ Google Maps 搜尋：\n${r.mapUrl}\n\n`
        ).slice(0, 5000)
      };
    });

  // 最多五則訊息：
  // 摘要 + 三家餐廳 + 換其他家
  return [
    intro,
    ...items,
    createChangeRestaurantButton()
  ];
}

// ========================================
// 10. Gemini + 路線 + LINE 推播
// ========================================


async function sendAIRecommendations(task) {
  const {
    recipient,
    place,
    category,
    budget,
    location,
    session,
    excludeKeys,
    generation
  } = task;

  const MAX_WALKING_METERS = 2000;
  const MAX_WALKING_MINUTES = 20;
  const MAX_RESTAURANTS = 3;
  const MAX_SEARCH_ROUNDS = 3;

  const isCancelled = () =>
    session.generation !== generation;

  // 本輪已檢查或已推薦過的餐廳
  const checkedKeys = new Set(excludeKeys || []);

  // 最終符合步行條件的餐廳
  const qualified = [];

  try {
    // 最多搜尋三輪，避免第一輪都太遠
    for (
      let round = 1;
      round <= MAX_SEARCH_ROUNDS;
      round++
    ) {
      if (isCancelled()) return;

      console.log(
        `========== 第 ${round} 輪步行距離篩選 ==========`
      );

      // 1. OSM + Gemini 推薦候選餐廳
      const result = await recommendRestaurant({
        place,
        category,
        budget,
        location,
        excludeKeys: [...checkedKeys]
      });

      if (isCancelled()) return;

      if (
        !result.success ||
        !result.recommendations?.length
      ) {
        console.log("沒有更多候選餐廳");
        break;
      }

      // 2. 計算實際步行距離與時間
      await addWalkingRoutes(
        result,
        location,
        place,
        isCancelled
      );

      if (isCancelled()) return;

      let newCandidates = 0;

      // 3. 過濾超過步行範圍的餐廳
      for (const item of result.recommendations) {
        const r = item.restaurant;

        const key = restaurantKey(r);

        // 避免重複推薦或重複檢查
        if (checkedKeys.has(key)) continue;

        checkedKeys.add(key);
        newCandidates++;

        const distance = r.walkingDistance;
        const minutes = r.walkingMinutes;

        // 沒有取得實際路線資料，不列入推薦
        if (
          !Number.isFinite(distance) ||
          !Number.isFinite(minutes)
        ) {
          console.log(
            `⚠️ 排除 ${r.name}：無法確認步行路線`
          );
          continue;
        }

        // 符合任一條件即可
        const withinDistance =
          distance <= MAX_WALKING_METERS;

        const withinTime =
          minutes <= MAX_WALKING_MINUTES;

        if (withinDistance || withinTime) {
          qualified.push(item);

          console.log(
            `✅ 符合條件：${r.name}` +
            `，${distance} 公尺` +
            `，${minutes} 分鐘`
          );
        } else {
          console.log(
            `❌ 排除：${r.name}` +
            `，${distance} 公尺` +
            `，${minutes} 分鐘`
          );
        }

        if (
          qualified.length >= MAX_RESTAURANTS
        ) {
          break;
        }
      }

      // 已找到三家符合條件的餐廳
      if (qualified.length >= MAX_RESTAURANTS) {
        break;
      }

      // 沒有新的候選店家，不再搜尋
      if (newCandidates === 0) {
        break;
      }
    }

    if (isCancelled()) return;

    // 4. 整理最終結果
    const finalResult = {
      success: qualified.length > 0,
      recommendations: qualified.slice(
        0,
        MAX_RESTAURANTS
      ),
      message:
        "目前沒有找到步行距離 2 公里以內，" +
        "或預估步行時間 20 分鐘以內，" +
        "且能取得路線資料的餐廳。" +
        "可以更換地點或料理再搜尋。"
    };

    // 5. 製作 LINE 推薦訊息
    const messages = createRecommendationMessages(
      finalResult,
      category,
      place,
      budget
    );

    await pushMessages(recipient, messages);

    if (isCancelled()) return;

    // 6. 只記錄真正傳送給使用者的餐廳
    for (const item of finalResult.recommendations) {
      const key = restaurantKey(item.restaurant);

      if (
        !session.shownRestaurantKeys.includes(key)
      ) {
        session.shownRestaurantKeys.push(key);
      }
    }

    console.log(
      "✅ 符合步行條件的餐廳數量：",
      finalResult.recommendations.length
    );

    console.log(
      "✅ AI 推薦結果已傳送 LINE"
    );

  } catch (error) {
    console.error(
      "❌ 推薦失敗：",
      error.message
    );

    if (!isCancelled()) {
      try {
        await pushMessages(recipient, [
          {
            type: "text",
            text:
              "目前餐廳推薦服務暫時無法使用，" +
              "請稍後再試。"
          }
        ]);
      } catch (pushError) {
        console.error(
          "❌ LINE 推播失敗：",
          pushError.message
        );
      }
    }

  } finally {
    if (!isCancelled()) {
      session.searching = false;
    }
  }
}


// ========================================
// 11. 建立搜尋工作
// ========================================

function buildTask(event, session) {
  return {
    recipient: getRecipient(event),

    place:
      session.location?.address ||
      session.location?.title ||
      "目前位置",

    category:
      cleanFoodCategory(session.foodCategory),

    budget: session.budget.label,

    location: session.location
      ? { ...session.location }
      : null,

    session,

    excludeKeys: [
      ...session.shownRestaurantKeys
    ],

    generation: session.generation
  };
}

async function startSearch(
  event,
  session,
  isAgain = false
) {
  if (session.searching) {
    await replyText(
      event.replyToken,
      "🔍 上一輪推薦還在搜尋中，" +
      "請查看結果後再試。"
    );
    return;
  }

  const task = buildTask(event, session);

  if (!task.recipient) {
    await replyText(
      event.replyToken,
      "無法取得 LINE 接收對象。"
    );
    return;
  }

  session.searching = true;

  try {
    if (isAgain) {
      await replyText(
        event.replyToken,
        "🔄 正在搜尋其他符合條件的餐廳，" +
        "之前推薦過的店家不會再出現。"
      );
    } else {
      await replyText(
        event.replyToken,
        `🍽️ 已收到用餐條件！\n` +
        `料理：${task.category}\n` +
        `地點：${task.place}\n` +
        `預算：${task.budget}\n\n` +
        "🔍 正在搜尋附近餐廳並計算步行路線。"
      );
    }

  } catch (error) {
    session.searching = false;
    throw error;
  }

  // 先回覆使用者，再使用 Push Message
  void sendAIRecommendations(task);
}

// ========================================
// 12. 處理預算選擇
// ========================================

async function handleBudget(
  event,
  session,
  text
) {
  if (
    session.step !== "waiting_budget" ||
    !session.foodCategory ||
    !session.location
  ) {
    await replyText(
      event.replyToken,
      "請先告訴我想吃什麼料理及用餐地點。"
    );
    return;
  }

  if (session.searching) {
    await replyText(
      event.replyToken,
      "正在搜尋上一輪推薦，請稍後再試。"
    );
    return;
  }

  session.budget = {
    label: text,
    ...BUDGET_OPTIONS[text]
  };

  session.step = "ready_to_search";
  session.shownRestaurantKeys = [];
  session.generation++;

  await startSearch(event, session);
}

// ========================================
// 13. 換其他家
// ========================================

async function handleRecommendAgain(
  event,
  session
) {
  if (
    !session.foodCategory ||
    !session.location ||
    !session.budget
  ) {
    await replyText(
      event.replyToken,
      "請先提供料理、地點和預算，" +
      "才能換其他家。\n" +
      "例如：我想吃義大利麵"
    );
    return;
  }

  await startSearch(event, session, true);
}

// ========================================
// 14. 接收文字地點
// ========================================

async function acceptTextLocation(event, session, text) {
  const aliases = {
    "士林捷運站": "捷運士林站",
    "台北車站": "臺北車站",
    "台北101": "臺北101",
    "天母SOGO": "臺北市士林區中山北路六段77號",
    "天母 Sogo": "臺北市士林區中山北路六段77號"
  };

  const place = aliases[text] || text;

  session.location = {
    title: text,
    address: place,
    latitude: null,
    longitude: null,
    type: "text"
  };

  session.step = "waiting_budget";
  session.shownRestaurantKeys = [];

  console.log("✅ 已收到地點：", text);
  console.log("✅ 搜尋使用地點：", place);

  await replyMessage(event.replyToken, [
    {
      type: "text",
      text: `📍 已收到用餐地點：${text}\n接下來請選擇每人預算。`
    },
    createBudgetButtons()
  ]);
}

// ========================================
// 15. 接收 LINE 定位
// ========================================

async function handleLocation(event, session) {
  const {
    title,
    address,
    latitude,
    longitude
  } = event.message;

  if (!session.foodCategory) {
    await replyText(
      event.replyToken,
      "請先告訴我想吃的料理，" +
      "例如「我想吃火鍋」，再傳送定位。"
    );
    return;
  }

  session.location = {
    title: title || "",
    address: address || "",
    latitude,
    longitude,
    type: "coordinates"
  };

  session.step = "waiting_budget";
  session.shownRestaurantKeys = [];

  console.log(
    "LINE 定位：",
    session.location
  );

  await replyMessage(event.replyToken, [
    {
      type: "text",
      text:
        `📍 已收到定位：` +
        `${title || address || "目前位置"}\n` +
        "請選擇預算。"
    },
    createBudgetButtons()
  ]);
}

// ========================================
// 16. 處理文字訊息
// ========================================

async function handleText(event, session) {
  const text = String(
    event.message.text || ""
  ).trim();

  console.log("使用者輸入：", text);

  // 重新開始
  if (
    /^(重新開始|開始新的搜尋|重設|結束)$/.test(text)
  ) {
    resetSession(session);

    await replyText(
      event.replyToken,
      "已清除上一輪條件。\n" +
      "請告訴我想吃什麼料理，" +
      "例如「我想吃火鍋」。"
    );
    return;
  }

  // 換其他家
  if (
    /^(換其他家|換一家|不要這間|再推薦|再換一家)$/.test(text)
  ) {
    await handleRecommendAgain(
      event,
      session
    );
    return;
  }


  // 預算按鈕
  if (
    Object.prototype.hasOwnProperty.call(
      BUDGET_OPTIONS,
      text
    )
  ) {
    await handleBudget(
      event,
      session,
      text
    );
    return;
  }

  // ========================================
  // 優先辨識料理
  // ========================================


  // ========================================
  // 自由輸入料理種類
  // 不需料理選項按鈕
  // ========================================

  // 支援「我想吃日料」、「我要吃火鍋」
  const explicitFood = text.match(
    /^(?:我想要吃|我想吃|我要吃|想吃)\s*(.+)$/
  );

  // 支援單獨輸入「西餐」、「韓式」、「麵」、「飯」



  const directFood =
    (
      isKnownCategory(text) ||
      /^(夜市美食|夜市小吃|夜市|逛夜市)$/.test(text)
    ) &&
    [
      "start",
      "ready_to_search",
      "waiting_location_choice"
    ].includes(session.step);



  const newFood =
    explicitFood?.[1] ||
    (directFood ? text : null);

  if (newFood && newFood.trim()) {
    const food = resolveCategory(newFood);

    resetSession(session);

    session.foodCategory = food;
    session.step = "waiting_location_choice";

    console.log(
      "✅ 自由輸入料理辨識：",
      food
    );

    await replyText(
      event.replyToken,
      `好的！你想吃${food} 🍽️\n` +
      "請問你想使用目前定位嗎？\n\n" +
      "請回覆「好」或「不要」。"
    );

    return;
  }


  // ========================================
  // 優先辨識 好／不要
  // ========================================

  if (
    session.step === "waiting_location_choice"
  ) {
    if (
      /^(好|好的|yes|y|要|使用定位)$/i.test(text)
    ) {
      session.step = "waiting_location";

      await replyText(
        event.replyToken,
        "好的！📍\n" +
        "請點 LINE 聊天室的「＋」，" +
        "選擇「位置資訊」，將目前位置傳給我。"
      );
      return;
    }

    if (
      /^(不要|不|no|n|不用|否)$/i.test(text)
    ) {
      session.step = "waiting_location";

      await replyText(
        event.replyToken,
        "好的！請輸入想用餐的地點，" +
        "例如「台北車站」或「捷運士林站」。"
      );
      return;
    }
  }

  // 等待地址時，直接接受地點文字
  if (
    session.step === "waiting_location" &&
    text.length > 1 &&
    !/^(好|不要|no|yes)$/i.test(text)
  ) {
    await acceptTextLocation(
      event,
      session,
      text
    );
    return;
  }

  // ========================================
  // Dialogflow
  // ========================================

  const { intent, answer } =
    await askDialogflow(
      event,
      text
    );

  if (intent === "Recommend_Again") {
    await handleRecommendAgain(
      event,
      session
    );
    return;
  }

  if (intent === "Food_Category") {
    resetSession(session);

    session.foodCategory =
      cleanFoodCategory(text);

    session.step =
      "waiting_location_choice";

    await replyText(
      event.replyToken,
      `好的！你想吃${session.foodCategory} 🍽️\n` +
      "請問你想使用目前定位嗎？\n" +
      "請回覆「好」或「不要」。"
    );
    return;
  }

  if (
    /^Location_Choice\s*-\s*yes$/i.test(intent)
  ) {
    session.step = "waiting_location";

    await replyText(
      event.replyToken,
      "好的！請點 LINE 聊天室的「＋」，" +
      "選擇「位置資訊」，傳送目前位置給我。"
    );
    return;
  }

  if (
    /^Location_Choice\s*-\s*no$/i.test(intent)
  ) {
    session.step = "waiting_location";

    await replyText(
      event.replyToken,
      "好的！請輸入想用餐的地點，" +
      "例如「台北車站」或「捷運士林站」。"
    );
    return;
  }

  // 避免把料理誤認成地址
  if (intent === "Location_Input") {
    if (!session.foodCategory) {
      await replyText(
        event.replyToken,
        "請先告訴我想吃的料理，" +
        "例如「我想吃義大利麵」。"
      );
      return;
    }

    await acceptTextLocation(
      event,
      session,
      text
    );
    return;
  }

  await replyText(
    event.replyToken,
    answer
  );
}

// ========================================
// 17. LINE 事件處理
// ========================================

async function handleEvent(event) {
  if (
    event.type !== "message" ||
    !event.replyToken
  ) {
    return;
  }

  const session = getSession(event);

  if (event.message.type === "location") {
    return handleLocation(
      event,
      session
    );
  }

  if (event.message.type === "text") {
    return handleText(
      event,
      session
    );
  }

  return replyText(
    event.replyToken,
    "目前請傳送文字或 LINE 位置資訊。"
  );
}

// ========================================
// 18. 網站首頁
// ========================================

app.get("/", (req, res) => {
  res.send("BellyMap Server is running!");
});

// ========================================
// 19. LINE Webhook
// ========================================

app.post(
  "/webhook",
  line.middleware({
    channelSecret: CHANNEL_SECRET
  }),
  async (req, res) => {
    try {
      await Promise.all(
        (req.body.events || []).map(handleEvent)
      );

      res.sendStatus(200);

    } catch (error) {
      console.error(
        "Webhook 發生錯誤：",
        error
      );

      res.sendStatus(500);
    }
  }
);

// ========================================
// 20. 啟動伺服器
// ========================================

app.listen(PORT, () => {
  console.log("=================================");
  console.log("BellyMap 整合伺服器已啟動！");
  console.log(`Port：${PORT}`);
  console.log(`Dialogflow：${PROJECT_ID}`);
  console.log(
    `測試模式：${DRY_RUN ? "開啟" : "關閉"}`
  );
  console.log("=================================");
});
