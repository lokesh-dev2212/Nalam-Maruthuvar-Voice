import { Router } from 'express';
import appointmentsRouter from './appointments.js';
import healthRouter from './health.js';
import prescriptionRouter from './prescription.js';
import translationRouter from './translation.js';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/appointments', appointmentsRouter);
apiRouter.use('/prescription', prescriptionRouter);
apiRouter.use('/translation', translationRouter);

export default apiRouter;
