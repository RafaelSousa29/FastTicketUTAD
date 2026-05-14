import { Router } from 'express';
import { emitirBilhete, validarBilhete, listarMeusBilhetes } from '../controllers/bilheteController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

// POST /bilhetes/emitir — Emitir bilhete (requer autenticação para registar o comprador)
router.post('/emitir', authMiddleware, emitirBilhete);

// POST /bilhetes/validar — Validar e fazer check-in de um bilhete (público, usado pelo porteiro)
router.post('/validar', validarBilhete);

// GET /bilhetes/meus — Listar os bilhetes do utilizador autenticado
router.get('/meus', authMiddleware, listarMeusBilhetes);

export default router;
