# منصة الاتصال الداخلي – المرحلة 1: الأساس

[![CI](https://github.com/razanatel/1/actions/workflows/ci.yml/badge.svg)](https://github.com/razanatel/1/actions/workflows/ci.yml)

هذا المجلد يحتوي الأساس التقني: واجهة Next.js عربية (RTL) وإنجليزية، وإعداد Firebase للعمل على المحاكيات، وقواعد الأمان مع اختباراتها، وهيكل Cloud Functions في منطقة الدمام، وفحص تلقائي على GitHub.

> ما يعمل الآن: صفحة ترحيب ثنائية اللغة + قواعد أمان معزولة لكل مؤسسة (مع 23 اختباراً).
> ما لم يُبنَ بعد (المراحل التالية): دوال الاعتماد وسجل التدقيق، وتسجيل الدخول، وشاشات المنصة.

## 0) قبل البدء: أنشئ قاعدة Firestore في الدمام
1. افتح Firebase Console واختر مشروعك.
2. من القائمة اليمنى: **Build ← Firestore Database ← Create database**.
3. عند سؤال الموقع اختر **Dammam (me-central2)**. هذا الاختيار **لا يمكن تغييره لاحقاً**.
4. اختر وضع الإنتاج (production mode)، وسنرفع القواعد من هذا المجلد لاحقاً.
(قد تختلف أسماء القوائم قليلاً عن الوصف أعلاه.)

## 1) ثبّت ما يلزم على جهازك (مرة واحدة)
- **Node.js** إصدار 22 (LTS): https://nodejs.org
- **Git**: https://git-scm.com
- **Java** إصدار 21 أو أحدث (يحتاجه محاكي Firestore): ابحث عن "Temurin JDK 21" وثبّته.
للتأكد افتح الطرفية (Terminal) واكتب كل أمر، فيجب أن يظهر رقم إصدار:
```
node -v
git --version
java -version
```

## 2) ضع الملفات في مستودعك
1. فكّ ضغط هذا المجلد.
2. انسخ **كل محتوياته** إلى مجلد مستودع GitHub على جهازك (استنسخه أولاً بهذا الأمر: `git clone https://github.com/razanatel/1.git`).
3. افتح الملف `.firebaserc` وغيّر `YOUR-FIREBASE-PROJECT-ID` إلى **معرّف مشروعك** (Project ID من Firebase Console ← Project settings).

## 3) ثبّت الحزم
في الطرفية داخل مجلد المشروع:
```
npm run setup
```
قد يستغرق بضع دقائق. المتوقع في النهاية: لا أخطاء حمراء (قد تظهر تحذيرات صفراء، وهذا طبيعي).

## 4) شغّل اختبارات قواعد الأمان (الأهم)
```
npm run test:rules
```
يشغّل هذا الأمر محاكي Firestore ويجري اختبارات العزل بين المؤسسات والصلاحيات. **المتوقع:** رسالة تحوي `Tests  23 passed (23)`.
إن ظهر فشل، انسخ نص الخطأ كاملاً وأرسله لي لنصلحه معاً.

## 5) شغّل المنصة على جهازك
افتح نافذتي طرفية داخل مجلد المشروع:

**الطرفية الأولى (المحاكيات):**
```
npm run emulators
```
المتوقع: جدول يعرض Auth وFunctions وFirestore وStorage بحالة "on"، ورابط لوحة المحاكيات http://127.0.0.1:4000
(في أول مرة قد يطلب تسجيل الدخول: نفّذ `npx firebase login` ثم أعد الأمر.)

**الطرفية الثانية (الواجهة):**
1. انسخ `web/.env.example` إلى `web/.env.local` واملأ القيم من Firebase Console (Project settings ← Your apps ← Web app). اتركها `NEXT_PUBLIC_USE_EMULATORS=true`.
2. نفّذ:
```
npm run web
```
3. افتح http://localhost:3000 ، فتظهر صفحة «أهلاً بك» بالعربية، وزر «English» يبدّلها للإنجليزية.

## 6) ارفعه إلى GitHub
```
git add .
git commit -m "الأساس: واجهة وقواعد أمان واختبارات"
git push
```
بعد الدفع افتح تبويب **Actions** في مستودعك، فيجب أن ترى فحوص `web` و`functions` و`rules` بعلامة خضراء.

## مشكلات شائعة
- **`Could not spawn java`** أو ما يشبهه: Java غير مثبّت أو غير موجود في المسار. ثبّته وأعد فتح الطرفية.
- **المنفذ مستخدم (port taken)**: أغلق البرامج التي تستخدم 8080 أو 9099 أو 5001 أو 4000 أو 3000.
- **أخطاء بعد تحديث Node**: احذف مجلدات `node_modules` وأعد `npm run setup`.

## هيكل المجلد
- `web/` الواجهة (Next.js + TypeScript + next-intl)
- `functions/` دوال Cloud Functions (منطقة me-central2)
- `firestore.rules` و`storage.rules` قواعد الأمان
- `tests/` اختبارات القواعد
- `.github/workflows/ci.yml` الفحص التلقائي
