import { Request, Response, NextFunction } from 'express';
import { gerarQRCodeBase64 } from '../utils/qrCodeUtil';
import { prisma } from '../prisma/client';

// ==========================================
// POST /bilhetes/emitir  [authMiddleware required]
// Body: { eventoId: number, nomeParticipante: string }
// ==========================================
export const emitirBilhete = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { eventoId, nomeParticipante } = req.body;

    if (!eventoId || !nomeParticipante) {
      res.status(400).json({
        message: 'Os campos eventoId e nomeParticipante são obrigatórios.',
      });
      return;
    }

    // ID do utilizador autenticado injetado pelo authMiddleware
    const compradorId = req.user!.userId;

    // Persistir o bilhete na BD — o UUID é gerado automaticamente pelo Prisma
    const bilhete = await prisma.bilheteQR.create({
      data: {
        eventoId: Number(eventoId),
        nomeParticipante,
        compradorId,
      },
    });

    // Gerar o QR Code com o ID real da BD
    const qrCode = await gerarQRCodeBase64(bilhete.id);

    res.status(201).json({
      message: 'Bilhete emitido com sucesso.',
      bilheteId: bilhete.id,
      nomeParticipante: bilhete.nomeParticipante,
      eventoId: bilhete.eventoId,
      compradorId: bilhete.compradorId,
      qrCode,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// POST /bilhetes/validar
// Body: { bilheteId: string }
// ==========================================
export const validarBilhete = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { bilheteId } = req.body;

    if (!bilheteId) {
      res.status(400).json({ message: 'O campo bilheteId é obrigatório.' });
      return;
    }

    // Procurar o bilhete na base de dados
    const bilhete = await prisma.bilheteQR.findUnique({
      where: { id: bilheteId },
    });

    // Bilhete inexistente
    if (!bilhete) {
      res.status(404).json({ message: 'Bilhete não encontrado.' });
      return;
    }

    // Bilhete já utilizado
    if (bilhete.usado) {
      res.status(400).json({ message: 'Alerta: Este bilhete já foi utilizado!' });
      return;
    }

    // Bilhete válido — marcar como usado
    await prisma.bilheteQR.update({
      where: { id: bilheteId },
      data: { usado: true },
    });

    res.status(200).json({ message: 'Check-in efetuado com sucesso. Pode entrar!' });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// GET /bilhetes/meus  [authMiddleware required]
// Devolve todos os bilhetes do utilizador autenticado
// ==========================================
export const listarMeusBilhetes = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const compradorId = req.user!.userId;

    // Procurar todos os bilhetes do utilizador autenticado
    const bilhetes = await prisma.bilheteQR.findMany({
      where: { compradorId },
    });

    // Gerar o QR Code para cada bilhete
    const bilhetesComQR = await Promise.all(
      bilhetes.map(async (bilhete) => ({
        bilheteId: bilhete.id,
        nomeParticipante: bilhete.nomeParticipante,
        eventoId: bilhete.eventoId,
        usado: bilhete.usado,
        qrCode: await gerarQRCodeBase64(bilhete.id),
      }))
    );

    res.status(200).json({
      total: bilhetesComQR.length,
      bilhetes: bilhetesComQR,
    });
  } catch (err) {
    next(err);
  }
};
