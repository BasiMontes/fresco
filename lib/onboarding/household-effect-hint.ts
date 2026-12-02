/** What a household changes, in the words the onboarding step and the preferences card both show. */
export function householdEffectHint({ adultos, ninos }: { adultos: number, ninos: number }): string {
  if (ninos > 0) {
    return 'Esto cambia tu lista y tu gasto: las cantidades y el coste cuentan cada niño como 0,7 raciones de adulto.';
  }
  const personas = Math.max(1, adultos + ninos);
  return `Esto cambia tu lista y tu gasto: las cantidades y el coste se calculan para ${personas} ${personas === 1 ? 'persona' : 'personas'}.`;
}
