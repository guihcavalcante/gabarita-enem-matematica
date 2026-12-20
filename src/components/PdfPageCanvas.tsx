import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { PDF_ASSETS, type MaterialKey } from '../data/curriculum';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  typeof window !== 'undefined'
    ? new URL(pdfWorkerUrl, window.location.href).href
    : pdfWorkerUrl;

// Cache loaded PDFDocumentProxy instances so page jumps stay instantaneous
const pdfDocCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy>>();

function loadPdfDocument(url: string): Promise<pdfjsLib.PDFDocumentProxy> {
  const resolvedUrl =
    typeof window !== 'undefined' ? new URL(url, window.location.href).href : url;
  const existing = pdfDocCache.get(resolvedUrl);
  if (existing) return existing;
  const loadingTask = pdfjsLib.getDocument({
    url: resolvedUrl,
    disableAutoFetch: true,
    disableStream: false,
    rangeChunkSize: 262144,
  });
  const promise = loadingTask.promise.catch((err) => {
    pdfDocCache.delete(resolvedUrl);
    throw err;
  });
  pdfDocCache.set(resolvedUrl, promise);
  return promise;
}

interface PdfPageCanvasProps {
  material: MaterialKey;
  page: number;
  onPageChange: (nextPage: number) => void;
  titleOverride?: string;
  obscured?: boolean;
  onRevealToggle?: () => void;
  compact?: boolean;
  testId?: string;
}

export const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  material,
  page,
  onPageChange,
  titleOverride,
  obscured = false,
  onRevealToggle,
  compact = false,
  testId = 'pdf-canvas',
}) => {
  const asset = PDF_ASSETS[material];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pageInput, setPageInput] = useState<string>(String(page));
  const [renderedPage, setRenderedPage] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(720);

  const safePage = Math.max(1, Math.min(asset.totalPages, Math.round(page)));

  useEffect(() => {
    setPageInput(String(safePage));
  }, [safePage]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 100) setContainerWidth(w - 24);
    };
    updateWidth();
    const obs = new ResizeObserver(updateWidth);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function render() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const doc = await loadPdfDocument(asset.url);
        if (cancelled) return;
        const clamped = Math.max(1, Math.min(doc.numPages, safePage));
        const pdfPage = await doc.getPage(clamped);
        if (cancelled) return;

        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const fitScale = Math.max(0.55, Math.min(2.2, containerWidth / baseViewport.width));
        const cssScale = fitScale * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        renderTask = pdfPage.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        await renderTask.promise;
        if (!cancelled) {
          setRenderedPage(clamped);
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        if (err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException') {
          return;
        }
        setErrorMsg('Não foi possível renderizar esta página do PDF agora.');
        setLoading(false);
      }
    }

    void render();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [asset.url, safePage, zoom, containerWidth]);

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      onPageChange(Math.max(1, Math.min(asset.totalPages, parsed)));
    } else {
      setPageInput(String(safePage));
    }
  };

  return (
    <div className="flex flex-col bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl overflow-hidden h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#12161F]">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] truncate">
            {titleOverride || asset.shortTitle}
          </p>
          <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
            Página {safePage} de {asset.totalPages} · {asset.author}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            disabled={safePage <= 1}
            aria-label="Página anterior do PDF"
            className="p-1.5 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#17191F] dark:text-[#ECEFF4] hover:bg-[#F3F1EA] dark:hover:bg-[#1E2532] disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handlePageSubmit} className="flex items-center gap-1">
            <label htmlFor={`pdf-page-input-${material}-${testId}`} className="sr-only">
              Ir para página
            </label>
            <input
              id={`pdf-page-input-${material}-${testId}`}
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-12 px-1.5 py-1 text-xs font-mono tabular-nums text-center rounded-md border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40 dark:focus:ring-[#60A5FA]/40"
            />
          </form>

          <button
            type="button"
            onClick={() => onPageChange(Math.min(asset.totalPages, safePage + 1))}
            disabled={safePage >= asset.totalPages}
            aria-label="Próxima página do PDF"
            className="p-1.5 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#17191F] dark:text-[#ECEFF4] hover:bg-[#F3F1EA] dark:hover:bg-[#1E2532] disabled:opacity-40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="mx-1 text-[#E4E2DA] dark:text-[#262D3B]" aria-hidden="true">|</span>

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Math.round((z - 0.15) * 100) / 100))}
            aria-label="Diminuir zoom"
            className="p-1.5 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#17191F] dark:text-[#ECEFF4] hover:bg-[#F3F1EA] dark:hover:bg-[#1E2532] transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Ajustar zoom à largura"
            className="px-2 py-1 text-[11px] font-mono tabular-nums rounded-md text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Math.round((z + 0.15) * 100) / 100))}
            aria-label="Aumentar zoom"
            className="p-1.5 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#17191F] dark:text-[#ECEFF4] hover:bg-[#F3F1EA] dark:hover:bg-[#1E2532] transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {onRevealToggle && (
            <button
              type="button"
              onClick={onRevealToggle}
              className="ml-1 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#1D4ED8]/30 dark:border-[#60A5FA]/30 bg-[#1D4ED8]/8 dark:bg-[#60A5FA]/10 text-[#1D4ED8] dark:text-[#93C5FD] hover:bg-[#1D4ED8]/15 transition-colors whitespace-nowrap shrink-0"
            >
              {obscured ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {obscured ? 'Revelar' : 'Ocultar'}
            </button>
          )}
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        className={`relative flex-1 overflow-auto bg-[#F2F0E8] dark:bg-[#0B0E14] p-3 flex justify-center items-start ${
          compact ? 'min-h-[420px] max-h-[68vh]' : 'min-h-[540px] max-h-[76vh]'
        }`}
      >
        {errorMsg ? (
          <div className="my-auto max-w-sm text-center space-y-3 p-6 bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl">
            <p className="text-sm font-medium text-[#DC2626] dark:text-[#F87171]">{errorMsg}</p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onPageChange(safePage)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Tentar novamente
              </button>
              <a
                href={`${asset.url}#page=${safePage}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir PDF original
              </a>
            </div>
          </div>
        ) : (
          <div className="relative w-full flex justify-center min-h-[460px]">
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#FAF9F5]/85 dark:bg-[#0E1117]/85 rounded-md">
                <div className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                  Carregando página {safePage} de {asset.totalPages}...
                </div>
              </div>
            )}

            <div className="relative inline-block">
              <canvas
                ref={canvasRef}
                data-testid={testId}
                data-material={material}
                data-page={renderedPage ?? safePage}
                data-rendered={!loading && renderedPage === safePage ? 'true' : 'false'}
                className={`block bg-white rounded shadow-sm transition-all duration-200 ${
                  obscured ? 'blur-lg select-none opacity-45' : 'blur-0 opacity-100'
                }`}
              />

              {obscured && onRevealToggle && !loading && (
                <div
                  data-testid="anti-spoiler-curtain"
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#FAF9F5]/75 dark:bg-[#0E1117]/80 backdrop-blur-sm rounded"
                >
                  <div className="max-w-xs space-y-3 bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5">
                    <p className="text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                      Modo Livro Proibido ativado
                    </p>
                    <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                      Tente montar o raciocínio no caderno primeiro. Quando travar ou terminar, revele a resolução manuscrita do Material 4.
                    </p>
                    <button
                      type="button"
                      onClick={onRevealToggle}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-4 h-4" />
                      Revelar resolução manuscrita
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
