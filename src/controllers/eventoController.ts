import { Request, Response } from 'express';
import { prisma } from '../prisma/client';
import { z } from 'zod';

// ==========================================
// Schemas de Validação (Zod)
// ==========================================

const criarEventoSchema = z.object({
  titulo: z.string().min(3, 'O título deve ter pelo menos 3 caracteres.'),
  descricao: z.string().optional(),
  dataInicio: z.string().datetime({ message: 'Formato de data inválido. Use ISO 8601 (ex: 2026-06-15T09:00:00Z).' }),
  localizacao: z.string().min(2, 'A localização é obrigatória.'),
  lotacaoMaxima: z.number().int().positive('A lotação máxima deve ser um número positivo.'),
  organizadorId: z.number().int().positive('O ID do organizador é obrigatório.'),
});

// ==========================================
// Controllers
// ==========================================

/**
 * POST /eventos
 * Cria um novo evento. Requer um utilizador com Role=Organizador existente.
 */
export const createEvento = async (req: Request, res: Response): Promise<void> => {
  // 1. Validar o body da request
  const parseResult = criarEventoSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      message: 'Dados inválidos.',
      errors: parseResult.error.flatten().fieldErrors,
    });
    return;
  }

  const { titulo, descricao, dataInicio, localizacao, lotacaoMaxima, organizadorId } = parseResult.data;

  try {
    // 2. Verificar se o organizador existe
    const organizador = await prisma.utilizador.findUnique({
      where: { id: organizadorId },
    });

    if (!organizador) {
      res.status(404).json({ message: `Utilizador com ID ${organizadorId} não encontrado.` });
      return;
    }

    // 3. Criar o evento
    const evento = await prisma.evento.create({
      data: {
        titulo,
        descricao,
        dataInicio: new Date(dataInicio),
        localizacao,
        lotacaoMaxima,
        organizadorId,
      },
      include: {
        organizador: {
          select: { id: true, nome: true, email: true, role: true },
        },
      },
    });

    res.status(201).json({
      message: 'Evento criado com sucesso.',
      data: evento,
    });
  } catch (error) {
    console.error('[createEvento] Erro:', error);
    res.status(500).json({ message: 'Erro interno do servidor.' });
  }
};

/**
 * GET /eventos
 * Devolve todos os eventos, com o nome do organizador.
 * Suporta paginação via query params: ?page=1&limit=10
 */
export const getAllEventos = async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10));
  const skip = (page - 1) * limit;

  try {
    const [eventos, total] = await prisma.$transaction([
      prisma.evento.findMany({
        skip,
        take: limit,
        orderBy: { dataInicio: 'asc' },
        include: {
          organizador: {
            select: { id: true, nome: true, email: true },
          },
          _count: {
            select: { lotesBilhete: true },
          },
        },
      }),
      prisma.evento.count(),
    ]);

    res.status(200).json({
      message: 'Eventos obtidos com sucesso.',
      data: eventos,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('[getAllEventos] Erro:', error);
    res.status(500).json({ message: 'Erro interno do servidor.' });
  }
};

/**
 * GET /eventos/:id
 * Devolve um evento específico pelo ID.
 */
export const getEventoById = async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ message: 'ID inválido.' });
    return;
  }

  try {
    const evento = await prisma.evento.findUnique({
      where: { id },
      include: {
        organizador: {
          select: { id: true, nome: true, email: true },
        },
        lotesBilhete: true,
      },
    });

    if (!evento) {
      res.status(404).json({ message: `Evento com ID ${id} não encontrado.` });
      return;
    }

    res.status(200).json({ data: evento });
  } catch (error) {
    console.error('[getEventoById] Erro:', error);
    res.status(500).json({ message: 'Erro interno do servidor.' });
  }
};
