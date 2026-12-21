
require("dotenv").config({ override: true });

const {
    findNightMarket,
    searchNightMarketFood
} = require("./night-market-search");

const { GoogleGenAI } = require("@google/genai");
const { geocodeLocation } = require("./restaurant-search");
const {
    searchLocalRestaurants
} = require("./local-restaurant-search");

const {
    resolveCategory,
    matchCuisine
} = require("./cuisine-filter");

const MODEL =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const MAX_RECOMMENDATIONS = 3;

const REVIEW_NAMES = new Set([
    "北極光創意料理"
]);

function normalize(value) {
    return String(value || "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "")
        .trim();
}

function restaurantKey(r) {
    return normalize(`${r.name}|${r.address}`);
}

function validRestaurant(r) {
    return Boolean(
        r &&
        typeof r.name === "string" &&
        r.name.trim() &&
        ["restaurant", "fast_food"].includes(r.type) &&
        r.address &&
        r.address !== "地址未提供" &&
        !REVIEW_NAMES.has(r.name.trim()) &&
        Number.isFinite(Number(r.latitude)) &&
        Number.isFinite(Number(r.longitude)) &&
        Number.isFinite(Number(r.distance))
    );
}

// ========================================
// OSM 搜尋 + Gemini 推薦
// ========================================

async function recommendRestaurant({
    place,
    category = "不限",
    budget = "未指定",
    location = null,
    excludeKeys = []
}) {
    const food = resolveCategory(category);

    const hasCoordinates =
        location?.latitude != null &&
        location?.longitude != null &&
        Number.isFinite(Number(location.latitude)) &&
        Number.isFinite(Number(location.longitude));

    const coordinates = hasCoordinates
        ? {
            latitude: Number(location.latitude),
            longitude: Number(location.longitude)
        }
        : await geocodeLocation(place);

    console.log("========== BellyMap AI 推薦 ==========");
    console.log("地點：", place);
    console.log("料理：", food);
    console.log("預算：", budget);

    const excluded = new Set(
        excludeKeys.map(normalize)
    );

    let candidates = [];

    // 先找 1.5 公里，不足再擴大搜尋。
    // 這是候選搜尋半徑，不是最終步行距離。
    for (const radius of [1500, 2500, 4000]) {
        // 先取得不限料理的候選店家，
        // 避免舊搜尋器先排除壽司、拉麵等分類。

        const nearby = food === "夜市美食"
            ? searchNightMarketFood({
                latitude: coordinates.latitude,
                longitude: coordinates.longitude,
                place,
                radius,
                limit: 10000
            })
            : searchLocalRestaurants({
                latitude: coordinates.latitude,
                longitude: coordinates.longitude,
                category: "不限",
                radius,
                limit: 10000
            });

        console.log(
            food === "夜市美食"
                ? `🌙 夜市周邊候選：${nearby.length} 家`
                : `🍽️ 一般餐廳候選：${nearby.length} 家`
        );


        const seen = new Set();
        candidates = [];

        for (const r of nearby) {
            if (!validRestaurant(r)) continue;
            if (
                food !== "夜市美食" &&
                !matchCuisine(r, food)
            ) {
                continue;
            }

            const key = restaurantKey(r);

            if (seen.has(key) || excluded.has(key)) {
                continue;
            }

            seen.add(key);

            const mapUrl =
                "https://www.google.com/maps/search/" +
                "?api=1&query=" +
                encodeURIComponent(
                    `${r.name} ${r.address}`
                );

            candidates.push({
                ...r,
                mapUrl
            });
        }

        candidates.sort(
            (a, b) => a.distance - b.distance
        );

        console.log(
            `半徑 ${radius} 公尺：` +
            `原始 ${nearby.length} 家，` +
            `符合 ${food} 的候選 ${candidates.length} 家`
        );

        if (candidates.length >= MAX_RECOMMENDATIONS) {
            break;
        }
    }

    candidates = candidates.slice(0, 30);

    if (candidates.length === 0) {
        return {
            success: false,
            recommendations: [],
            message:
                `附近找不到符合「${food}」且資料足夠的餐廳。` +
                "可以換料理或地點再試。"
        };
    }

    const count = Math.min(
        MAX_RECOMMENDATIONS,
        candidates.length
    );

    const list = candidates.map((r, i) => ({
        number: i + 1,
        name: r.name,
        address: r.address,
        cuisine: r.cuisine || "未標記",
        distanceMeters: r.distance
    }));

    let picks = [];

    // ========================================
    // Gemini 從 OSM 候選店家挑選
    // ========================================

    try {
        if (!process.env.GEMINI_API_KEY) {
            throw new Error("找不到 GEMINI_API_KEY");
        }

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const prompt = `
你是 BellyMap 美食推薦助手。

使用者選擇的料理：${food}
用餐地點：${place}
每人預算：${budget}

以下是已由 OSM 搜尋及料理分類比對得到的候選餐廳：
${JSON.stringify(list, null, 2)}

請挑選最多 ${count} 家不同餐廳。

規則：
1. 只能選擇清單中的餐廳。
2. 不可以新增不存在的餐廳。
3. 不可以編造地址。
4. 不可以編造價格、評論、Google 星級。
5. 不可以編造營業狀態。
6. 優先考慮料理符合度和距離。
7. 只回傳 JSON。

格式：
{
  "selections": [
    {"number": 1}
  ]
}
`;

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                temperature: 0.2
            }
        });

        const parsed = JSON.parse(
            response.text || "{}"
        );

        if (Array.isArray(parsed.selections)) {
            picks = parsed.selections;
        }

    } catch (error) {
        console.warn(
            "Gemini 暫時無法挑選，改使用 OSM 候選順序：",
            error.message
        );
    }

    // ========================================
    // 驗證 AI 選店，不接受虛構資料
    // ========================================

    const used = new Set();
    const recommendations = [];

    function addRestaurant(index) {
        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= candidates.length ||
            used.has(index)
        ) {
            return;
        }

        used.add(index);

        const r = candidates[index];

        recommendations.push({
            restaurant: r,
            reason:
                `位於搜尋地點附近，` +
                `OSM 料理標籤：${r.cuisine || "未標記"}。` +
                "價格及營業資訊待確認。"
        });
    }

    for (const item of picks) {
        addRestaurant(Number(item?.number) - 1);

        if (recommendations.length >= count) {
            break;
        }
    }

    // AI 沒選滿時，補入現有候選餐廳
    for (
        let i = 0;
        i < candidates.length &&
        recommendations.length < count;
        i++
    ) {
        addRestaurant(i);
    }

    return {
        success: recommendations.length > 0,
        recommendations,
        category: food,
        budget
    };
}

// ========================================
// Terminal 測試
// ========================================

if (require.main === module) {
    recommendRestaurant({
        place: "捷運士林站",
        category: process.argv[2] || "日料",
        budget: "200-600元"
    })
        .then(result => {
            if (!result.success) {
                console.log(result.message);
                return;
            }

            result.recommendations.forEach(
                (item, i) => {
                    const r = item.restaurant;

                    console.log(`\n推薦 ${i + 1}：${r.name}`);
                    console.log("地址：", r.address);
                    console.log("料理：", r.cuisine);
                    console.log("直線距離：", r.distance);
                }
            );
        })
        .catch(error => {
            console.error("推薦失敗：", error.message);
        });
}

module.exports = {
    recommendRestaurant
};
