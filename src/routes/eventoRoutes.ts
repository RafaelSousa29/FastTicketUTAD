import { Router } from 'express';
import {
  createEvento,
  getAllEventos,
  getEventoById,
} from '../controllers/eventoController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

// POST /eventos — Criar um novo evento
router.post('/', authMiddleware, createEvento);

// GET /eventos — Listar todos os eventos (com paginação)
router.get('/', getAllEventos);

// GET /eventos/:id — Obter um evento específico
router.get('/:id', getEventoById);

export default router;

