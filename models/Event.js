const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'اسم الفعالية مطلوب'],
    trim: true,
    minlength: [3, 'اسم الفعالية يجب ألا يقل عن 3 أحرف'],
    maxlength: [120, 'اسم الفعالية يجب ألا يزيد عن 120 حرفًا']
  },
  description: {
    type: String,
    required: [true, 'وصف الفعالية مطلوب'],
    trim: true,
    minlength: [10, 'وصف الفعالية يجب ألا يقل عن 10 أحرف'],
    maxlength: [2000, 'وصف الفعالية يجب ألا يزيد عن 2000 حرف']
  },
  date: {
    type: Date,
    required: [true, 'تاريخ ووقت الفعالية مطلوب']
  },
  location: {
    type: String,
    required: [true, 'مكان الفعالية مطلوب'],
    trim: true,
    minlength: [2, 'مكان الفعالية يجب ألا يقل عن حرفين'],
    maxlength: [200, 'مكان الفعالية يجب ألا يزيد عن 200 حرف']
  },
  capacity: {
    type: Number,
    required: [true, 'عدد المقاعد مطلوب'],
    min: [1, 'سعة الفعالية يجب أن تكون مقعدًا واحدًا على الأقل'],
    max: [100000, 'سعة الفعالية كبيرة جدًا']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

eventSchema.index({ date: 1 });

module.exports = mongoose.model('Event', eventSchema);
