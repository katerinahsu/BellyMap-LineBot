
const restaurants = require("./osm-data/restaurants.json");
const markets = require("./osm-data/night-markets.json");

// ========================================
// 字串標準化
// ========================================

function normalize(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .trim();
}

// ========================================
// 計算兩點直線距離
// 只用於初步篩選
// 最終步行距離仍交給 Valhalla
// ========================================

function distanceMeters(a, b) {
  const toRadians = Math.PI / 180;

  const lat1 = Number(a.latitude) * toRadians;
  const lat2 = Number(b.latitude) * toRadians;

  const dLat = lat2 - lat1;

  const dLon =
    (Number(b.longitude) - Number(a.longitude)) *
    toRadians;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) *
    Math.cos(lat2) *
    Math.sin(dLon / 2) ** 2;

  return (
    6371000 *
    2 *
    Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  );
}

// ========================================
// 尋找指定夜市
// ========================================

function findNightMarket(place) {
  const keyword = normalize(place);

  if (!keyword) return null;

  // 優先完全比對
  const exact = markets.find(
    market =>
      normalize(market.name) === keyword
  );

  if (exact) return exact;

  // 再嘗試部分名稱比對
  return (
    markets.find(market => {
      const name = normalize(market.name);

      return (
        name.includes(keyword) ||
        keyword.includes(name)
      );
    }) || null
  );
}

// ========================================
// 搜尋附近夜市的餐飲店家
// ========================================

function searchNightMarketFood({
  latitude,
  longitude,
  place = "",
  radius = 4000,
  limit = 1000
}) {
  const start = {
    latitude: Number(latitude),
    longitude: Number(longitude)
  };

  if (
    !Number.isFinite(start.latitude) ||
    !Number.isFinite(start.longitude)
  ) {
    return [];
  }

  // 如果輸入指定夜市，優先找該夜市
  const namedMarket = findNightMarket(place);

  const eligibleMarkets = namedMarket
    ? [namedMarket]
    : markets
        .map(market => ({
          ...market,
          distance: distanceMeters(start, market)
        }))
        .filter(market =>
          market.distance <= radius
        )
        .sort((a, b) =>
          a.distance - b.distance
        )
        .slice(0, 3);

  const seen = new Set();
  const results = [];

  for (const market of eligibleMarkets) {
    for (const restaurant of restaurants) {
      if (
        !restaurant.name ||
        !Number.isFinite(Number(restaurant.latitude)) ||
        !Number.isFinite(Number(restaurant.longitude))
      ) {
        continue;
      }

      // 搜尋夜市中心附近 450 公尺
      const marketDistance = distanceMeters(
        market,
        restaurant
      );

      if (marketDistance > 450) {
        continue;
      }

      const key = normalize(
        `${restaurant.name}|${restaurant.address}`
      );

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);

      results.push({
        ...restaurant,

        distance: Math.round(
          distanceMeters(start, restaurant)
        ),

        nightMarketName: market.name,

        distanceFromMarket: Math.round(
          marketDistance
        )
      });
    }
  }

  results.sort(
    (a, b) => a.distance - b.distance
  );

  return results.slice(0, limit);
}

module.exports = {
  findNightMarket,
  searchNightMarketFood
};
