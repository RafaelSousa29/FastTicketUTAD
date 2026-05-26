import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma/client';
import { Role } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET as string;

// ==========================================
// POST /auth/registar
// ==========================================
export const registar = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nome, email, password, role = Role.PARTICIPANTE } = req.body as {
      nome: string;
      email: string;
      password: string;
      role?: Role | keyof typeof Role;
    };

    // Validação básica dos campos obrigatórios
    if (!nome || !email || !password) {
      res.status(400).json({ message: 'Nome, email e password são obrigatórios.' });
      return;
    }

    // Verificar se o email já está em uso
    const utilizadorExistente = await prisma.utilizador.findUnique({
      where: { email },
    });

    if (utilizadorExistente) {
      res.status(409).json({ message: 'Já existe um utilizador com esse email.' });
      return;
    }

    // Encriptar a password
    const passwordHash = await bcrypt.hash(password, 10);
    const normalizedRole = String(role).toUpperCase() as Role;

    if (!Object.values(Role).includes(normalizedRole)) {
      res.status(400).json({ message: 'Role invalida.' });
      return;
    }

    // Criar o utilizador na base de dados
    const novoUtilizador = await prisma.utilizador.create({
      data: {
        nome,
        email,
        passwordHash,
        role: normalizedRole,
      },
      select: {
        id: true,
        nome: true,
        email: true,
        role: true,
      },
    });

    // Gerar token JWT
    const token = jwt.sign(
      { userId: novoUtilizador.id, role: novoUtilizador.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Utilizador registado com sucesso.',
      utilizador: novoUtilizador,
      token,
    });
  } catch (error) {
    console.error('[Auth] Erro ao registar utilizador:', error);
    res.status(500).json({ message: 'Erro interno do servidor.' });
  }
};

// ==========================================
// POST /auth/login
// ==========================================
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body as {
      email: string;
      password: string;
    };

    // Validação básica
    if (!email || !password) {
      res.status(400).json({ message: 'Email e password são obrigatórios.' });
      return;
    }

    // Procurar o utilizador pelo email
    const utilizador = await prisma.utilizador.findUnique({
      where: { email },
    });

    if (!utilizador) {
      res.status(404).json({ message: 'Utilizador não encontrado.' });
      return;
    }

    // Comparar a password com o hash armazenado
    const passwordValida = await bcrypt.compare(password, utilizador.passwordHash);

    if (!passwordValida) {
      res.status(401).json({ message: 'Credenciais inválidas.' });
      return;
    }

    // Gerar token JWT
    const token = jwt.sign(
      { userId: utilizador.id, role: utilizador.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Login efetuado com sucesso.',
      utilizador: {
        id: utilizador.id,
        nome: utilizador.nome,
        email: utilizador.email,
        role: utilizador.role,
      },
      token,
    });
  } catch (error) {
    console.error('[Auth] Erro ao fazer login:', error);
    res.status(500).json({ message: 'Erro interno do servidor.' });
  }
};
