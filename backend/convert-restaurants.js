
const fs = require("node:fs");
const path = require("node:path");

const inputPath = path.join(
  __dirname, "osm-data", "taiwan-food.geojson"
);

const outputPath = path.join(
  __dirname, "osm-data", "restaurants.json"
);

const allowedTypes = new Set([
  "restaurant",
  "fast_food",
  "food_court",
  "cafe"
]);

// 取得地點座標
function getCoordinates(geometry) {
  if (!geometry || !geometry.coordinates) {
    return null;
  }

  if (geometry.type === "Point") {
    return geometry.coordinates;
  }

  // 對面狀的餐廳使用座標範圍中心點
  const points = [];

  function collect(value) {
    if (
      Array.isArray(value) &&
      value.length >= 2 &&
      typeof value[0] === "number" &&
      typeof value[1] === "number"
    ) {
      points.push(value);
    } else if (Array.isArray(value)) {
      value.forEach(collect);
    }
  }

  collect(geometry.coordinates);

  if (points.length === 0) {
    return null;
  }

  const lngs = points.map(p => p[0]);
  const lats = points.map(p => p[1]);

  return [
    (Math.min(...lngs) + Math.max(...lngs)) / 2,
    (Math.min(...lats) + Math.max(...lats)) / 2
  ];
}

function main() {
  console.log("正在讀取台灣餐飲資料...");

  const geojson = JSON.parse(
    fs.readFileSync(inputPath, "utf8")
  );

  const restaurants = [];

  for (const feature of geojson.features || []) {
    const p = feature.properties || {};

    if (!allowedTypes.has(p.amenity)) {
      continue;
    }

    const name = p["name:zh"] || p.name;

    if (!name) {
      continue;
    }

    const coordinates = getCoordinates(
      feature.geometry
    );

    if (!coordinates) {
      continue;
    }

    const [longitude, latitude] = coordinates;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      continue;
    }

    restaurants.push({
      name,
      type: p.amenity,
      cuisine: p.cuisine || "",
      address: [
        p["addr:city"],
        p["addr:district"],
        p["addr:street"],
        p["addr:housenumber"]
      ].filter(Boolean).join(" ") || "地址未提供",
      latitude,
      longitude,
      openingHours: p.opening_hours || "",
      website: p.website || ""
    });
  }

  fs.writeFileSync(
    outputPath,
    JSON.stringify(restaurants, null, 2),
    "utf8"
  );

  console.log("========== 轉換完成 ==========");
  console.log("餐飲地點數量：", restaurants.length);
  console.log("輸出位置：", outputPath);
  console.log("資料來源：© OpenStreetMap contributors");

  console.log("\n前 3 筆範例：");
  console.log(restaurants.slice(0, 3));
}

main();
