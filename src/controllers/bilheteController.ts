import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { gerarQRCodeBase64 } from '../utils/qrCodeUtil';

// ==========================================
// POST /bilhetes/emitir
// Body: { eventoId: string, nomeParticipante: string }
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

    // Gerar um ID único e seguro para o bilhete
    const bilheteId = uuidv4();

    // Gerar o QR Code com base no ID do bilhete
    const qrCode = await gerarQRCodeBase64(bilheteId);

    res.status(201).json({
      message: 'Bilhete emitido com sucesso.',
      bilheteId,
      nomeParticipante,
      qrCode,
    });
  } catch (err) {
    next(err);
  }
};
