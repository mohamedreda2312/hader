# منصة فعاليات «حاضر»

منصة ويب متكاملة (Full-Stack) لعرض الفعاليات (ورش، محاضرات، ميت أب)، وإتاحة التسجيل أونلاين للمشاركين، مع لوحة تحكم محمية للمنظّم (الأدمن).

---

## التقنيات المستخدمة
- **Frontend:** HTML و CSS و Vanilla JavaScript (RTL عربي بالكامل ومتجاوب مع الموبايل)
- **Backend:** Node.js و Express
- **Database:** MongoDB باستخدام Mongoose
- **النشر:** Railway

---

## هيكل المشروع

```text
hader/
├── docs/
│   └── BRD.md              # وثيقة متطلبات العمل
├── middleware/
│   └── auth.js             # التحقق من جلسة الأدمن عبر httpOnly Cookie موقّعة
├── models/
│   ├── Event.js            # نموذج الفعاليات
│   └── Registration.js     # نموذج التسجيلات مع فهرس فريد لعدم تكرار الإيميل
├── routes/
│   ├── events.js           # مسارات الزوار والتسجيل وقواعد العمل
│   └── admin.js            # مسارات تسجيل الدخول ولوحة الأدمن المحمية
├── utils/
│   └── validation.js       # التحقق من المدخلات على السيرفر
├── public/                 # ملفات الواجهة الأمامية (5 صفحات)
│   ├── index.html          # الرئيسية (الفعاليات القادمة)
│   ├── event.html          # صفحة تفاصيل الفعالية وفورم التسجيل
│   ├── confirmation.html   # صفحة تأكيد التسجيل وكود الحجز
│   ├── admin-login.html    # صفحة دخول الأدمن
│   ├── admin.html          # لوحة تحكم الأدمن
│   ├── css/style.css
│   └── js/
├── server.js               # نقطة تشغيل السيرفر
├── seed.js                 # سكربت إضافة 3 فعاليات تجريبية
├── package.json
├── .env.example
└── .gitignore
```

---

## متطلبات التشغيل المحلي

1. تثبيت **Node.js** (الإصدار 18 أو أحدث).
2. توفير قاعدة بيانات **MongoDB** (محليًا أو عبر MongoDB Atlas أو Railway).

### خطوات التشغيل

1. تثبيت الحزم:
   ```bash
   npm install
   ```

2. إنشاء ملف `.env` انطلاقًا من `.env.example`:
   ```bash
   cp .env.example .env
   ```
   ثم تعبئة القيم في `.env`:
   - `MONGODB_URI`: رابط الاتصال بـ MongoDB
   - `ADMIN_PASSWORD`: كلمة مرور لوحة الأدمن
   - `SESSION_SECRET`: نص عشوائي طويل (32 حرفًا على الأقل)
   - `PORT`: `3000` (اختياري)

3. إضافة فعاليات تجريبية (اختياري):
   ```bash
   npm run seed
   ```

4. تشغيل السيرفر:
   ```bash
   npm start
   ```

5. فتح الموقع في المتصفح:
   - الرئيسية: `http://localhost:3000`
   - دخول الأدمن: `http://localhost:3000/admin-login.html`

---

## النشر على Railway

1. ارفع المشروع على GitHub (مع التأكد من عدم رفع `.env` أو `node_modules`).
2. أنشئ مشروعًا على Railway واربطه بمستودع GitHub.
3. أضف خدمة **MongoDB** داخل نفس المشروع على Railway.
4. من تبويب **Variables** في خدمة الموقع، أضف المتغيرات:
   - `MONGODB_URI=${{MongoDB.MONGO_URL}}`
   - `ADMIN_PASSWORD=<كلمة مرور قوية>`
   - `SESSION_SECRET=<نص عشوائي طويل 32+ حرف>`
5. بعد نجاح النشر، أنشئ الدومين من **Settings -> Public Networking -> Generate Domain**.
