import { Router } from 'express';
import { criarSessaoCheckout } from '../controllers/pagamentoController';

const router = Router();

// POST /pagamentos/checkout
router.post('/checkout', criarSessaoCheckout);

export default router;
