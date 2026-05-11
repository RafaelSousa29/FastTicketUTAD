import { Router } from 'express';
import { emitirBilhete } from '../controllers/bilheteController';

const router = Router();

// POST /bilhetes/emitir — Emitir um bilhete com QR Code
router.post('/emitir', emitirBilhete);

export default router;
