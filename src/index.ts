import 'dotenv/config';
import express, { Application, Request, Response, NextFunction } from 'express';
import eventoRoutes from './routes/eventoRoutes';
import pagamentoRoutes from './routes/pagamentoRoutes';
import authRoutes from './routes/authRoutes';
import bilheteRoutes from './routes/bilheteRoutes';

const app: Application = express();
const PORT = process.env.PORT ?? 3000;

// ==========================================
// Middlewares Globais
// ==========================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// Rotas
// ==========================================
const availableRoutes = ['/health', '/auth', '/eventos', '/pagamentos', '/bilhetes'];

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    message: 'API FastTicket UTAD a funcionar.',
    health: '/health',
    routes: availableRoutes,
  });
});

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use('/auth', authRoutes);
app.use('/eventos', eventoRoutes);
app.use('/pagamentos', pagamentoRoutes);
app.use('/bilhetes', bilheteRoutes);

// ==========================================
// Middleware de 404
// ==========================================
app.use((req: Request, res: Response) => {
  res.status(404).json({
    message: 'Rota nao encontrada.',
    path: req.originalUrl,
    routes: availableRoutes,
  });
});

// ==========================================
// Middleware de Tratamento de Erros Global
// ==========================================
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[GlobalErrorHandler]', err.stack);
  res.status(500).json({ message: 'Erro interno do servidor.', error: err.message });
});

// ==========================================
// Arranque do Servidor
// ==========================================
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor a correr em: http://localhost:${PORT}`);
  console.log(`   Ambiente: ${process.env.NODE_ENV ?? 'development'}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

export default app;
