import { Request, Response, NextFunction } from 'express';
import { EstadoBilhete } from '@prisma/client';
import { randomUUID } from 'crypto';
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
        message: 'Os campos eventoId e nomeParticipante sao obrigatorios.',
      });
      return;
    }

    const compradorId = req.user!.userId;
    const lote = await prisma.loteBilhete.findFirst({
      where: {
        eventoId: Number(eventoId),
        quantidadeDisponivel: { gt: 0 },
      },
      orderBy: { preco: 'asc' },
    });

    if (!lote) {
      res.status(404).json({ message: 'Nenhum lote disponivel para este evento.' });
      return;
    }

    const qrCodeToken = randomUUID();

    const bilhete = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.create({
        data: {
          valorTotal: lote.preco,
          utilizadorId: compradorId,
        },
      });

      await tx.loteBilhete.update({
        where: { id: lote.id },
        data: { quantidadeDisponivel: { decrement: 1 } },
      });

      return tx.bilhete.create({
        data: {
          qrCodeToken,
          loteId: lote.id,
          pedidoId: pedido.id,
        },
        include: {
          LoteBilhete: {
            include: { Evento: true },
          },
          Pedido: true,
        },
      });
    });

    const qrCode = await gerarQRCodeBase64(bilhete.qrCodeToken);

    res.status(201).json({
      message: 'Bilhete emitido com sucesso.',
      bilheteId: bilhete.id,
      nomeParticipante,
      eventoId: bilhete.LoteBilhete.eventoId,
      eventoTitulo: bilhete.LoteBilhete.Evento.titulo,
      compradorId: bilhete.Pedido.utilizadorId,
      qrCodeToken: bilhete.qrCodeToken,
      qrCode,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// POST /bilhetes/validar
// Body: { bilheteId: number | string }
// ==========================================
export const validarBilhete = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { bilheteId } = req.body;

    if (!bilheteId) {
      res.status(400).json({ message: 'O campo bilheteId e obrigatorio.' });
      return;
    }

    const idNumerico = Number(bilheteId);
    const bilhete = Number.isInteger(idNumerico)
      ? await prisma.bilhete.findUnique({ where: { id: idNumerico } })
      : await prisma.bilhete.findUnique({ where: { qrCodeToken: String(bilheteId) } });

    if (!bilhete) {
      res.status(404).json({ message: 'Bilhete nao encontrado.' });
      return;
    }

    if (bilhete.estado === EstadoBilhete.USADO) {
      res.status(400).json({ message: 'Alerta: Este bilhete ja foi utilizado!' });
      return;
    }

    await prisma.bilhete.update({
      where: { id: bilhete.id },
      data: { estado: EstadoBilhete.USADO },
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

    const bilhetes = await prisma.bilhete.findMany({
      where: {
        Pedido: { utilizadorId: compradorId },
      },
      include: {
        LoteBilhete: {
          include: { Evento: true },
        },
        Pedido: true,
      },
    });

    const bilhetesComQR = await Promise.all(
      bilhetes.map(async (bilhete) => ({
        bilheteId: bilhete.id,
        eventoId: bilhete.LoteBilhete.eventoId,
        eventoTitulo: bilhete.LoteBilhete.Evento.titulo,
        lote: bilhete.LoteBilhete.nome,
        estado: bilhete.estado,
        usado: bilhete.estado === EstadoBilhete.USADO,
        qrCodeToken: bilhete.qrCodeToken,
        qrCode: await gerarQRCodeBase64(bilhete.qrCodeToken),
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
