require('dotenv').config();

const mongoose = require('mongoose');
const Event = require('./models/Event');

function daysFromNow(days, hour, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const SAMPLE_EVENTS = [
  {
    title: 'ورشة عمل: بناء واجهات ويب سريعة بـ HTML و CSS و JS',
    description:
      'ورشة عملية تطبيقية لمدة 3 ساعات لبناء واجهات عربية متجاوبة تدعم RTL باستخدام أساسيات الويب الحديثة بدون أي مكتبات ثقيلة، مع تطبيق حي لبطاقات الفعاليات ونماذج التسجيل.',
    date: daysFromNow(7, 18, 0),
    location: 'القاهرة — مساحة عمل جريك كامبس، التحرير',
    capacity: 25
  },
  {
    title: 'محاضرة: أساسيات تصميم الـ REST APIs مع Node.js و MongoDB',
    description:
      'محاضرة تفاعلية تشرح كيفية هيكلة تطبيقات Express، وتصميم قواعد بيانات MongoDB باستخدام Mongoose، وتطبيق قواعد العمل والتحقق من البيانات على السيرفر.',
    date: daysFromNow(14, 19, 30),
    location: 'أونلاين — عبر Zoom (يُرسل الرابط بعد تأكيد الحجز)',
    capacity: 40
  },
  {
    title: 'ميت أب مجتمع المطورين: من الفكرة إلى النشر السحابي',
    description:
      'لقاء مفتوح للمطورين ورواد الأعمال التقنيين لمناقشة خطوات كتابة وثيقة المتطلبات BRD، وإدارة الأكواد عبر GitHub، ونشر المشاريع المتكاملة على المنصات السحابية.',
    date: daysFromNow(21, 17, 0),
    location: 'الإسكندرية — مركز الإبداع التكنولوجي، سموحة',
    capacity: 15
  }
];

async function seed() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Missing MONGODB_URI environment variable.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding...');

    let addedCount = 0;
    for (const item of SAMPLE_EVENTS) {
      const exists = await Event.findOne({ title: item.title }).lean();
      if (!exists) {
        await Event.create(item);
        addedCount += 1;
        console.log(`Added event: ${item.title}`);
      } else {
        console.log(`Skipped existing event: ${item.title}`);
      }
    }

    console.log(`Seeding finished. Added ${addedCount} new event(s).`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
