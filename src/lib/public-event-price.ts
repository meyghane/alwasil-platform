/** Display only a confirmed price; access/registration conditions do not mean free. */
export function publicEventPrice(value: unknown, isFree: unknown): string {
  const price = typeof value === 'string' ? value.trim() : '';
  if (isFree === true || /^gratuit(?:e)?(?:\s|$)/i.test(price)) return 'Gratuit';
  const normalized = price.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/^(?:entree libre|(?:tarif )?(?:non (?:renseigne|indique|communique|precise)|inconnu|a (?:confirmer|preciser))|n\/?a|-|–|\u2014)[. ]*$/.test(normalized)) return '';
  return price;
}
