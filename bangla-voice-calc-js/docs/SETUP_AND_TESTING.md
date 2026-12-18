# সেটআপ, টেস্ট ও পরবর্তী রোডম্যাপ

## ১. ব্রাউজারে চালানো (JS Web App)
যেকোনো স্ট্যাটিক সার্ভার দিয়ে `public/` ফোল্ডারটি চালু করুন:

```bash
python3 -m http.server 3000 -d /home/polymath/projects/bangla-voice-calc-js/public
```

এরপর Google Chrome-এ `http://localhost:3000` ওপেন করুন। (Web Speech API `bn-BD` ভয়েস রিকগনিশনের জন্য Chrome সুপারিশকৃত।)

## ২. ইউনিট টেস্ট চালানো
Node.js সক্রিয় থাকা টার্মিনালে:

```bash
cd /home/polymath/projects/bangla-voice-calc-js
node --test tests/calc.test.js
```

*(Python প্রোটোটাইপের জন্য `/home/polymath/projects/bangla-voice-calc/` ফোল্ডারে `python3 main.py` এবং `pytest -v tests/test_calc.py`।)*

## ৩. পরবর্তী ডেভেলপমেন্ট রোডম্যাপ
1. **PWA রূপান্তর:** `manifest.json` ও Service Worker যুক্ত করে মোবাইলে ইনস্টলেবল অফলাইন অ্যাপ বানানো।
2. **অফলাইন ভয়েস (Android):** `SpeechRecognizer` (`bn-IN`/`bn-BD`) বা হালকা Vosk মডেল দিয়ে ইন্টারনেট ছাড়াই ভয়েস ইনপুট।
3. **পূর্ণাঙ্গ Profile Editor:** নতুন প্রোফাইল তৈরির সময় কাস্টম ফিল্ড যোগ/মুছে ফেলার ও ফর্মুলা এডিট করার UI।
4. **Vasha 52 Bangla Keyboard ইন্টিগ্রেশন:** কিবোর্ডের ভেতরে একটি কুইক-ক্যালকুলেটর মিনি-টুল হিসেবে পার্সার ইঞ্জিন যুক্ত করা।
