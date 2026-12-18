export const BN_DIGITS = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
};

export const EN_TO_BN_DIGITS = {
  '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
  '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
};

export const UNIT_MAP = {
  "শূন্য": 0, "শূণ্য": 0,
  "এক": 1, "দুই": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, "ছয়": 6, "ছয়": 6, "সাত": 7, "আট": 8, "নয়": 9, "নয়": 9,
  "দশ": 10, "এগারো": 11, "এগার": 11, "বারো": 12, "বার": 12, "তেরো": 13, "তের": 13, "চৌদ্দ": 14, "পনেরো": 15, "পনের": 15,
  "ষোলো": 16, "ষোল": 16, "সতেরো": 17, "সতের": 17, "আঠারো": 18, "আঠার": 18, "উনিশ": 19, "বিশ": 20, "কুড়ি": 20,
  "একুশ": 21, "বাইশ": 22, "তেইশ": 23, "চব্বিশ": 24, "পঁচিশ": 25, "ছাব্বিশ": 26, "সাতাশ": 27, "আটাশ": 28, "উনত্রিশ": 29, "ত্রিশ": 30,
  "একত্রিশ": 31, "বত্রিশ": 32, "তেত্রিশ": 33, "চৌত্রিশ": 34, "পঁয়ত্রিশ": 35, "পঁয়ত্রিশ": 35, "ছত্রিশ": 36, "সাঁইত্রিশ": 37, "আটত্রিশ": 38, "উনচল্লিশ": 39, "চল্লিশ": 40,
  "একচল্লিশ": 41, "বিয়াল্লিশ": 42, "বিয়াল্লিশ": 42, "তেতাল্লিশ": 43, "চুয়াল্লিশ": 44, "চুয়াল্লিশ": 44, "পঁয়তাল্লিশ": 45, "পঁয়তাল্লিশ": 45,
  "ছেচল্লিশ": 46, "সাতচল্লিশ": 47, "আটচল্লিশ": 48, "উনপঞ্চাশ": 49, "পঞ্চাশ": 50,
  "একান্ন": 51, "বায়ান্ন": 52, "বায়ান্ন": 52, "তিপ্পান্ন": 53, "চুয়ান্ন": 54, "চুয়ান্ন": 54, "পঞ্চান্ন": 55, "ছাপ্পান্ন": 56, "সাতান্ন": 57, "আটান্ন": 58, "উনষাট": 59, "ষাট": 60,
  "একষট্টি": 61, "বাষট্টি": 62, "তেষট্টি": 63, "চৌষট্টি": 64, "পঁয়ষট্টি": 65, "পঁয়ষট্টি": 65, "ছেষট্টি": 66, "সাতষট্টি": 67, "আটষট্টি": 68, "উনসত্তর": 69, "সত্তর": 70,
  "একাত্তর": 71, "বাহাত্তর": 72, "তিয়াত্তর": 73, "তিয়াত্তর": 73, "চুয়াত্তর": 74, "চুয়াত্তর": 74, "পঁচাত্তর": 75, "ছিয়াত্তর": 76, "ছিয়াত্তর": 76, "সাতাত্তর": 77, "আটাত্তর": 78, "উনআশি": 79, "আশি": 80,
  "একাশি": 81, "বিরাশি": 82, "তিরাশি": 83, "চুরাশি": 84, "পঁচাশি": 85, "ছিয়াশি": 86, "ছিয়াশি": 86, "সাতাশি": 87, "আটাশি": 88, "উননব্বই": 89, "নব্বই": 90,
  "একানব্বই": 91, "বিরানব্বই": 92, "তিরানব্বই": 93, "চুরানব্বই": 94, "পঁচানব্বই": 95, "ছিয়ানব্বই": 96, "ছিয়ানব্বই": 96, "সাতানব্বই": 97, "আটানব্বই": 98, "নিরানব্বই": 99,
  "একশো": 100, "একশ": 100, "দুইশো": 200, "দুইশ": 200, "দুশো": 200, "দুশ": 200,
  "তিনশো": 300, "তিনশ": 300, "চারশো": 400, "চারশ": 400, "পাঁচশো": 500, "পাঁচশ": 500,
  "ছয়শো": 600, "ছয়শ": 600, "ছয়শো": 600, "ছয়শ": 600, "সাতশো": 700, "সাতশ": 700,
  "আটশো": 800, "আটশ": 800, "নয়শো": 900, "নয়শ": 900, "নয়শো": 900, "নয়শ": 900,
  "সওয়া": 1.25, "সওয়া": 1.25, "দেড়": 1.5, "দেড়": 1.5, "আড়াই": 2.5, "আড়াই": 2.5
};

