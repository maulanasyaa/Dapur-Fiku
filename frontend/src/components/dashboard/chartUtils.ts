
export const formatCompactRupiah = (value: number): string => {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1)} jt`;
  }
  if (value >= 1_000) {
    const rb = value / 1_000;
    return `Rp${rb.toFixed(0)} rb`;
  }
  return `Rp${value}`;
};
