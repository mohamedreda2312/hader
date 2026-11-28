const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'معرّف الفعالية مطلوب']
  },
  name: {
    type: String,
    required: [true, 'الاسم مطلوب'],
    trim: true,
    minlength: [2, 'الاسم يجب ألا يقل عن حرفين'],
    maxlength: [100, 'الاسم يجب ألا يزيد عن 100 حرف']
  },
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    trim: true,
    lowercase: true,
    maxlength: [160, 'البريد الإلكتروني طويل جدًا']
  },
  phone: {
    type: String,
    required: [true, 'رقم الموبايل مطلوب'],
    trim: true,
    maxlength: [20, 'رقم الموبايل طويل جدًا']
  },
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Prevent duplicate registration with the same email for the same event at DB level
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
