
const fs = require("node:fs");
const path = require("node:path");

const input = path.join(
  __dirname,
  "osm-data",
  "taiwan-night-markets.geojson"
);

const output = path.join(
  __dirname,
  "osm-data",
  "night-markets.json"
);

if (!fs.existsSync(input)) {
  console.error("找不到夜市 GeoJSON：", input);
  process.exit(1);
}

const geo = JSON.parse(
  fs.readFileSync(input, "utf8")
);

function getPoints(coords, output = []) {
  if (!Array.isArray(coords)) return output;

  if (
    typeof coords[0] === "number" &&
    typeof coords[1] === "number"
  ) {
    output.push(coords);
  } else {
    for (const part of coords) {
      getPoints(part, output);
    }
  }

  return output;
}

const markets = [];
const seen = new Set();

for (const feature of geo.features || []) {
  const p = feature.properties || {};

  const name =
    p["name:zh"] ||
    p.name ||
    p["name:en"];

  if (!name || !/夜市|night\s*market/i.test(name)) {
    continue;
  }

  const points = getPoints(
    feature.geometry?.coordinates
  );

  if (!points.length) continue;

  // 使用地圖幾何的近似中心位置
  const longitude =
    points.reduce((sum, c) => sum + c[0], 0) /
    points.length;

  const latitude =
    points.reduce((sum, c) => sum + c[1], 0) /
    points.length;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    continue;
  }

  const key =
    name.replace(/\s+/g, "") +
    latitude.toFixed(3) +
    longitude.toFixed(3);

  if (seen.has(key)) continue;

  seen.add(key);

  markets.push({
    name,
    latitude,
    longitude
  });
}

fs.writeFileSync(
  output,
  JSON.stringify(markets, null, 2)
);

console.log(
  `✅ 成功建立 ${markets.length} 筆夜市地點資料`
);

console.log(
  markets.slice(0, 10).map(m => m.name)
);
