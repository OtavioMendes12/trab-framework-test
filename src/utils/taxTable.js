/**
 * Tabela simplificada de ICMS por UF (exemplo didático).
 * Caso a UF não seja reconhecida, retorna a taxa default 12%.
 */
const ICMS_TABLE = {
  SP: 0.18,
  RJ: 0.20,
  MG: 0.12,
  ES: 0.12,
};

function getIcmsRate(uf) {
  if (!uf || typeof uf !== 'string') return 0.12;
  const key = uf.trim().toUpperCase();
  return ICMS_TABLE[key] ?? 0.12;
}

module.exports = { getIcmsRate };
