
const NOMINATIM_URL =
  "https://nominatim.openstreetmap.org/search";

const OVERPASS_URL =
  "https://overpass.osm.ch/api/interpreter";

// 公共服務需要能識別應用程式的聯絡資訊
const CONTACT_EMAIL = process.env.OSM_CONTACT_EMAIL;

const geocodeCache = new Map();
const searchCache = new Map();

let lastGeocodeTime = 0;
let geocodeQueue = Promise.resolve();

const wait = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

// 計算兩個地點之間的直線距離（公尺）
function distanceMeters(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) *
    Math.cos(lat2 * rad) *
    Math.sin(dLon / 2) ** 2;

  return 6371000 * 2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 根據料理種類判斷 OSM 標籤是否匹配
function matchCuisine(restaurant, category) {
  const keyword = String(category || "")
    .replace(/^我想吃/, "")
    .trim()
    .toLowerCase();

  if (!keyword || keyword === "不限") {
    return true;
  }

  const searchableText = [
    restaurant.name,
    restaurant.cuisine
  ].join(" ").toLowerCase();

  const rules = {
    "火鍋": [
      "火鍋", "麻辣鍋", "涮涮鍋",
      "hot_pot", "hotpot", "shabu"
    ],
    "義大利麵": [
      "義大利麵", "pasta", "italian"
    ],
    "披薩": [
      "披薩", "pizza"
    ],
    "拉麵": [
      "拉麵", "ramen"
    ],
    "壽司": [
      "壽司", "sushi"
    ],
    "燒肉": [
      "燒肉", "烤肉", "yakiniku",
      "korean_barbecue", "barbecue"
    ],
    "韓式": [
      "韓式", "韓國", "korean"
    ],
    "日式": [
      "日式", "日本", "japanese"
    ],
    "早餐": [
      "早餐", "breakfast", "brunch"
    ]
  };

  const terms = rules[keyword] || [keyword];

  return terms.some(term =>
    searchableText.includes(term.toLowerCase())
  );
}


const LOCATION_ALIASES = {
  "士林捷運站": "捷運士林站",
  "北車": "台北車站",
  "台北火車站": "台北車站",
  "台北捷運站": "台北車站"
};

function normalizeLocationName(place) {
  const name = String(place || "").trim();

  return LOCATION_ALIASES[name] || name;
}


// 將地點文字轉為經緯度
async function geocodeLocation(place) {
  if (!CONTACT_EMAIL) {
    throw new Error(
      "請先在 .env 設定 OSM_CONTACT_EMAIL"
    );
  }

  const key = normalizeLocationName(place);

  if (!key) {
    throw new Error("請輸入搜尋地點");
  }

  if (geocodeCache.has(key)) {
    return geocodeCache.get(key);
  }

  // 將請求排隊，避免超過 Nominatim 速率限制
  const task = geocodeQueue.then(async () => {
    if (geocodeCache.has(key)) {
      return geocodeCache.get(key);
    }

    const elapsed = Date.now() - lastGeocodeTime;
    if (elapsed < 1100) {
      await wait(1100 - elapsed);
    }

    lastGeocodeTime = Date.now();

    const url = new URL(NOMINATIM_URL);
    url.searchParams.set("q", key + ", 台灣");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "tw");

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          `BellyMapStudentProject/1.0 (${CONTACT_EMAIL})`,
        "Accept": "application/json"
      },
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      throw new Error(
        `地點查詢失敗，HTTP ${response.status}`
      );
    }

    const data = await response.json();

    if (!data.length) {
      throw new Error(
        `找不到地點：${key}，請輸入更完整的地名`
      );
    }

    const result = {
      name: key,
      latitude: Number(data[0].lat),
      longitude: Number(data[0].lon),
      displayName: data[0].display_name
    };

    geocodeCache.set(key, result);
    return result;
  });

  geocodeQueue = task.catch(() => {});
  return task;
}

// 使用 Overpass API 搜尋附近餐廳
async function searchRestaurants({
  location,
  category,
  radius = 1500
}) {
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("搜尋位置的經緯度不正確");
  }

  const safeRadius = Math.min(
    3000,
    Math.max(200, Math.round(radius))
  );

  const key =
    `${latitude},${longitude},${category},${safeRadius}`;

  const cached = searchCache.get(key);

  if (cached && Date.now() - cached.time < 300000) {
    return cached.results;
  }

  const query = `
[out:json][timeout:25];
(
  nwr["amenity"="restaurant"]
    (around:${safeRadius},${latitude},${longitude});
  nwr["amenity"="fast_food"]
    (around:${safeRadius},${latitude},${longitude});
);
out center;
`;

  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: {
      "Content-Type":
        "application/x-www-form-urlencoded",
      "User-Agent":
        `BellyMapStudentProject/1.0 (${CONTACT_EMAIL || "student-demo"})`
    },
    body: new URLSearchParams({
      data: query
    }),
    signal: AbortSignal.timeout(40000)
  });

  if (!response.ok) {
    throw new Error(
      `餐廳 API 暫時無法使用，HTTP ${response.status}`
    );
  }

  const data = await response.json();

  const restaurants = (data.elements || [])
    .map(element => {
      const tags = element.tags || {};

      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;

      if (!tags.name || lat == null || lon == null) {
        return null;
      }

      return {
        id: `${element.type}/${element.id}`,
        name: tags["name:zh"] || tags.name,
        cuisine: tags.cuisine || "",
        address: [
          tags["addr:street"],
          tags["addr:housenumber"]
        ].filter(Boolean).join(" ") || "未提供完整地址",
        latitude: lat,
        longitude: lon,
        distance: Math.round(
          distanceMeters(
            latitude, longitude, lat, lon
          )
        ),
        mapUrl:
          `https://www.openstreetmap.org/` +
          `${element.type}/${element.id}`
      };
    })
    .filter(Boolean)
    .filter(item => matchCuisine(item, category))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5);

  searchCache.set(key, {
    time: Date.now(),
    results: restaurants
  });

  return restaurants;
}

module.exports = {
  geocodeLocation,
  searchRestaurants
};