export const MULTIPLIERS = {
  "শ": 100, "শো": 100,
  "হাজার": 1000,
  "লাখ": 100000, "লক্ষ": 100000,
  "কোটি": 10000000
};

export const DEFAULT_PROFILES = [
  {
    id: "ttm_sale_village",
    profile_name: "সাফ কবলা — গ্রাম (TTM)",
    engine: "ttm",
    ttm_deed_type: "SALE_VILLAGE",
    variables: ["মূল্য", "স্ট্যাম্প"],
    rules: [
      { item: "স্ট্যাম্প ডিউটি (১.৫% − স্ট্যাম্প + ব্যাংক ফি)", formula: "STAMP", operation: "ADD" },
      { item: "রেজিস্ট্রি ফি (১% + ৩৮৮ + ব্যাংক ফি)", formula: "REG_FEE", operation: "ADD" },
      { item: "টাউন ট্যাক্স (৩% + ব্যাংক ফি)", formula: "TOWN_TAX", operation: "ADD" },
      { item: "স্থানীয় কর (২%)", formula: "LOCAL_TAX", operation: "ADD" }
    ]
  },
  {
    id: "ttm_sale_town",
    profile_name: "সাফ কবলা — শহর (TTM)",
    engine: "ttm",
    ttm_deed_type: "SALE_TOWN",
    variables: ["মূল্য", "স্ট্যাম্প"],
    rules: [
      { item: "স্ট্যাম্প ডিউটি (১.৫% − স্ট্যাম্প + ব্যাংক ফি)", formula: "STAMP", operation: "ADD" },
      { item: "রেজিস্ট্রি ফি (১% + ৩৮৮ + ব্যাংক ফি)", formula: "REG_FEE", operation: "ADD" },
      { item: "টাউন ট্যাক্স (৩% + ব্যাংক ফি)", formula: "TOWN_TAX", operation: "ADD" },
      { item: "স্থানীয় কর (৩%)", formula: "LOCAL_TAX", operation: "ADD" }
    ]
  },
  {
    id: "ttm_sale_town_land",
    profile_name: "সাফ কবলা — শহর জমি (TTM)",
    engine: "ttm",
    ttm_deed_type: "SALE_TOWN_LAND",
    variables: ["মূল্য", "স্ট্যাম্প", "জমির_পরিমাণ"],
    rules: [
      { item: "স্ট্যাম্প ডিউটি", formula: "STAMP", operation: "ADD" },
      { item: "রেজিস্ট্রি ফি", formula: "REG_FEE", operation: "ADD" },
      { item: "টাউন ট্যাক্স (৩%)", formula: "TOWN_TAX", operation: "ADD" },
      { item: "স্থানীয় কর (শতাংশ × ২৫,০০০)", formula: "LAND_FIXED", operation: "ADD" }
    ]
  },
  {
    id: "ttm_sale_town_flat",
    profile_name: "সাফ কবলা — শহর ফ্ল্যাট (TTM)",
    engine: "ttm",
    ttm_deed_type: "SALE_TOWN_FLAT",
    variables: ["মূল্য", "স্ট্যাম্প", "স্কয়ার_ফিট", "শতাংশ_দাম"],
    rules: [
      { item: "স্ট্যাম্প ডিউটি", formula: "STAMP", operation: "ADD" },
      { item: "রেজিস্ট্রি ফি", formula: "REG_FEE", operation: "ADD" },
      { item: "টাউন ট্যাক্স (৩%)", formula: "TOWN_TAX", operation: "ADD" },
      { item: "স্থানীয় কর ১ (DSM ৩%)", formula: "LOCAL_TAX_1", operation: "ADD" },
      { item: "উৎস কর ২ (DSM ৩%)", formula: "INCOME_TAX_2", operation: "ADD" },
      { item: "আয়কর (বর্গফুট ÷ ১০.৭৬ × ৩০০)", formula: "INCOME_TAX", operation: "ADD" },
      { item: "ভ্যাট (২%)", formula: "VAT", operation: "ADD" }
    ]
  },
  {
    id: "ttm_sale_town_shop",
    profile_name: "সাফ কবলা — শহর দোকান (TTM)",
    engine: "ttm",
    ttm_deed_type: "SALE_TOWN_SHOP",
    variables: ["মূল্য", "স্ট্যাম্প", "স্কয়ার_ফিট", "শতাংশ_দাম"],
    rules: [
      { item: "স্ট্যাম্প ডিউটি", formula: "STAMP", operation: "ADD" },
      { item: "রেজিস্ট্রি ফি", formula: "REG_FEE", operation: "ADD" },
      { item: "টাউন ট্যাক্স (৩%)", formula: "TOWN_TAX", operation: "ADD" },
      { item: "স্থানীয় কর ১ (DSM ৩%)", formula: "LOCAL_TAX_1", operation: "ADD" },
      { item: "উৎস কর ২ (DSM ৩%)", formula: "INCOME_TAX_2", operation: "ADD" },
      { item: "আয়কর (বর্গফুট ÷ ১০.৭৬ × ১০০০)", formula: "INCOME_TAX", operation: "ADD" },
      { item: "ভ্যাট (২%)", formula: "VAT", operation: "ADD" }
    ]
  },
  {
    id: "ttm_deed_gift",
    profile_name: "দানপত্র / হেবা (TTM)",
    engine: "ttm",
    ttm_deed_type: "DEED_GIFT",
    variables: ["মূল্য", "স্ট্যাম্প"],
    rules: [
      { item: "স্ট্যাম্প ডিউটি", formula: "STAMP", operation: "ADD" },
      { item: "রেজিস্ট্রি ফি", formula: "REG_FEE", operation: "ADD" },
      { item: "টাউন ট্যাক্স (৩%)", formula: "TOWN_TAX", operation: "ADD" }
    ]
  },
  {
    id: "saf_kabla_urban",
    profile_name: "সাফ কবলা শহর ভূমি (কাস্টম ৫.৫%)",
    variables: ["মূল্য", "স্ট্যাম্প", "রেজিফিস", "উৎসকর", "খরচ"],
    rules: [
      { item: "মূল্য এর ৫.৫%", formula: "মূল্য * 0.055", operation: "ADD" },
      { item: "স্ট্যাম্প বাদ", formula: "স্ট্যাম্প", operation: "SUB" },
      { item: "রেজিফিস", formula: "রেজিফিস", operation: "ADD" },
      { item: "উৎসকর", formula: "উৎসকর", operation: "ADD" },
      { item: "খরচ", formula: "খরচ", operation: "ADD" }
    ]
  },
  {
    id: "free_mode",
    profile_name: "ফ্রি মোড (সাধারণ হিসাব)",
    variables: ["মূল্য", "শতকরা", "স্ট্যাম্প", "রেজিফিস", "খরচ"],
    rules: [
      { item: "শতকরা হিসাব", formula: "মূল্য * (শতকরা / 100)", operation: "ADD" },
      { item: "স্ট্যাম্প বাদ", formula: "স্ট্যাম্প", operation: "SUB" },
      { item: "রেজিফিস", formula: "রেজিফিস", operation: "ADD" },
      { item: "খরচ", formula: "খরচ", operation: "ADD" }
    ]
  }
];
