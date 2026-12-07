/**
 * Money helpers. All arithmetic happens on integer pesewas (1 GH₵ = 100 pesewas)
 * so balances never drift. The database still stores numeric(12,2) cedis; convert
 * at the boundary with toPesewas / fromPesewas.
 */

export function toPesewas(cedis: number | string): number {
  const n = typeof cedis === "string" ? Number(cedis) : cedis;
  if (!Number.isFinite(n)) throw new Error("Invalid amount");
  return Math.round(n * 100);
}

export function fromPesewas(pesewas: number): number {
  return pesewas / 100;
}

export function formatGHS(pesewas: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    currencyDisplay: "narrowSymbol",
  })
    .format(fromPesewas(pesewas))
    .replace("GHS", "GH₵");
}

/** Outstanding balance; never negative (overpayment is reported as credit). */
export function balanceOf(invoicedPesewas: number, confirmedPaidPesewas: number): number {
  return Math.max(0, invoicedPesewas - confirmedPaidPesewas);
}

export function creditOf(invoicedPesewas: number, confirmedPaidPesewas: number): number {
  return Math.max(0, confirmedPaidPesewas - invoicedPesewas);
}

/** Running balance after each payment, in order. */
export function runningBalances(invoicedPesewas: number, payments: number[]): number[] {
  let paid = 0;
  return payments.map((p) => {
    paid += p;
    return balanceOf(invoicedPesewas, paid);
  });
}

/** Split an amount across lines proportionally; remainders go to the first lines so the sum is exact. */
export function allocate(totalPesewas: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const shares = weights.map((w) => Math.floor((totalPesewas * w) / sum));
  let remainder = totalPesewas - shares.reduce((a, b) => a + b, 0);
  for (let i = 0; remainder > 0; i = (i + 1) % shares.length) {
    shares[i] += 1;
    remainder -= 1;
  }
  return shares;
}
