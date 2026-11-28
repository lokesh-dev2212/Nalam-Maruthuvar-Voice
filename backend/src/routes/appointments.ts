import { Router, type Request, type Response } from 'express';
import {
  createPrototypeBooking,
  listSessionBookings,
  searchPrototypeHospitals,
} from '../services/appointments/appointment.service.js';
import type { SupportedLanguage } from '../types/common.js';

const appointmentsRouter = Router();

function parseLanguage(value: unknown): SupportedLanguage {
  if (value === 'ta' || value === 'hi' || value === 'en') {
    return value;
  }
  return 'en';
}

appointmentsRouter.get('/hospitals', (req: Request, res: Response) => {
  const query = typeof req.query.q === 'string' ? req.query.q : '';
  const language = parseLanguage(req.query.lang);
  const result = searchPrototypeHospitals(query, language);
  res.status(200).json(result);
});

appointmentsRouter.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    bookings: listSessionBookings(),
    isPrototypeSample: true,
  });
});

appointmentsRouter.post('/book', (req: Request, res: Response) => {
  try {
    const { hospitalId, doctorId, slot, dateLabel, language, consentGiven } = req.body ?? {};
    if (!hospitalId || !doctorId || !slot) {
      res.status(400).json({ error: 'hospitalId, doctorId, and slot are required.' });
      return;
    }

    const result = createPrototypeBooking({
      hospitalId: String(hospitalId),
      doctorId: String(doctorId),
      slot: String(slot),
      dateLabel: dateLabel ? String(dateLabel) : undefined,
      language: parseLanguage(language),
      consentGiven: Boolean(consentGiven),
    });

    res.status(201).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to book appointment.';
    res.status(400).json({ error: message });
  }
});

export default appointmentsRouter;

