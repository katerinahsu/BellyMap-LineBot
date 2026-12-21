
const restaurants = require("./osm-data/restaurants.json");

// 計算兩個座標的直線距離（公尺）
function getDistance(lat1, lon1, lat2, lon2) {
  const toRad = degree => degree * Math.PI / 180;

  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

// 判斷料理種類是否符合
function matchCuisine(restaurant, category) {
  const food = String(category || "不限")
    .replace(/^我想吃/, "")
    .trim()
    .toLowerCase();

  if (food === "不限" || food === "") {
    return true;
  }

  const text = [
    restaurant.name,
    restaurant.cuisine
  ].join(" ").toLowerCase();

  const keywords = {
    "火鍋": [
      "火鍋", "麻辣鍋", "涮涮鍋",
      "hot_pot", "hotpot", "shabu"
    ],
    "燒肉": [
      "燒肉", "烤肉", "barbecue",
      "bbq", "yakiniku"
    ],
    "拉麵": ["拉麵", "ramen"],
    "壽司": ["壽司", "sushi"],
    "披薩": ["披薩", "pizza"],
    "義大利麵": [
      "義大利麵", "pasta", "italian"
    ],
    "韓式": ["韓式", "韓國", "korean"],
    "日式": ["日式", "日本", "japanese"]
  };

  const terms = keywords[food] || [food];

  return terms.some(keyword =>
    text.includes(keyword.toLowerCase())
  );
}

// 搜尋附近餐廳
function searchLocalRestaurants({
  latitude,
  longitude,
  category = "不限",
  radius = 1500,
  limit = 5
}) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    throw new Error("請提供有效的經緯度");
  }

  return restaurants
    .filter(restaurant => {
      const distance = getDistance(
        latitude,
        longitude,
        restaurant.latitude,
        restaurant.longitude
      );

      return (
        distance <= radius &&
        matchCuisine(restaurant, category)
      );
    })
    .map(restaurant => ({
      ...restaurant,
      distance: Math.round(
        getDistance(
          latitude,
          longitude,
          restaurant.latitude,
          restaurant.longitude
        )
      ),
      mapUrl:
        "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(
          `${restaurant.latitude},${restaurant.longitude}`
        )
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

module.exports = { searchLocalRestaurants };
