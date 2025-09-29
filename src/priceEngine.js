const { getIcmsRate } = require('./utils/taxTable');

/**
 * Calcula preço final a partir de:
 * - subtotal = soma de (price * qty)
 * - frete: PAC=20, SEDEX=35; grátis se subtotal >= 300
 * - cupons: PERC10 (10%), FIXO20 (R$20, mas não pode exceder subtotal)
 * - ICMS por UF sobre (subtotal - desconto)
 */
function calculateFinalPrice(cart, opts = {}) {
  const { couponCode, shippingMethod = 'PAC', uf = 'MG' } = opts;

  if (!Array.isArray(cart)) throw new TypeError('cart deve ser um array');
  if (cart.length === 0) throw new Error('Carrinho vazio');
  for (const it of cart) {
    if (!it || typeof it.price !== 'number' || typeof it.qty !== 'number') {
      throw new TypeError('Itens devem conter price:number e qty:number');
    }
    if (it.price < 0 || it.qty <= 0) throw new Error('Valores inválidos em item');
  }

  const subtotal = round2(cart.reduce((acc, it) => acc + it.price * it.qty, 0));

  const baseShipping = shippingMethod === 'SEDEX' ? 35 : 20;
  let shipping = subtotal >= 300 ? 0 : baseShipping;

  let discount = 0;
  switch ((couponCode || '').toUpperCase()) {
    case 'PERC10':
      discount = round2(subtotal * 0.10);
      break;
    case 'FIXO20':
      discount = 20;
      break;
    default:
      discount = 0;
  }
  if (discount > subtotal) discount = subtotal;

  const taxableBase = Math.max(0, subtotal - discount);
  const icmsRate = getIcmsRate(uf);
  const tax = round2(taxableBase * icmsRate);
  const total = round2(taxableBase + shipping + tax);

  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    shipping: round2(shipping),
    tax: round2(tax),
    total,
    details: { shippingMethod, uf: (uf || '').toUpperCase(), icmsRate }
  };
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

module.exports = { calculateFinalPrice, round2 };
