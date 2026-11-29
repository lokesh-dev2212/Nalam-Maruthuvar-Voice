import { Router, type Request, type Response } from 'express';
import {
  analyzePrescriptionWithGemini,
  PrescriptionError,
} from '../services/prescription/geminiPrescription.service.js';
import { isValidSupportedLanguage } from '../services/translation/sarvamTranslation.service.js';

const prescriptionRouter = Router();

prescriptionRouter.post('/analyze', async (req: Request, res: Response) => {
  const { imageBase64, mimeType, language, consentGiven } = req.body ?? {};

  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    res.status(400).json({
      error: 'Prescription image data is required.',
      code: 'INVALID_INPUT',
    });
    return;
  }

  const targetLanguage = isValidSupportedLanguage(language) ? language : 'en';

  try {
    const result = await analyzePrescriptionWithGemini({
      imageBase64,
      mimeType: typeof mimeType === 'string' ? mimeType : 'image/jpeg',
      language: targetLanguage,
      consentGiven: Boolean(consentGiven),
    });
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof PrescriptionError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }
    res.status(502).json({
      error: 'Unexpected prescription analysis failure.',
      code: 'UPSTREAM_ERROR',
    });
  }
});

export default prescriptionRouter;
