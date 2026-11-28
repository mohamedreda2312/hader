const crypto = require('crypto');
const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { isValidObjectId, validateRegistrationInput } = require('../utils/validation');

const router = express.Router();

// Serializes registration attempts per event within this process to avoid last-seat races
const eventLocks = new Map();

function withEventLock(eventId, task) {
  const previous = eventLocks.get(eventId) || Promise.resolve();
  const next = previous.then(task, task);
  const cleanup = next.finally(() => {
    if (eventLocks.get(eventId) === cleanup) {
      eventLocks.delete(eventId);
    }
  });
  eventLocks.set(eventId, cleanup);
  return next;
}

function generateRegistrationCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `HDR-${suffix}`;
}

async function getRegistrationCountsMap(eventIds) {
  if (!eventIds.length) {
    return new Map();
  }
  const counts = await Registration.aggregate([
    { $match: { eventId: { $in: eventIds } } },
    { $group: { _id: '$eventId', count: { $sum: 1 } } }
  ]);
  const map = new Map();
  for (const row of counts) {
    map.set(String(row._id), row.count);
  }
  return map;
}

function formatEventWithAvailability(event, registeredCount) {
  const remainingSeats = Math.max(0, event.capacity - registeredCount);
  const isExpired = new Date(event.date).getTime() <= Date.now();
  return {
    _id: event._id,
    title: event.title,
    description: event.description,
    date: event.date,
    location: event.location,
    capacity: event.capacity,
    registeredCount,
    remainingSeats,
    isExpired,
    isFull: remainingSeats === 0,
    createdAt: event.createdAt
  };
}

// GET /api/events - Upcoming events only
router.get('/', async (req, res, next) => {
  try {
    const now = new Date();
    const events = await Event.find({ date: { $gte: now } }).sort({ date: 1 }).lean();
    const countsMap = await getRegistrationCountsMap(events.map((e) => e._id));

    const payload = events.map((event) =>
      formatEventWithAvailability(event, countsMap.get(String(event._id)) || 0)
    );

    return res.json({ events: payload });
  } catch (err) {
    return next(err);
  }
});

// GET /api/events/:id - Single event details
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرّف الفعالية غير صالح.' });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ error: 'الفعالية غير موجودة.' });
    }

    const registeredCount = await Registration.countDocuments({ eventId: event._id });
    return res.json({ event: formatEventWithAvailability(event, registeredCount) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/events/:id/register - Register attendee with full server-side rule enforcement
router.post('/:id/register', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'معرّف الفعالية غير صالح.' });
    }

    // Rule 4: Validate all required fields on the server
    const validation = validateRegistrationInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { name, email, phone } = validation.data;

    const result = await withEventLock(id, async () => {
      const event = await Event.findById(id).lean();
      if (!event) {
        return { status: 404, body: { error: 'الفعالية غير موجودة.' } };
      }

      // Rule 3: Reject registration if event date has passed
      if (new Date(event.date).getTime() <= Date.now()) {
        return {
          status: 400,
          body: { error: 'عذرًا، لا يمكن التسجيل لأن تاريخ هذه الفعالية قد فات.' }
        };
      }

      // Rule 2: Reject duplicate email in the same event
      const existingRegistration = await Registration.findOne({ eventId: event._id, email }).lean();
      if (existingRegistration) {
        return {
          status: 409,
          body: { error: 'هذا البريد الإلكتروني مسجّل بالفعل في هذه الفعالية.' }
        };
      }

      // Rule 1: Reject registration if seats are full
      const currentCount = await Registration.countDocuments({ eventId: event._id });
      if (currentCount >= event.capacity) {
        return {
          status: 409,
          body: { error: 'عذرًا، اكتملت جميع الأماكن المتاحة في هذه الفعالية.' }
        };
      }

      // Create registration with collision-safe code generation
      let registration = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          registration = await Registration.create({
            eventId: event._id,
            name,
            email,
            phone,
            code: generateRegistrationCode()
          });
          break;
        } catch (err) {
          if (err && err.code === 11000) {
            if (err.keyPattern && err.keyPattern.code) {
              continue;
            }
            return {
              status: 409,
              body: { error: 'هذا البريد الإلكتروني مسجّل بالفعل في هذه الفعالية.' }
            };
          }
          throw err;
        }
      }

      if (!registration) {
        return {
          status: 500,
          body: { error: 'تعذّر إنشاء كود التسجيل، يرجى المحاولة مرة أخرى.' }
        };
      }

      // Guard against multi-process race conditions on the last seat
      const countAfterInsert = await Registration.countDocuments({ eventId: event._id });
      if (countAfterInsert > event.capacity) {
        await Registration.deleteOne({ _id: registration._id });
        return {
          status: 409,
          body: { error: 'عذرًا، اكتملت جميع الأماكن المتاحة في هذه الفعالية.' }
        };
      }

      const remainingSeats = Math.max(0, event.capacity - countAfterInsert);
      return {
        status: 201,
        body: {
          message: 'تم تسجيلك في الفعالية بنجاح!',
          registration: {
            _id: registration._id,
            code: registration.code,
            name: registration.name,
            email: registration.email,
            phone: registration.phone,
            createdAt: registration.createdAt
          },
          event: {
            _id: event._id,
            title: event.title,
            date: event.date,
            location: event.location,
            remainingSeats
          }
        }
      };
    });

    return res.status(result.status).json(result.body);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.getRegistrationCountsMap = getRegistrationCountsMap;
module.exports.formatEventWithAvailability = formatEventWithAvailability;
