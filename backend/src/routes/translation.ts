import { Router, type Request, type Response } from 'express';
import {
  isValidSupportedLanguage,
  translateWithSarvam,
  TranslationError,
} from '../services/translation/sarvamTranslation.service.js';

const translationRouter = Router();

translationRouter.post('/translate', async (req: Request, res: Response) => {
  const { text, sourceLang, targetLang } = req.body ?? {};

  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({
      error: 'A non-empty text string is required.',
      code: 'INVALID_INPUT',
    });
    return;
  }

  if (!isValidSupportedLanguage(sourceLang) || !isValidSupportedLanguage(targetLang)) {
    res.status(400).json({
      error: 'sourceLang and targetLang must be one of: ta, en, hi.',
      code: 'INVALID_INPUT',
    });
    return;
  }

  try {
    const result = await translateWithSarvam({
      text,
      sourceLang,
      targetLang,
    });
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof TranslationError) {
      res.status(error.statusCode).json({
        error: error.message,
        code: error.code,
      });
      return;
    }
    res.status(502).json({
      error: 'Unexpected translation service failure.',
      code: 'UPSTREAM_ERROR',
    });
  }
});

export default translationRouter;
