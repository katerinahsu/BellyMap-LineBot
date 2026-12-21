
const GROUPS = {

  // =====================================
  // 各國料理
  // =====================================

  "日式料理": {
    aliases: ["日料", "日式", "日本料理", "和食", "日本餐"],
    tags: [
      "japanese", "sushi", "ramen", "udon",
      "soba", "yakiniku", "yakitori",
      "tempura", "donburi", "teppanyaki",
      "okonomiyaki"
    ],
    names: [
      "日式", "日本料理", "壽司", "拉麵",
      "烏龍麵", "丼飯", "燒肉", "串燒",
      "天婦羅", "居酒屋", "大阪燒"
    ]
  },

  "西餐": {
    aliases: ["西式", "西式料理", "歐美料理", "西洋料理"],
    tags: [
      "western", "italian", "french", "american",
      "european", "mediterranean", "steak",
      "steak_house", "burger", "pizza", "pasta",
      "spanish", "greek"
    ],
    names: [
      "義大利麵", "義式", "西餐", "牛排",
      "漢堡", "披薩", "pizza", "pasta",
      "西式餐廳", "地中海料理"
    ]
  },

  "中式料理": {
    aliases: ["中式", "中餐", "中國菜", "中華料理"],
    tags: [
      "chinese", "sichuan", "cantonese",
      "hunan", "shanghai", "dim_sum",
      "dumpling", "beijing", "hotpot"
    ],
    names: [
      "中式", "中華料理", "川菜", "粵菜",
      "湘菜", "熱炒", "水餃", "小籠包",
      "上海菜", "北京烤鴨"
    ]
  },

  "台式料理": {
    aliases: [
      "台式", "台菜", "臺菜", "台灣料理",
      "臺灣料理", "台灣小吃", "古早味"
    ],
    tags: ["taiwanese", "regional", "local", "minnan"],
    names: [
      "台菜", "臺菜", "台式", "古早味",
      "滷肉飯", "肉燥飯", "雞肉飯",
      "蚵仔煎", "小吃", "熱炒"
    ]
  },

  "韓式料理": {
    aliases: ["韓式", "韓料", "韓國料理", "韓餐"],
    tags: [
      "korean", "korean_barbecue",
      "bibimbap", "bulgogi"
    ],
    names: [
      "韓式", "韓國料理", "韓式烤肉",
      "韓式炸雞", "石鍋拌飯", "部隊鍋",
      "豆腐鍋"
    ]
  },

  "泰式料理": {
    aliases: ["泰式", "泰料", "泰國料理", "泰餐"],
    tags: ["thai", "pad_thai", "tom_yum"],
    names: [
      "泰式", "泰國料理", "泰味",
      "打拋", "泰式炒河粉", "月亮蝦餅"
    ]
  },

  "越式料理": {
    aliases: ["越式", "越南料理", "越南菜", "越南餐"],
    tags: ["vietnamese", "pho", "banh_mi"],
    names: [
      "越式", "越南", "河粉",
      "越南法國麵包", "越南春捲"
    ]
  },

  "印度料理": {
    aliases: ["印度", "印度餐", "印度菜", "印度咖哩"],
    tags: [
      "indian", "south_indian",
      "north_indian", "indian_chinese"
    ],
    names: [
      "印度", "印度咖哩", "indian",
      "tandoori", "biryani", "masala", "naan"
    ]
  },

  "墨西哥料理": {
    aliases: [
      "墨西哥", "墨西哥菜", "墨西哥餐",
      "墨式料理", "墨式"
    ],
    tags: [
      "mexican", "tex-mex", "tex_mex",
      "taco", "tacos", "burrito"
    ],
    names: [
      "墨西哥", "mexican", "taco",
      "burrito", "tex-mex", "塔可"
    ]
  },

  "美式料理": {
    aliases: ["美式", "美式餐廳", "美國料理"],
    tags: [
      "american", "burger", "steak",
      "barbecue", "sandwich", "wings"
    ],
    names: [
      "美式", "美國餐廳", "漢堡",
      "牛排", "美式烤肉", "美式炸雞"
    ]
  },

  "義式料理": {
    aliases: ["義式", "義大利料理", "義大利菜", "意式"],
    tags: ["italian", "pizza", "pasta", "risotto"],
    names: [
      "義式", "義大利", "pasta",
      "pizza", "燉飯", "披薩"
    ]
  },

  "法式料理": {
    aliases: ["法式", "法國料理", "法餐"],
    tags: ["french", "crepe"],
    names: [
      "法式", "法國餐廳", "法國料理", "可麗餅"
    ]
  },

  "港式料理": {
    aliases: [
      "港式", "香港料理", "港點",
      "港式飲茶", "港式茶餐廳"
    ],
    tags: ["cantonese", "dim_sum", "hong_kong"],
    names: [
      "港式", "香港", "茶餐廳", "港點",
      "燒臘", "叉燒", "菠蘿油", "飲茶"
    ]
  },

  "南洋料理": {
    aliases: ["南洋", "東南亞料理", "東南亞菜"],
    tags: [
      "thai", "vietnamese", "malaysian",
      "indonesian", "singaporean", "filipino"
    ],
    names: [
      "南洋", "泰式", "越南",
      "馬來西亞", "印尼", "新加坡"
    ]
  },

  "地中海料理": {
    aliases: ["地中海", "地中海餐"],
    tags: [
      "mediterranean", "greek",
      "turkish", "lebanese"
    ],
    names: [
      "地中海", "希臘料理", "土耳其料理"
    ]
  },

  "土耳其料理": {
    aliases: ["土耳其", "土耳其餐"],
    tags: ["turkish", "kebab", "doner"],
    names: [
      "土耳其", "烤肉捲", "kebab", "doner"
    ]
  },

  // =====================================
  // 主食與餐點
  // =====================================

  "火鍋": {
    aliases: [
      "鍋物", "涮涮鍋", "麻辣鍋",
      "小火鍋", "麻辣火鍋"
    ],
    tags: [
      "hotpot", "hot_pot",
      "shabu_shabu", "shabu-shabu"
    ],
    names: [
      "火鍋", "鍋物", "涮涮鍋",
      "麻辣鍋", "小火鍋", "石頭火鍋"
    ]
  },

  "燒烤": {
    aliases: ["烤肉", "燒肉", "串燒", "bbq", "炭烤"],
    tags: [
      "barbecue", "bbq", "grill",
      "yakiniku", "yakitori", "korean_barbecue"
    ],
    names: [
      "燒烤", "烤肉", "燒肉", "串燒",
      "炭烤", "烤串"
    ]
  },

  "麵類": {
    aliases: ["麵", "麵食", "麵店", "吃麵"],
    tags: [
      "noodle", "noodles", "ramen", "udon",
      "soba", "pasta", "rice_noodle",
      "pho", "laksa"
    ],
    names: [
      "拉麵", "牛肉麵", "義大利麵",
      "烏龍麵", "陽春麵", "乾麵",
      "麵館", "麵店", "米粉", "河粉"
    ]
  },

  "飯類": {
    aliases: ["飯", "米飯", "飯食", "吃飯", "飯料理"],
    tags: [
      "rice", "fried_rice", "donburi",
      "beef_bowl", "curry", "bento",
      "bibimbap", "rice_bowl", "risotto"
    ],
    names: [
      "丼飯", "蓋飯", "炒飯", "燴飯",
      "咖哩飯", "便當", "飯盒",
      "滷肉飯", "燉飯", "雞肉飯"
    ]
  },

  "壽司": {
    aliases: ["寿司", "握壽司", "迴轉壽司"],
    tags: ["sushi"],
    names: ["壽司", "寿司", "鮨", "迴轉壽司"]
  },

  "拉麵": {
    aliases: ["日式拉麵", "拉面"],
    tags: ["ramen"],
    names: ["拉麵", "拉面", "ramen"]
  },

  "義大利麵": {
    aliases: ["義麵", "義式麵", "pasta", "意大利麵"],
    tags: ["pasta", "italian"],
    names: ["義大利麵", "義式麵", "pasta"]
  },

  "牛肉麵": {
    aliases: ["紅燒牛肉麵", "清燉牛肉麵"],
    tags: ["beef_noodle", "beef_noodle_soup"],
    names: ["牛肉麵", "牛肉面"]
  },

  "披薩": {
    aliases: ["pizza", "比薩"],
    tags: ["pizza", "italian_pizza"],
    names: ["披薩", "比薩", "pizza"]
  },

  "牛排": {
    aliases: ["排餐", "steak"],
    tags: ["steak", "steak_house"],
    names: ["牛排", "排餐", "steak"]
  },

  "漢堡": {
    aliases: ["burger", "漢堡店"],
    tags: ["burger"],
    names: ["漢堡", "burger"]
  },

  "炸雞": {
    aliases: ["雞排", "炸物", "fried chicken"],
    tags: ["chicken", "fried_chicken", "wings"],
    names: [
      "炸雞", "雞排", "鹽酥雞",
      "雞翅", "fried chicken"
    ]
  },

  "咖哩": {
    aliases: ["咖哩飯", "日式咖哩", "印度咖哩"],
    tags: ["curry", "japanese_curry", "indian_curry"],
    names: ["咖哩", "咖喱", "curry"]
  },

  "丼飯": {
    aliases: ["日式丼飯", "蓋飯"],
    tags: ["donburi", "beef_bowl", "rice_bowl"],
    names: ["丼飯", "蓋飯", "牛丼", "親子丼"]
  },

  "水餃": {
    aliases: ["餃子", "鍋貼", "煎餃"],
    tags: ["dumpling", "dumplings", "gyoza"],
    names: ["水餃", "餃子", "鍋貼", "煎餃"]
  },

  "海鮮": {
    aliases: ["海鮮料理", "海產", "海鮮餐廳"],
    tags: ["seafood", "fish", "fish_and_chips"],
    names: ["海鮮", "海產", "漁港", "鮮魚", "魚市場"]
  },

  "便當": {
    aliases: ["便當店", "餐盒", "飯盒", "健康餐盒"],
    tags: ["bento", "lunch_box", "rice_box"],
    names: ["便當", "飯盒", "餐盒", "健康餐", "自助餐"]
  },

  // =====================================
  // 特殊飲食
  // =====================================

  "素食": {
    aliases: [
      "蔬食", "素食料理", "全素",
      "純素", "vegan", "vegetarian"
    ],
    tags: ["vegetarian", "vegan", "plant_based"],
    names: [
      "素食", "蔬食", "全素",
      "純素", "vegan", "vegetarian"
    ]
  },

  "清真料理": {
    aliases: ["清真", "穆斯林料理", "halal"],
    tags: ["halal", "middle_eastern", "arab"],
    names: ["清真", "halal", "穆斯林"]
  },

  "健康餐": {
    aliases: [
      "健康餐盒", "低卡餐",
      "健身餐", "減脂餐"
    ],
    tags: ["healthy", "salad", "health_food"],
    names: [
      "健康餐", "健康餐盒",
      "健身餐", "低卡", "沙拉"
    ]
  },

  // =====================================
  // 早餐、點心、飲品
  // =====================================

  "早餐": {
    aliases: ["早餐店", "早點", "台式早餐", "西式早餐"],
    tags: ["breakfast", "sandwich", "toast", "bagel"],
    names: [
      "早餐", "早點", "蛋餅",
      "吐司", "飯糰", "三明治"
    ]
  },

  "早午餐": {
    aliases: ["brunch", "早午餐店"],
    tags: ["brunch", "breakfast", "sandwich"],
    names: [
      "早午餐", "brunch",
      "班尼迪克蛋", "法式吐司"
    ]
  },

  "甜點": {
    aliases: ["甜品", "甜食", "下午茶", "蛋糕"],
    tags: [
      "dessert", "cake", "ice_cream",
      "waffle", "crepe", "donut"
    ],
    names: [
      "甜點", "甜品", "蛋糕",
      "鬆餅", "冰淇淋", "甜食",
      "可麗餅", "甜甜圈"
    ]
  },

  "咖啡": {
    aliases: [
      "咖啡廳", "咖啡店",
      "coffee", "cafe", "café"
    ],
    tags: ["coffee_shop", "coffee", "cafe"],
    names: [
      "咖啡", "coffee", "cafe",
      "café", "espresso"
    ]
  },

  "飲料": {
    aliases: ["飲料店", "手搖飲", "手搖", "飲品"],
    tags: [
      "bubble_tea", "tea", "juice",
      "smoothie", "coffee_shop"
    ],
    names: [
      "飲料", "手搖", "珍珠奶茶",
      "鮮茶", "果汁", "奶茶"
    ]
  },

  "冰品": {
    aliases: ["冰", "剉冰", "冰淇淋", "雪花冰"],
    tags: [
      "ice_cream", "shaved_ice",
      "frozen_yogurt"
    ],
    names: [
      "冰品", "剉冰", "刨冰",
      "雪花冰", "冰淇淋", "豆花"
    ]
  },

  "麵包": {
    aliases: ["麵包店", "烘焙", "貝果", "bakery"],
    tags: [
      "bakery", "bread", "bagel",
      "pastry", "sandwich"
    ],
    names: [
      "麵包", "烘焙", "貝果",
      "bakery", "可頌"
    ]
  },

  // =====================================
  // 夜市美食
  // =====================================

  "夜市美食": {
    aliases: [
      "夜市", "夜市小吃", "逛夜市",
      "夜市料理", "夜市攤販"
    ],
    tags: [
      "street_food", "snack", "taiwanese"
    ],
    names: [
      "雞排", "鹽酥雞", "臭豆腐",
      "蚵仔煎", "滷味", "章魚燒",
      "地瓜球", "烤香腸"
    ]
  },

  // =====================================
  // 小吃與特色料理
  // =====================================

  "小吃": {
    aliases: [
      "台灣小吃", "路邊攤", "街頭小吃"
    ],
    tags: [
      "taiwanese", "regional",
      "street_food", "snack"
    ],
    names: [
      "小吃", "滷味", "鹽酥雞",
      "蚵仔煎", "肉圓", "臭豆腐",
      "雞排", "夜市"
    ]
  },

  "滷味": {
    aliases: ["加熱滷味", "冷滷味"],
    tags: ["luwei", "braised_food"],
    names: ["滷味", "卤味", "麻辣滷味"]
  },

  "熱炒": {
    aliases: ["快炒", "台式熱炒", "百元熱炒"],
    tags: ["taiwanese", "chinese"],
    names: ["熱炒", "快炒", "百元熱炒"]
  },

  "鹽酥雞": {
    aliases: ["鹹酥雞", "炸物攤"],
    tags: ["fried_chicken"],
    names: ["鹽酥雞", "鹹酥雞", "炸物"]
  }

};

