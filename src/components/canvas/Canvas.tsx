'use client';

import { useCallback, useRef, useEffect, useState } from 'react';
import { useUIForgeStore } from '@/stores/uiforge-store';
import { CanvasElement } from './CanvasElement';

interface MarqueeRect {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

const canvasMenuItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 12px',
  cursor: 'pointer',
  color: 'var(--text-primary)',
  background: 'none',
  border: 'none',
  width: '100%',
  textAlign: 'left',
  fontSize: 12,
};

export function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });

  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);
  const [canvasMenu, setCanvasMenu] = useState<{ x: number; y: number } | null>(null);
  const marqueeRef = useRef<MarqueeRect | null>(null);

  const elements = useUIForgeStore(s => s.project.elements);
  const canvasSize = useUIForgeStore(s => s.project.canvasSize);
  const offset = useUIForgeStore(s => s.canvasOffset);
  const zoom = useUIForgeStore(s => s.canvasZoom);
  const showGrid = useUIForgeStore(s => s.showGrid);
  const gridSize = useUIForgeStore(s => s.gridSize);
  const selectedElementIds = useUIForgeStore(s => s.selectedElementIds);
  const canvasColor = useUIForgeStore(s => s.project.canvasColor);
  const setCanvasOffset = useUIForgeStore(s => s.setCanvasOffset);
  const setCanvasZoom = useUIForgeStore(s => s.setCanvasZoom);
  const selectElement = useUIForgeStore(s => s.selectElement);
  const selectElements = useUIForgeStore(s => s.selectElements);
  const addElement = useUIForgeStore(s => s.addElement);
  const activeScreenIds = useUIForgeStore(s => s.activeScreenIds);
  const addElementFromPreset = useUIForgeStore(s => s.addElementFromPreset);
  const pasteClipboard = useUIForgeStore(s => s.pasteClipboard);
  const clipboard = useUIForgeStore(s => s.clipboard);
  const undo = useUIForgeStore(s => s.undo);
  const redo = useUIForgeStore(s => s.redo);
  const togglePicker = useUIForgeStore(s => s.togglePicker);

  // Pan with middle mouse or alt+drag
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      isPanning.current = true;
      panStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
      e.preventDefault();
      return;
    }

    // Left-click on empty canvas = start marquee selection
    if (e.button === 0 && (e.target === e.currentTarget || (e.target as HTMLElement).dataset.canvas === 'true')) {
      const startX = e.clientX;
      const startY = e.clientY;
      const m: MarqueeRect = { startX, startY, currentX: startX, currentY: startY };
      marqueeRef.current = m;
      setMarquee(m);

      const handleMove = (ev: MouseEvent) => {
        if (!marqueeRef.current) return;
        const updated = { ...marqueeRef.current, currentX: ev.clientX, currentY: ev.clientY };
        marqueeRef.current = updated;
        setMarquee(updated);
      };

      const shiftHeld = e.shiftKey;

      const handleUp = (upEv: MouseEvent) => {
        if (marqueeRef.current) {
          const mr = marqueeRef.current;
          const rect = containerRef.current!.getBoundingClientRect();
          const x1 = Math.min(mr.startX, mr.currentX);
          const y1 = Math.min(mr.startY, mr.currentY);
          const x2 = Math.max(mr.startX, mr.currentX);
          const y2 = Math.max(mr.startY, mr.currentY);

          // Only select if dragged at least 5px (otherwise it's a click-to-deselect)
          if (Math.abs(mr.currentX - mr.startX) > 5 || Math.abs(mr.currentY - mr.startY) > 5) {
            const cx1 = (x1 - rect.left - offset.x) / zoom;
            const cy1 = (y1 - rect.top - offset.y) / zoom;
            const cx2 = (x2 - rect.left - offset.x) / zoom;
            const cy2 = (y2 - rect.top - offset.y) / zoom;

            const state = useUIForgeStore.getState();
            const hits = state.project.elements.filter(el => {
              if (!el.visible || el.locked) return false;
              const ex1 = el.position.x;
              const ey1 = el.position.y;
              const ex2 = el.position.x + el.size.width;
              const ey2 = el.position.y + el.size.height;
              return ex1 < cx2 && ex2 > cx1 && ey1 < cy2 && ey2 > cy1;
            });

            if (hits.length > 0) {
              if (upEv.shiftKey || shiftHeld) {
                const existing = state.selectedElementIds;
                const newIds = [...new Set([...existing, ...hits.map(h => h.id)])];
                selectElements(newIds);
              } else {
                selectElements(hits.map(h => h.id));
              }
            } else if (!upEv.shiftKey) {
              selectElement(null);
            }
          } else if (!shiftHeld) {
            selectElement(null);
          }
        }
        marqueeRef.current = null;
        setMarquee(null);
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('mouseup', handleUp);
      };

      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
    }
  }, [offset, zoom, selectElement, selectElements]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning.current) {
      setCanvasOffset({
        x: e.clientX - panStart.current.x,
        y: e.clientY - panStart.current.y,
      });
    }
  }, [setCanvasOffset]);

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  // Zoom with scroll wheel
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newZoom = zoom + delta;
    setCanvasZoom(newZoom);
  }, [zoom, setCanvasZoom]);

  // Handle drop from component picker or preset
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const rect = containerRef.current!.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / zoom;
    const y = (e.clientY - rect.top - offset.y) / zoom;

    const componentType = e.dataTransfer.getData('component-type');
    if (componentType) {
      addElement(componentType as any, { x, y });
      return;
    }

    const presetId = e.dataTransfer.getData('preset-id');
    if (presetId) {
      addElementFromPreset(presetId, { x, y });
    }
  }, [offset, zoom, addElement, addElementFromPreset]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  // Center canvas on mount
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setCanvasOffset({
        x: (rect.width - canvasSize.width * zoom) / 2,
        y: (rect.height - canvasSize.height * zoom) / 2,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gridPattern = showGrid ? `
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent ${gridSize * zoom - 1}px,
      rgba(255,255,255,0.03) ${gridSize * zoom - 1}px,
      rgba(255,255,255,0.03) ${gridSize * zoom}px
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent ${gridSize * zoom - 1}px,
      rgba(255,255,255,0.03) ${gridSize * zoom - 1}px,
      rgba(255,255,255,0.03) ${gridSize * zoom}px
    )
  ` : undefined;

  // Filter elements by active screens
  // Elements with no screenIds are always visible
  // Elements with screenIds are visible if ANY of their screens is active
  const visibleElements = elements.filter(el => {
    if (el.screenIds.length === 0) return true;
    return el.screenIds.some(sid => activeScreenIds.includes(sid));
  });

  const sortedElements = [...visibleElements].sort((a, b) => a.zIndex - b.zIndex);

  // Marquee rect in screen pixels
  const marqueeStyle = marquee ? {
    position: 'fixed' as const,
    left: Math.min(marquee.startX, marquee.currentX),
    top: Math.min(marquee.startY, marquee.currentY),
    width: Math.abs(marquee.currentX - marquee.startX),
    height: Math.abs(marquee.currentY - marquee.startY),
    border: '1px solid var(--accent)',
    backgroundColor: 'rgba(124, 91, 245, 0.12)',
    borderRadius: 2,
    pointerEvents: 'none' as const,
    zIndex: 9999,
  } : null;

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden cursor-default"
      style={{ background: 'var(--bg-primary)' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onContextMenu={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.canvas === 'true') {
          e.preventDefault();
          setCanvasMenu({ x: e.clientX, y: e.clientY });
        }
      }}
    >
      {/* Canvas workspace */}
      <div
        data-canvas="true"
        style={{
          position: 'absolute',
          left: offset.x,
          top: offset.y,
          width: canvasSize.width * zoom,
          height: canvasSize.height * zoom,
          backgroundColor: canvasColor || 'var(--bg-secondary)',
          backgroundImage: gridPattern || 'none',
          borderRadius: 4,
          boxShadow: '0 0 60px rgba(0,0,0,0.5)',
        }}
      >
        {/* Elements */}
        {sortedElements.map(el => (
          el.visible && (
            <CanvasElement
              key={el.id}
              element={el}
              zoom={zoom}
              isSelected={selectedElementIds.includes(el.id)}
            />
          )
        ))}
      </div>

      {/* Marquee selection box */}
      {marqueeStyle && <div style={marqueeStyle} />}

      {/* Canvas right-click menu */}
      {canvasMenu && (
        <div
          style={{
            position: 'fixed',
            left: canvasMenu.x,
            top: canvasMenu.y,
            zIndex: 5000,
            minWidth: 160,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '4px 0',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          }}
          onMouseDown={e => e.stopPropagation()}
        >
          {clipboard.length > 0 && (
            <button onClick={() => { pasteClipboard(); setCanvasMenu(null); }} style={canvasMenuItemStyle}>
              Paste ({clipboard.length})
              <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>Ctrl+V</span>
            </button>
          )}
          <button onClick={() => { togglePicker(true); setCanvasMenu(null); }} style={canvasMenuItemStyle}>
            Add Component
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>[+]</span>
          </button>
          <div style={{ height: 1, background: 'var(--border)', margin: '3px 6px' }} />
          <button onClick={() => { undo(); setCanvasMenu(null); }} style={canvasMenuItemStyle}>
            Undo
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>Ctrl+Z</span>
          </button>
          <button onClick={() => { redo(); setCanvasMenu(null); }} style={canvasMenuItemStyle}>
            Redo
            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>Ctrl+Y</span>
          </button>
          <div style={{ height: 1, background: 'var(--border)', margin: '3px 6px' }} />
          <button onClick={() => { setCanvasZoom(1); setCanvasMenu(null); }} style={canvasMenuItemStyle}>
            Zoom 100%
          </button>
          <button onClick={() => {
            if (containerRef.current) {
              const rect = containerRef.current.getBoundingClientRect();
              setCanvasOffset({ x: (rect.width - canvasSize.width * zoom) / 2, y: (rect.height - canvasSize.height * zoom) / 2 });
            }
            setCanvasMenu(null);
          }} style={canvasMenuItemStyle}>
            Center Canvas
          </button>
        </div>
      )}
      {canvasMenu && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 4999 }}
          onClick={() => setCanvasMenu(null)}
          onContextMenu={(e) => { e.preventDefault(); setCanvasMenu(null); }}
        />
      )}

      {/* Zoom + coordinates indicator */}
      <div
        className="absolute bottom-4 right-4 px-3 py-1 rounded text-xs"
        style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', display: 'flex', gap: 12 }}
      >
        <span>{Math.round(zoom * 100)}%</span>
      </div>
    </div>
  );
}
