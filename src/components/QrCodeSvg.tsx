import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

/**
 * Deterministic crisp SVG matrix QR-style ticket pass code (zero network deps).
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 84 }) => {
  const cells = 13;
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 33) ^ value.charCodeAt(i);
  }

  const isFinder = (r: number, c: number) =>
    (r < 4 && c < 4) ||
    (r < 4 && c >= cells - 4) ||
    (r >= cells - 4 && c < 4);

  const isFinderBorder = (r: number, c: number) => {
    const checkCorner = (rr: number, cc: number) =>
      rr === 0 || rr === 3 || cc === 0 || cc === 3 || (rr >= 1 && rr <= 2 && cc >= 1 && cc <= 2);
    if (r < 4 && c < 4) return checkCorner(r, c);
    if (r < 4 && c >= cells - 4) return checkCorner(r, c - (cells - 4));
    if (r >= cells - 4 && c < 4) return checkCorner(r - (cells - 4), c);
    return false;
  };

  const rects: { r: number; c: number }[] = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (isFinder(r, c)) {
        if (isFinderBorder(r, c)) rects.push({ r, c });
      } else {
        const bit = ((hash + r * 31 + c * 17 + r * c * 7) & 3) !== 0;
        if (bit) rects.push({ r, c });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells} ${cells}`}
      className="rounded-lg bg-white p-1.5 text-[#0F172A] shadow-sm shrink-0"
      aria-label={`Event ticket QR code ${value}`}
    >
      {rects.map(({ r, c }) => (
        <rect key={`${r}-${c}`} x={c} y={r} width="0.9" height="0.9" fill="currentColor" rx="0.15" />
      ))}
    </svg>
  );
};
