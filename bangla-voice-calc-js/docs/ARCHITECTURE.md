# সিস্টেম আর্কিটেকচার ও মডিউল স্ট্রাকচার

## ১. ডেটা ফ্লো ডায়াগ্রাম

```text
[User Voice / Text]
        │  ("মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি...")
        ▼
[1. STT Layer]  ──► Web Speech API (bn-BD) অথবা Android SpeechRecognizer / অফলাইন Vosk
        │
        ▼
[2. Normalizer] ──► data.js / bn_numbers.json + বাংলা ডিজিট ও কথ্য সংখ্যা রূপান্তর
        │           ("দুই লাখ বিশ হাজার" → 220000, "সাড়ে পাঁচ" → 5.5)
        ▼
[3. Parser]     ──► কমা / "এবং" / "আর" দিয়ে খণ্ডন, কীওয়ার্ড ম্যাচিং ও অপারেশন (+ / - / %)
        │
        ▼
[4. Engine]     ──► JSON প্রিসেট প্রোফাইল লোড ও নিরাপদ ফর্মুলা ইভ্যালুয়েশন (`safeEval`)
        │
        ▼
[5. Output]     ──► বাংলা ব্রেকডাউন UI + ক্লিপবোর্ড কপি + WhatsApp মেমো শেয়ার
```

## ২. ফোল্ডার স্ট্রাকচার (`bangla-voice-calc-js/`)

```text
bangla-voice-calc-js/
├── docs/
│   ├── README.md                        # ডকুমেন্টেশন ইনডেক্স
│   ├── ARCHITECTURE.md                  # আর্কিটেকচার ও ডেটা ফ্লো
│   ├── VOICE_PARSER_AND_NORMALIZER.md   # বাংলা সংখ্যা ও ভয়েস পার্সিং লজিক
│   ├── PROFILE_SCHEMA.md                # প্রিসেট প্রোফাইল JSON স্কিমা
│   └── SETUP_AND_TESTING.md             # রান, টেস্ট ও রোডম্যাপ
├── public/
│   ├── index.html                       # ওয়েব অ্যাপ UI
│   ├── css/style.css                    # ডার্ক থিম ও রেসপনসিভ স্টাইল
│   └── js/
│       ├── data.js                      # ০-৯৯ সংখ্যা ডিকশনারি ও ডিফল্ট প্রোফাইল
│       ├── normalizer.js                # বাংলা টেক্সট → সংখ্যা রূপান্তর
│       ├── parser.js                    # বাক্য → ভেরিয়েবল ও অপারেশন এক্সট্রাক্টর
│       ├── engine.js                    # safeEval ও ক্যালকুলেশন ইঞ্জিন
│       ├── formatter.js                 # বাংলা ডিজিট ও মেমো ফরম্যাটার
│       └── app.js                       # UI, Web Speech API ও localStorage হ্যান্ডলার
├── tests/
│   └── calc.test.js                     # node:test ইউনিট টেস্ট
└── package.json                         # ES module কনফিগারেশন
```

## ৩. নিরাপত্তা ও নির্ভরযোগ্যতা
- `engine.js`-এর `safeEval()` কেবল গাণিতিক অক্ষর (`0-9 + - * / ( ) .`) অনুমোদন করে; অন্য কোনো কোড এক্সিকিউট হতে দেয় না।
- কাস্টম প্রোফাইলগুলো ব্রাউজারের `localStorage`-এ (`bangla_voice_calc_profiles_v1`) সংরক্ষিত থাকে, তাই সার্ভার ছাড়াই অফলাইনে কাজ করে।
