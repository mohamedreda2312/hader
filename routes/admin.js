const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const {
  COOKIE_NAME,
  constantTimeCompare,
  createSessionToken,
  getCookieOptions,
  getSessionSecret,
  isAuthenticatedAdmin,
  requireAdminApi
} = require('../middleware/auth');
const { isValidObjectId, validateEventInput } = require('../utils/validation');
const { formatEventWithAvailability, getRegistrationCountsMap } = require('./events');

const router = express.Router();

// POST /api/admin/login - Public login endpoint verified against env password
router.post('/login', (req, res) => {
  const adminPassword = process.env.ADMIN_PASSWORD;
  const sessionSecret = getSessionSecret();

  if (!adminPassword || !sessionSecret) {
    return res.status(500).json({
      error: 'إعدادات الأمان على السيرفر غير مكتملة.'
    });
  }

  const submittedPassword = req.body && typeof req.body.password === 'string'
    ? req.body.password
    : '';

  if (!submittedPassword) {
    return res.status(400).json({ error: 'يرجى إدخال كلمة مرور الأدمن.' });
  }

  if (!constantTimeCompare(submittedPassword, adminPassword)) {
    return res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
  }

  const token = createSessionToken(sessionSecret);
  res.cookie(COOKIE_NAME, token, getCookieOptions(req));
  return res.json({ message: 'تم تسجيل الدخول بنجاح.' });
});

// POST /api/admin/logout
router.post('/logout', (req, res) => {
  const cookieOpts = getCookieOptions(req);
  res.clearCookie(COOKIE_NAME, {
    httpOnly: cookieOpts.httpOnly,
    sameSite: cookieOpts.sameSite,
    secure: cookieOpts.secure,
    path: cookieOpts.path
  });
  return res.json({ message: 'تم تسجيل الخروج بنجاح.' });
});

// GET /api/admin/session - Verify active session
router.get('/session', (req, res) => {
  if (!isAuthenticatedAdmin(req)) {
    return res.status(401).json({ authenticated: false, error: 'غير مسجّل الدخول.' });
  }
  return res.json({ authenticated: true });
});

// Rule 5: Protect all admin management endpoints
router.use(requireAdminApi);

// GET /api/admin/events - List all events (upcoming + past) with counts
router.get('/events', async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: -1 }).lean();
    const countsMap = await getRegistrationCountsMap(events.map((e) => e._id));

    const payload = events.map((event) =>
      formatEventWithAvailability(event, countsMap.get(String(event._id)) || 0)
    );

    return res.json({ events: payload });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/events - Create new event
router.post('/events', async (req, res, next) => {
  try {
    const validation = validateEventInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const event = await Event.create(validation.data);
    return res.status(201).json({
      message: 'تمت إضافة الفعالية بنجاح.',
      event: formatEventWithAvailability(event.toObject(), 0)
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/admin/events/:id - Update event
router.put('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرّف الفعالية غير صالح.' });
    }

    const validation = validateEventInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const existingEvent = await Event.findById(id);
    if (!existingEvent) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    const registeredCount = await Registration.countDocuments({ eventId: existingEvent._id });
    if (validation.data.capacity < registeredCount) {
      return res.status(400).json({
        error: `لا يمكن تقليل السعة عن عدد المسجّلين الحاليين (${registeredCount}).`
      });
    }

    existingEvent.title = validation.data.title;
    existingEvent.description = validation.data.description;
    existingEvent.date = validation.data.date;
    existingEvent.location = validation.data.location;
    existingEvent.capacity = validation.data.capacity;

    await existingEvent.save();

    return res.json({
      message: 'تم تعديل الفعالية بنجاح.',
      event: formatEventWithAvailability(existingEvent.toObject(), registeredCount)
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/events/:id - Delete event and its registrations
router.delete('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرّف الفعالية غير صالح.' });
    }

    const deletedEvent = await Event.findByIdAndDelete(id);
    if (!deletedEvent) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    await Registration.deleteMany({ eventId: deletedEvent._id });
    return res.json({ message: 'تم حذف الفعالية وجميع تسجيلاتها بنجاح.' });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/events/:id/registrations - View registrations for an event
router.get('/events/:id/registrations', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرّف الفعالية غير صالح.' });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    const registrations = await Registration.find({ eventId: event._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      event: formatEventWithAvailability(event, registrations.length),
      registrations
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
