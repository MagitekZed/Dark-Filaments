// ui/Amount.tsx — a written amount (format.ts): the number in full size, its words smaller,
// so that "343.21 quintillion M☉" still fits a phone.

export function Amount({ text }: { text: string }) {
  const [number, ...words] = text.split(' ');
  return (
    <>
      {number}
      {words.length > 0 && <span className="dfui-unit"> {words.join(' ')}</span>}
    </>
  );
}
