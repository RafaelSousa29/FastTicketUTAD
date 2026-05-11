import { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

// ==========================================
// POST /pagamentos/checkout
// Body: { nomeBilhete: string, preco: number, quantidade: number }
// ==========================================
export const criarSessaoCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { nomeBilhete, preco, quantidade } = req.body;

    if (!nomeBilhete || preco === undefined || quantidade === undefined) {
      res.status(400).json({
        message: 'Os campos nomeBilhete, preco e quantidade são obrigatórios.',
      });
      return;
    }

    const precoEmCentimos = Math.round(Number(preco) * 100);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'eur',
            unit_amount: precoEmCentimos,
            product_data: {
              name: nomeBilhete,
            },
          },
          quantity: Number(quantidade),
        },
      ],
      success_url: 'http://localhost:3000',
      cancel_url: 'http://localhost:3000',
    });

    res.status(200).json({ url: session.url });
  } catch (err) {
    next(err);
  }
};
