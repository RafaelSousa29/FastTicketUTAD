import { Router } from 'express';
import { registar, login } from '../controllers/authController';

const router = Router();

// POST /auth/registar
router.post('/registar', registar);

// POST /auth/login
router.post('/login', login);

export default router;
