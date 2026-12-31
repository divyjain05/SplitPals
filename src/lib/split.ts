// Split a money amount equally among members, computed in paise so the shares
// always sum back to the exact amount (the first `remainder` members absorb the
// leftover paise). Keeps money off floats.
export function equalSplit(
  amount: number,
  memberIds: string[],
): { member_id: string; share_amount: number }[] {
  const n = memberIds.length;
  const totalPaise = Math.round(amount * 100);
  const base = Math.floor(totalPaise / n);
  let remainder = totalPaise - base * n;
  return memberIds.map((member_id) => {
    const paise = base + (remainder-- > 0 ? 1 : 0);
    return { member_id, share_amount: paise / 100 };
  });
}
