import { Router } from 'express';
import { emitirBilhete, validarBilhete } from '../controllers/bilheteController';

const router = Router();

// POST /bilhetes/emitir — Emitir um bilhete com QR Code e persistir na BD
router.post('/emitir', emitirBilhete);

// POST /bilhetes/validar — Validar e fazer check-in de um bilhete
router.post('/validar', validarBilhete);

export default router;
