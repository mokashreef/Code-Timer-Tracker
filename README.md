# Code Timer Tracker — متتبع وقت البرمجة

أداة إنتاجية للمطورين لتسجيل جلسات البرمجة والتركيز، وربطها بالمشاريع والمهام، وتحليل توزيع الوقت — بمعمارية محلية أولًا: البيانات في متصفحك فقط، دون حسابات أو تتبع خارجي.

**النسخة الحية (PWA):** https://mokashreef.github.io/Code-Timer-Tracker/
**APK أندرويد دون اتصال:** `release/code-timer-tracker.apk` في هذا المستودع.

**الإصدارات:** نسخة الويب/PWA هي **v2.5.0** (كما في `package.json`)، وأحدث APK أندرويد متاح هو **v2.4.3** (`release/code-timer-tracker-v2.4.3.apk`) — لا يوجد APK بإصدار v2.5.0 بعد.

## المزايا

- مؤقت جلسات بدء/إيقاف/استئناف/حفظ، مع استعادة بعد إغلاق المتصفح، وفترات تركيز (Pomodoro).
- مشاريع ومهام بأولويات وحالات وأجر بالساعة، وحساب قيمة العمل القابل للفوترة.
- تحليلات ورسوم بيانية (Chart.js المضمّن في `vendor/`) لحجم البرمجة اليومي وتوزيع الوقت على المشاريع والتقنيات.
- تصدير CSV ونسخ احتياطي/استعادة JSON.
- واجهة عربية/إنجليزية RTL، اختصارات لوحة مفاتيح (`Space`، `Ctrl+K`، `Ctrl+Shift+S`)، وتصميم هاتف أولًا.
- PWA قابلة للتثبيت (`manifest.json` و`sw.js`) وتعمل دون اتصال.

## التقنيات والبنية

HTML5 وCSS3 وJavaScript خام (ES Modules) دون إطار عمل: `index.html` و`style.css` و`script.js`، وتخزين LocalStorage، وChart.js وFont Awesome مضمّنان محليًا في `vendor/`. الاختبارات في `tests/test_engine.js` وتعمل بمشغّل Node المدمج. بناء الـAPK عبر `build_apk.ps1` (PowerShell).

## التشغيل والاختبار

```bash
# افتح index.html عبر خادم محلي بسيط، أو استخدم النسخة الحية أعلاه
npm test        # node --test tests/test_engine.js
```

## الترخيص

MIT — انظر ملف [LICENSE](LICENSE). © Mohammad Abu Kashreef / Code Elta6ur.
