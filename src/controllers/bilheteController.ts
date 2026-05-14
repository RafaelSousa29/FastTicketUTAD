import { Request, Response, NextFunction } from 'express';
import { gerarQRCodeBase64 } from '../utils/qrCodeUtil';
import { prisma } from '../prisma/client';

// ==========================================
// POST /bilhetes/emitir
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

    // Persistir o bilhete na BD — o UUID é gerado automaticamente pelo Prisma
    const bilhete = await prisma.bilheteQR.create({
      data: {
        eventoId: Number(eventoId),
        nomeParticipante,
      },
    });

    // Gerar o QR Code com o ID real da BD
    const qrCode = await gerarQRCodeBase64(bilhete.id);

    res.status(201).json({
      message: 'Bilhete emitido com sucesso.',
      bilheteId: bilhete.id,
      nomeParticipante: bilhete.nomeParticipante,
      eventoId: bilhete.eventoId,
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
