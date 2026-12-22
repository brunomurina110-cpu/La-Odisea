import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface BannerCropModalProps {
  file: File | null;
  clanName: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => Promise<void>;
}

const TARGET_W = 900;
const TARGET_H = 320;
const ASPECT = TARGET_W / TARGET_H;

export const BannerCropModal: React.FC<BannerCropModalProps> = ({
  file,
  clanName,
  onCancel,
  onConfirm,
}) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 360, h: 128 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  // Leer el archivo seleccionado como ObjectURL seguro
  useEffect(() => {
    if (!file) {
      setImageSrc(null);
      setNaturalSize(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      return;
    }
    const url = URL.createObjectURL(file);
    setImageSrc(url);
    setNaturalSize(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Medir el tamaño real del marco visible del banner
  useEffect(() => {
    if (!file) return;
    const measure = () => {
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setFrameSize({ w: rect.width, h: rect.width / ASPECT });
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [file, imageSrc]);

  if (!file || !imageSrc) return null;

  const baseScale = naturalSize
    ? Math.max(frameSize.w / naturalSize.w, frameSize.h / naturalSize.h)
    : 1;
  const totalScale = baseScale * zoom;
  const dispW = naturalSize ? naturalSize.w * totalScale : frameSize.w;
  const dispH = naturalSize ? naturalSize.h * totalScale : frameSize.h;
  const maxX = Math.max(0, (dispW - frameSize.w) / 2);
  const maxY = Math.max(0, (dispH - frameSize.h) / 2);

  const clampOffset = (x: number, y: number, mx = maxX, my = maxY) => ({
    x: Math.max(-mx, Math.min(mx, x)),
    y: Math.max(-my, Math.min(my, y)),
  });

  const clamped = clampOffset(offset.x, offset.y);

  const handleZoomChange = (nextZoom: number) => {
    const safeZoom = Math.max(1, Math.min(3, Math.round(nextZoom * 100) / 100));
    setZoom(safeZoom);
    if (naturalSize) {
      const nextScale = baseScale * safeZoom;
      const nextMaxX = Math.max(0, (naturalSize.w * nextScale - frameSize.w) / 2);
      const nextMaxY = Math.max(0, (naturalSize.h * nextScale - frameSize.h) / 2);
      setOffset((prev) => clampOffset(prev.x, prev.y, nextMaxX, nextMaxY));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: clamped.x,
      originY: clamped.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.originX + dx, dragRef.current.originY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleExport = async () => {
    const img = imgRef.current;
    if (!img || !naturalSize || frameSize.w <= 0) return;

    setSaving(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = TARGET_W;
      canvas.height = TARGET_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const ratio = TARGET_W / frameSize.w;
      const drawW = dispW * ratio;
      const drawH = dispH * ratio;
      const drawX = (TARGET_W - drawW) / 2 + clamped.x * ratio;
      const drawY = (TARGET_H - drawH) / 2 + clamped.y * ratio;

      ctx.fillStyle = '#0E1014';
      ctx.fillRect(0, 0, TARGET_W, TARGET_H);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      await onConfirm(dataUrl);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      onClick={() => !saving && onCancel()}
      role="dialog"
      aria-modal="true"
      aria-label="Ajustar banner del clan"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#171A21] border border-[#262B36] shadow-2xl overflow-hidden animate-modal-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="px-4 py-3.5 border-b border-[#262B36] flex items-center justify-between gap-2">
          <div>
            <h3 className="font-epic text-sm font-bold text-[#F4F4F2]">Ajustar Banner</h3>
            <p className="text-[11px] text-[#9CA3AF]">
              Arrastrá la foto y hacé zoom · así se verá en {clanName}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            aria-label="Cancelar ajuste"
            className="p-1.5 rounded-xl bg-[#0E1014] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Área interactiva de recorte con límites exactos del banner (900x320) */}
        <div className="p-4 space-y-4">
          <div className="rounded-2xl bg-[#0A0C10] p-2.5 border border-[#262B36]">
            <div
              ref={frameRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ aspectRatio: `${TARGET_W} / ${TARGET_H}` }}
              className="relative w-full overflow-hidden rounded-xl border-2 border-[#D4AF37] bg-[#0E1014] touch-none cursor-grab active:cursor-grabbing select-none shadow-[0_0_0_1px_rgba(212,175,55,0.25)]"
            >
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Ajuste de banner"
                draggable={false}
                onLoad={(e) => {
                  const target = e.currentTarget;
                  setNaturalSize({ w: target.naturalWidth, h: target.naturalHeight });
                }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: `${dispW}px`,
                  height: `${dispH}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(calc(-50% + ${clamped.x}px), calc(-50% + ${clamped.y}px))`,
                }}
              />

              {/* Guías visuales de tercios y esquinas (límites exactos visibles) */}
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/15" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/15" />
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />
                {/* Esquinas doradas */}
                <span className="absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#F5DFA0] rounded-tl-sm" />
                <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#F5DFA0] rounded-tr-sm" />
                <span className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#F5DFA0] rounded-bl-sm" />
                <span className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#F5DFA0] rounded-br-sm" />
              </div>

              {/* Etiqueta flotante de arrastre */}
              <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-[#0E1014]/75 backdrop-blur-sm border border-white/10 text-[10px] text-[#F4F4F2]/90 inline-flex items-center gap-1">
                <Move className="w-3 h-3 text-[#D4AF37]" />
                Arrastrar
              </div>
            </div>

            <p className="mt-2 text-center text-[10px] text-[#9CA3AF]">
              Todo lo que queda dentro del recuadro dorado es exactamente lo que se verá en el
              banner.
            </p>
          </div>

          {/* Controles de Zoom + Centrar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#9CA3AF]">
              <span className="font-semibold text-[#F4F4F2]">Zoom</span>
              <span className="tabular-nums text-[#D4AF37] font-bold">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleZoomChange(zoom - 0.15)}
                aria-label="Alejar"
                className="p-1.5 rounded-lg bg-[#0E1014] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                className="flex-1 accent-[#D4AF37] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => handleZoomChange(zoom + 0.15)}
                aria-label="Acercar"
                className="p-1.5 rounded-lg bg-[#0E1014] border border-[#262B36] text-[#9CA3AF] hover:text-[#F4F4F2]"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                title="Centrar foto"
                className="px-2 py-1.5 rounded-lg bg-[#0E1014] border border-[#262B36] text-[11px] font-medium text-[#9CA3AF] hover:text-[#F4F4F2] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl bg-[#0E1014] border border-[#262B36] text-xs font-semibold text-[#9CA3AF] hover:text-[#F4F4F2]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving || !naturalSize}
              onClick={() => void handleExport()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D4AF37] text-[#0E1014] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[0_6px_18px_-6px_rgba(212,175,55,0.5)] hover:brightness-105 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Guardando banner...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Guardar banner
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
