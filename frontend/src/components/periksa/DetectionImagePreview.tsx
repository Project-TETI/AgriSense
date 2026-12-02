'use client';

import { useState } from 'react';
import { Eye, EyeOff, Leaf } from 'lucide-react';
import type { DetectionBox } from '@/types/inspection';

interface DetectionImagePreviewProps {
  src?: string;
  alt: string;
  detections: DetectionBox[];
  imageWidth?: number;
  imageHeight?: number;
  onError?: () => void;
}

const DISEASE_PALETTE = [
  '#dc2626', // red
  '#d97706', // amber
  '#2563eb', // blue
  '#9333ea', // purple
  '#db2777', // pink
  '#0891b2', // cyan
];

function colorForClass(className: string, classOrder: string[]): string {
  if (className === 'healthy') return '#16a34a';
  const index = classOrder.indexOf(className);
  return DISEASE_PALETTE[(index >= 0 ? index : 0) % DISEASE_PALETTE.length];
}

export function DetectionImagePreview({
  src,
  alt,
  detections,
  imageWidth,
  imageHeight,
  onError,
}: DetectionImagePreviewProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  const w = naturalSize?.w ?? imageWidth;
  const h = naturalSize?.h ?? imageHeight;
  const classOrder = Array.from(
    new Set(detections.map((d) => d.className).filter((c) => c !== 'healthy')),
  );
  const canRenderBoxes = showBoxes && detections.length > 0 && w !== undefined && w > 0 && h !== undefined && h > 0;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative w-full overflow-hidden rounded-card bg-brand-100">
        {src ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="block h-auto w-full object-contain"
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth > 0 && naturalHeight > 0) {
                  setNaturalSize({ w: naturalWidth, h: naturalHeight });
                }
              }}
              onError={onError}
            />
            {canRenderBoxes ? (
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {detections.map((det, idx) => {
                  const [x1, y1, x2, y2] = det.bbox;
                  const boxW = Math.max(x2 - x1, 2);
                  const boxH = Math.max(y2 - y1, 2);
                  const color = colorForClass(det.className, classOrder);
                  const strokeWidth = Math.max(Math.round(Math.min(w, h) * 0.005), 2);
                  const fontSize = Math.max(Math.round(Math.min(w, h) * 0.026), 12);
                  const label = `${det.displayName} ${det.confidencePercent}%`;
                  const labelY = y1 > fontSize + 8 ? y1 - 6 : y1 + fontSize + 6;
                  return (
                    <g key={`${det.className}-${idx}`}>
                      <rect
                        x={x1}
                        y={y1}
                        width={boxW}
                        height={boxH}
                        fill="none"
                        stroke={color}
                        strokeWidth={strokeWidth}
                        rx={Math.max(strokeWidth, 3)}
                      />
                      <text
                        x={x1 + 4}
                        y={labelY}
                        fill="#ffffff"
                        stroke={color}
                        strokeWidth={Math.max(Math.round(fontSize * 0.25), 3)}
                        paintOrder="stroke"
                        fontSize={fontSize}
                        fontWeight="700"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : null}
          </>
        ) : (
          <div className="flex aspect-[4/3] w-full items-center justify-center">
            <Leaf className="h-10 w-10 text-brand-400" aria-hidden="true" />
          </div>
        )}
      </div>

      {src && detections.length > 0 ? (
        <button
          type="button"
          onClick={() => setShowBoxes((prev) => !prev)}
          className="btn-secondary h-9 w-fit px-3 text-xs font-semibold"
        >
          {showBoxes ? (
            <>
              <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              Sembunyikan kotak deteksi
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              Tampilkan kotak deteksi
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}
