/** `3 platos`, `1 plato`: the count and the form that agrees with it. */
export function plural(count: number, forms: readonly [one: string, many: string]): string {
  return `${count} ${count === 1 ? forms[0] : forms[1]}`;
}