// ========================================
// 字串正規化
// ========================================

function norm(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, "")
    .trim();
}

// ========================================
// 將使用者輸入轉換成標準分類
// ========================================

function resolveCategory(input) {
  const raw = String(input || "")
    .trim()
    .replace(
      /^(?:我想要吃|我想吃|我要吃|想吃)\s*/,
      ""
    )
    .trim();

  const key = norm(raw);

  for (const [label, group] of Object.entries(GROUPS)) {
    const names = [label, ...group.aliases];

    if (
      names.some(name =>
        norm(name) === key
      )
    ) {
      return label;
    }
  }

  return raw;
}

// ========================================
// 判斷是否為已知料理分類
// ========================================

function isKnownCategory(input) {
  return Object.hasOwn(
    GROUPS,
    resolveCategory(input)
  );
}

// ========================================
// 比對 OSM 餐廳料理類型
// ========================================

function matchCuisine(restaurant, input) {
  const category = resolveCategory(input);

  if (!category || category === "不限") {
    return true;
  }

  const group = GROUPS[category];

  const tags = String(restaurant.cuisine || "")
    .toLowerCase()
    .split(/[;,]/)
    .map(tag =>
      tag.trim().replace(/[\s-]+/g, "_")
    )
    .filter(Boolean);

  const name = norm(restaurant.name);

  if (group) {
    // 優先使用 OSM cuisine 標籤
    if (
      tags.some(tag =>
        group.tags.some(keyword =>
          tag === keyword.replace(/-/g, "_")
        )
      )
    ) {
      return true;
    }

    // 店名關鍵字作為輔助
    return group.names.some(keyword =>
      name.includes(norm(keyword))
    );
  }

  // 尚未建立的料理分類
  const keyword = norm(category);

  return (
    tags.some(tag =>
      norm(tag) === keyword
    ) ||
    (
      keyword.length >= 2 &&
      name.includes(keyword)
    )
  );
}

// ========================================
// 匯出功能
// ========================================

module.exports = {
  GROUPS,
  resolveCategory,
  isKnownCategory,
  matchCuisine
};
