const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[+\d\s\-()]+$/;

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateRegistrationInput(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'بيانات التسجيل غير صالحة.' };
  }

  const name = normalizeString(body.name);
  const email = normalizeString(body.email).toLowerCase();
  const phone = normalizeString(body.phone);

  if (!name || name.length < 2 || name.length > 100) {
    return {
      valid: false,
      error: 'الاسم مطلوب ويجب أن يكون بين حرفين و100 حرف.'
    };
  }

  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    return {
      valid: false,
      error: 'يرجى إدخال بريد إلكتروني صحيح.'
    };
  }

  const digitsOnly = phone.replace(/\D/g, '');
  if (!phone || !PHONE_ALLOWED_CHARS_REGEX.test(phone) || digitsOnly.length < 8 || digitsOnly.length > 15) {
    return {
      valid: false,
      error: 'رقم الموبايل مطلوب ويجب أن يحتوي على 8 إلى 15 رقمًا.'
    };
  }

  return {
    valid: true,
    data: { name, email, phone }
  };
}

function validateEventInput(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'بيانات الفعالية غير صالحة.' };
  }

  const title = normalizeString(body.title);
  const description = normalizeString(body.description);
  const location = normalizeString(body.location);
  const rawDate = body.date;
  const parsedCapacity = Number(body.capacity);

  if (!title || title.length < 3 || title.length > 120) {
    return {
      valid: false,
      error: 'اسم الفعالية مطلوب ويجب أن يكون بين 3 و120 حرفًا.'
    };
  }

  if (!description || description.length < 10 || description.length > 2000) {
    return {
      valid: false,
      error: 'وصف الفعالية مطلوب ويجب أن يكون بين 10 و2000 حرف.'
    };
  }

  if (!rawDate) {
    return {
      valid: false,
      error: 'تاريخ ووقت الفعالية مطلوب.'
    };
  }

  const parsedDate = new Date(rawDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return {
      valid: false,
      error: 'صيغة تاريخ الفعالية غير صالحة.'
    };
  }

  if (!location || location.length < 2 || location.length > 200) {
    return {
      valid: false,
      error: 'مكان الفعالية مطلوب ويجب أن يكون بين حرفين و200 حرف.'
    };
  }

  if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 100000) {
    return {
      valid: false,
      error: 'سعة الفعالية يجب أن تكون رقمًا صحيحًا لا يقل عن 1.'
    };
  }

  return {
    valid: true,
    data: {
      title,
      description,
      date: parsedDate,
      location,
      capacity: parsedCapacity
    }
  };
}

module.exports = {
  isValidObjectId,
  validateEventInput,
  validateRegistrationInput
};
