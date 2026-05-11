import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET as string;

// Payload do token JWT
interface JwtPayload {
  userId: number;
  role: string;
}

// Extensão da interface Request do Express para incluir o utilizador autenticado
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// ==========================================
// Middleware de Autenticação JWT
// ==========================================
export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  // Verificar se o header Authorization está presente e tem o formato correto
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Acesso negado. Token não fornecido.' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verificar e descodificar o token
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;

    // Injetar o utilizador no objeto Request para uso nas rotas
    req.user = { userId: payload.userId, role: payload.role };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Token expirado. Faça login novamente.' });
    } else {
      res.status(401).json({ message: 'Token inválido.' });
    }
  }
};
