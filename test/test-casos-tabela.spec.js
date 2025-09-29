const { expect } = require('chai');
const { calculateFinalPrice } = require('../src/priceEngine');
const { getIcmsRate } = require('../src/utils/taxTable');

/**
 * Testes gerados a partir da tabela compartilhada:
 * 1) PCE — Cupom FIXO20 não pode ultrapassar o subtotal.
 * 2) AVL — Compras acima de R$300 têm frete grátis (299,99 vs 300,00).
 * 3) PCE — UF inválida usa ICMS default (12%).
 * 4) Negativo — Carrinho vazio lança erro.
 */

describe('Casos de teste baseados na tabela (PCE/AVL/Negativo)', () => {
  // 1) PCE — FIXO20 limitado ao subtotal
  describe('Cupom FIXO20 (PCE)', () => {
    it('Subtotal = 50 → desconto R$20', () => {
      const cart = [{ id: 'p1', name: 'Item', price: 25, qty: 2 }]; // subtotal 50
      const res = calculateFinalPrice(cart, { couponCode: 'FIXO20', uf: 'MG', shippingMethod: 'PAC' });
      expect(res.subtotal).to.equal(50);
      expect(res.discount).to.equal(20); // não limitado
      // Não é obrigatório checar total, mas deixamos como verificação extra
      // shipping=20 (subtotal<300); base tributável=30; ICMS MG 12% = 3.6; total=30+20+3.6=53.6
      expect(res.total).to.equal(53.6);
    });

    it('Subtotal = 10 → desconto limitado a R$10', () => {
      const cart = [{ id: 'p1', name: 'Item', price: 10, qty: 1 }]; // subtotal 10
      const res = calculateFinalPrice(cart, { couponCode: 'FIXO20', uf: 'MG', shippingMethod: 'PAC' });
      expect(res.subtotal).to.equal(10);
      expect(res.discount).to.equal(10); // limitado ao subtotal
      // base=0; shipping=20; ICMS=0; total=20
      expect(res.total).to.equal(20);
    });
  });

  // 2) AVL — limiar do frete grátis (299,99 vs 300,00)
  describe('Frete grátis no limiar de R$300 (AVL)', () => {
    it('Subtotal = 299,99 → frete pago', () => {
      const cart = [{ id: 'a', name: 'A', price: 299.99, qty: 1 }];
      const res = calculateFinalPrice(cart, { uf: 'MG', shippingMethod: 'PAC' });
      expect(res.subtotal).to.equal(299.99);
      expect(res.shipping).to.equal(20);
    });

    it('Subtotal = 300,00 → frete grátis', () => {
      const cart = [{ id: 'b', name: 'B', price: 300, qty: 1 }];
      const res = calculateFinalPrice(cart, { uf: 'MG', shippingMethod: 'PAC' });
      expect(res.subtotal).to.equal(300);
      expect(res.shipping).to.equal(0);
    });
  });

  // 3) PCE — UF inválida → taxa default 12%
  describe('ICMS default quando UF inválida (PCE)', () => {
    it('UF = SP → ICMS 18%; UF = XX → ICMS 12% (default)', () => {
      // SP conhecido
      const resSP = calculateFinalPrice([{ id: '1', name: 'X', price: 100, qty: 1 }], { uf: 'SP' });
      expect(resSP.details.icmsRate).to.equal(0.18);

      // XX inválido → default
      const resXX = calculateFinalPrice([{ id: '1', name: 'X', price: 100, qty: 1 }], { uf: 'XX' });
      expect(resXX.details.icmsRate).to.equal(0.12);
    });
  });

  // 4) Negativo — carrinho vazio
  describe('Carrinho vazio (Negativo)', () => {
    it('Deve lançar erro "Carrinho vazio"', () => {
      expect(() => calculateFinalPrice([])).to.throw('Carrinho vazio');
    });
  });
});
