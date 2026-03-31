'use client';

import { useCallback, useRef, useState } from 'react';
import { useUIForgeStore, UIElement } from '@/stores/uiforge-store';
import { getComponentDef } from '@/lib/component-registry';
import { ElementPopover } from '../popover/ElementPopover';
import { ContextMenu } from './ContextMenu';

interface CanvasElementProps {
  element: UIElement;
  zoom: number;
  isSelected: boolean;
}

const HANDLE_SIZE = 8;

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export function CanvasElement({ element, zoom, isSelected }: CanvasElementProps) {
  const selectElement = useUIForgeStore(s => s.selectElement);
  const moveElement = useUIForgeStore(s => s.moveElement);
  const moveSelectedElements = useUIForgeStore(s => s.moveSelectedElements);
  const selectedElementIds = useUIForgeStore(s => s.selectedElementIds);
  const resizeElement = useUIForgeStore(s => s.resizeElement);
  const setHoveredElement = useUIForgeStore(s => s.setHoveredElement);
  const hoveredId = useUIForgeStore(s => s.hoveredElementId);

  const [showPopover, setShowPopover] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);
  const isResizing = useRef<ResizeDir | null>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const elementStart = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const def = getComponentDef(element.type);
  const isHovered = hoveredId === element.id;

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (element.locked) return;
    e.stopPropagation();

    // Shift+click for additive selection
    if (e.shiftKey) {
      selectElement(element.id, true);
    } else if (!isSelected) {
      selectElement(element.id);
    }
    // If already selected (no shift), don't change selection — allow multi-drag

    // Push undo before moving
    useUIForgeStore.getState().pushUndo();

    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
    elementStart.current = {
      x: element.position.x,
      y: element.position.y,
      w: element.size.width,
      h: element.size.height,
    };

    let lastClientX = e.clientX;
    let lastClientY = e.clientY;

    const handleMoveFixed = (ev: MouseEvent) => {
      if (!isDragging.current) return;

      const currentIds = useUIForgeStore.getState().selectedElementIds;
      const isMulti = currentIds.length > 1 && currentIds.includes(element.id);

      if (isMulti) {
        const ddx = (ev.clientX - lastClientX) / zoom;
        const ddy = (ev.clientY - lastClientY) / zoom;
        lastClientX = ev.clientX;
        lastClientY = ev.clientY;
        moveSelectedElements(ddx, ddy);
      } else {
        const dx = (ev.clientX - dragStart.current.x) / zoom;
        const dy = (ev.clientY - dragStart.current.y) / zoom;
        moveElement(element.id, {
          x: elementStart.current.x + dx,
          y: elementStart.current.y + dy,
        });
      }
    };

    const handleUp = () => {
      isDragging.current = false;
      window.removeEventListener('mousemove', handleMoveFixed);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMoveFixed);
    window.addEventListener('mouseup', handleUp);
  }, [element, zoom, isSelected, selectElement, moveElement, moveSelectedElements]);

  const handleResizeStart = useCallback((e: React.MouseEvent, dir: ResizeDir) => {
    e.stopPropagation();
    e.preventDefault();
    useUIForgeStore.getState().pushUndo();
    isResizing.current = dir;
    dragStart.current = { x: e.clientX, y: e.clientY };
    elementStart.current = {
      x: element.position.x,
      y: element.position.y,
      w: element.size.width,
      h: element.size.height,
    };

    const state = useUIForgeStore.getState();
    const multiResize = isSelected && selectedElementIds.length > 1;

    // Snapshot all selected elements at start for collective resize
    const selectedSnapshots = multiResize
      ? state.project.elements
          .filter(el => selectedElementIds.includes(el.id))
          .map(el => ({ id: el.id, x: el.position.x, y: el.position.y, w: el.size.width, h: el.size.height }))
      : [];

    // Compute bounding box of all selected
    let bboxX = 0, bboxY = 0, bboxW = 0, bboxH = 0;
    if (multiResize && selectedSnapshots.length > 0) {
      const minX = Math.min(...selectedSnapshots.map(s => s.x));
      const minY = Math.min(...selectedSnapshots.map(s => s.y));
      const maxX = Math.max(...selectedSnapshots.map(s => s.x + s.w));
      const maxY = Math.max(...selectedSnapshots.map(s => s.y + s.h));
      bboxX = minX; bboxY = minY; bboxW = maxX - minX; bboxH = maxY - minY;
    }

    // Snap-to-size for single element
    const SNAP_THRESHOLD = 8;
    const otherElements = state.project.elements.filter(el => !selectedElementIds.includes(el.id));
    const otherWidths = [...new Set(otherElements.map(el => el.size.width))];
    const otherHeights = [...new Set(otherElements.map(el => el.size.height))];
    const snapToOthers = (val: number, targets: number[]) => {
      for (const t of targets) {
        if (Math.abs(val - t) < SNAP_THRESHOLD) return t;
      }
      return val;
    };

    const handleMove = (ev: MouseEvent) => {
      if (!isResizing.current) return;
      const dx = (ev.clientX - dragStart.current.x) / zoom;
      const dy = (ev.clientY - dragStart.current.y) / zoom;
      const d = isResizing.current;

      if (multiResize && bboxW > 0 && bboxH > 0) {
        // Compute scale factors from bbox resize
        let newBW = bboxW;
        let newBH = bboxH;
        let originX = bboxX;
        let originY = bboxY;

        if (d.includes('e')) newBW += dx;
        if (d.includes('w')) { newBW -= dx; originX = bboxX + bboxW - newBW; }
        if (d.includes('s')) newBH += dy;
        if (d.includes('n')) { newBH -= dy; originY = bboxY + bboxH - newBH; }

        const scaleX = Math.max(0.1, newBW / bboxW);
        const scaleY = Math.max(0.1, newBH / bboxH);

        // Apply scale to each element relative to origin
        for (const snap of selectedSnapshots) {
          const relX = snap.x - bboxX;
          const relY = snap.y - bboxY;
          const newX = originX + relX * scaleX;
          const newY = originY + relY * scaleY;
          const newW = Math.max(16, snap.w * scaleX);
          const newH = Math.max(16, snap.h * scaleY);

          useUIForgeStore.getState().updateElement(snap.id, {
            position: { x: newX, y: newY },
            size: { width: newW, height: newH },
          });
        }
      } else {
        // Single element resize
        const { snapToGrid: snap, gridSize } = useUIForgeStore.getState();
        let newW = elementStart.current.w;
        let newH = elementStart.current.h;
        let newX = elementStart.current.x;
        let newY = elementStart.current.y;

        if (d.includes('e')) newW += dx;
        if (d.includes('w')) { newW -= dx; newX += dx; }
        if (d.includes('s')) newH += dy;
        if (d.includes('n')) { newH -= dy; newY += dy; }

        // Snap to grid
        if (snap) {
          newW = Math.round(newW / gridSize) * gridSize || gridSize;
          newH = Math.round(newH / gridSize) * gridSize || gridSize;
          newX = Math.round(newX / gridSize) * gridSize;
          newY = Math.round(newY / gridSize) * gridSize;
        }

        // Also snap to other element sizes
        const snappedW = snapToOthers(newW, otherWidths);
        const snappedH = snapToOthers(newH, otherHeights);
        if (d.includes('w') && snappedW !== newW) newX += (newW - snappedW);
        if (d.includes('n') && snappedH !== newH) newY += (newH - snappedH);
        newW = snappedW;
        newH = snappedH;

        resizeElement(element.id, { width: newW, height: newH });
        if (d.includes('w') || d.includes('n')) {
          moveElement(element.id, { x: newX, y: newY });
        }
      }
    };

    const handleUp = () => {
      isResizing.current = null;
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
  }, [element, zoom, isSelected, selectedElementIds, resizeElement, moveElement]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    // Don't override shift+click selection from mouseDown
    if (e.shiftKey) return;
    // Don't replace multi-selection when clicking an already-selected element
    if (isSelected && selectedElementIds.length > 1) return;
    selectElement(element.id);
  }, [element.id, isSelected, selectedElementIds, selectElement]);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    selectElement(element.id);
    setShowPopover(true);
  }, [element.id, selectElement]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    selectElement(element.id);
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, [element.id, selectElement]);

  // Handle item drop linking
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const itemId = e.dataTransfer.getData('item-id');
    if (itemId) {
      useUIForgeStore.getState().linkItem(element.id, itemId);
    }
  }, [element.id]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    const itemId = e.dataTransfer.types.includes('item-id');
    if (itemId) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'link';
    }
  }, []);

  const computedFontSize = () => {
    if (element.fontSizeMode === 'percent') {
      return (element.fontSize / 100) * element.size.height * zoom;
    }
    return element.fontSize * zoom;
  };

  const displayText = element.text || element.name;

  const renderContent = () => {
    const ec = element.color;
    const fs = computedFontSize();
    const tc = element.textColor || undefined;
    const style: React.CSSProperties = {
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: fs,
      color: tc || 'var(--text-secondary)',
      overflow: 'hidden',
      userSelect: 'none',
    };

    // Icon button rendering
    if (element.type === 'button' && element.iconOnly && element.iconUrl) {
      return (
        <div style={{ ...style, background: ec || 'var(--accent)', borderRadius: 6 * zoom, position: 'relative' }} title={element.showTooltip ? displayText : undefined}>
          <img src={element.iconUrl} alt={displayText} style={{ width: '60%', height: '60%', objectFit: 'contain' }} />
        </div>
      );
    }

    // Button with icon + text
    if (element.type === 'button' && element.iconUrl) {
      return (
        <div style={{ ...style, background: ec || 'var(--accent)', borderRadius: 6 * zoom, color: tc || 'white', fontWeight: 600, gap: 4 * zoom, paddingInline: 8 * zoom }} title={element.showTooltip ? displayText : undefined}>
          <img src={element.iconUrl} alt="" style={{ width: fs * 1.2, height: fs * 1.2, objectFit: 'contain' }} />
          {displayText}
        </div>
      );
    }

    switch (element.type) {
      case 'button':
        return (
          <div style={{ ...style, background: ec || 'var(--accent)', borderRadius: 6 * zoom, color: tc || 'white', fontWeight: 600 }} title={element.showTooltip ? displayText : undefined}>
            {displayText}
          </div>
        );
      case 'panel':
        return (
          <div style={{ ...style, background: ec || 'rgba(255,255,255,0.05)', border: `1px solid rgba(255,255,255,0.1)`, borderRadius: (element.properties.cornerRadius as number || 8) * zoom }}>
            <span style={{ opacity: 0.5, fontSize: fs }}>{displayText}</span>
          </div>
        );
      case 'text':
        return (
          <div style={{ ...style, justifyContent: 'flex-start', paddingLeft: 4 * zoom, color: tc || 'var(--text-primary)' }}>
            {displayText}
          </div>
        );
      case 'progressbar':
        return (
          <div style={{ ...style, background: 'rgba(255,255,255,0.08)', borderRadius: 4 * zoom, overflow: 'hidden', padding: 0 }}>
            <div style={{ width: `${element.properties.value as number || 75}%`, height: '100%', background: ec || 'var(--accent)', borderRadius: 4 * zoom }} />
          </div>
        );
      case 'statbar':
        return (
          <div style={{ ...style, background: 'rgba(255,255,255,0.08)', borderRadius: 4 * zoom, overflow: 'hidden', padding: 0 }}>
            <div style={{ width: `${((element.properties.value as number || 80) / (element.properties.max as number || 100)) * 100}%`, height: '100%', background: ec || (element.properties.color as string) || '#e5484d', borderRadius: 4 * zoom }} />
          </div>
        );
      case 'slider':
        return (
          <div style={{ ...style, flexDirection: 'column', gap: 2 }}>
            <div style={{ width: '100%', height: 4 * zoom, background: 'rgba(255,255,255,0.1)', borderRadius: 2 * zoom, position: 'relative' }}>
              <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 12 * zoom, height: 12 * zoom, borderRadius: '50%', background: ec || 'var(--accent)' }} />
            </div>
          </div>
        );
      case 'input':
        return (
          <div style={{ ...style, background: ec || 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 4 * zoom, paddingLeft: 8 * zoom, justifyContent: 'flex-start', color: 'var(--text-muted)' }}>
            {(element.properties.placeholder as string) || 'Enter text...'}
          </div>
        );
      case 'toggle':
        return (
          <div style={{ ...style, background: ec || 'var(--accent)', borderRadius: 12 * zoom, position: 'relative' }}>
            <div style={{ position: 'absolute', right: 2 * zoom, width: 20 * zoom, height: 20 * zoom, borderRadius: '50%', background: 'white' }} />
          </div>
        );
      case 'inventoryslot':
      case 'hotbarslot':
        return (
          <div style={{ ...style, background: ec || 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.15)', borderRadius: 4 * zoom }}>
            {element.linkedItems.length > 0 ? '📦' : ''}
          </div>
        );
      case 'itemgrid':
        const cols = (element.properties.columns as number) || 4;
        const rows = (element.properties.rows as number) || 4;
        return (
          <div style={{ ...style, display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)`, gap: 2 * zoom, padding: 2 * zoom }}>
            {Array.from({ length: cols * rows }).map((_, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2 * zoom }} />
            ))}
          </div>
        );
      case 'minimap':
        return (
          <div style={{ ...style, background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.15)', borderRadius: element.properties.shape === 'circle' ? '50%' : 8 * zoom }}>
            <span style={{ opacity: 0.3, fontSize: 10 * zoom }}>Minimap</span>
          </div>
        );
      case 'grid':
        const gCols = (element.properties.columns as number) || 4;
        const gRows = (element.properties.rows as number) || 3;
        return (
          <div style={{ ...style, display: 'grid', gridTemplateColumns: `repeat(${gCols}, 1fr)`, gridTemplateRows: `repeat(${gRows}, 1fr)`, gap: (element.properties.gap as number || 4) * zoom, padding: 4 * zoom, background: 'rgba(255,255,255,0.03)', borderRadius: 4 * zoom }}>
            {Array.from({ length: gCols * gRows }).map((_, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 2 * zoom }} />
            ))}
          </div>
        );
      case 'toolbar':
        return (
          <div style={{ ...style, background: ec || 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6 * zoom, gap: 4 * zoom, paddingInline: 8 * zoom }}>
            {['⬜', '⬜', '⬜'].map((_, i) => (
              <div key={i} style={{ width: 32 * zoom, height: 32 * zoom, background: 'rgba(255,255,255,0.08)', borderRadius: 4 * zoom }} />
            ))}
          </div>
        );
      case 'divider':
        return <div style={{ width: '100%', height: '100%', background: 'rgba(255,255,255,0.15)' }} />;
      case 'spacer':
        return <div style={{ width: '100%', height: '100%', border: '1px dashed rgba(255,255,255,0.1)' }} />;
      default:
        return (
          <div style={{ ...style, background: ec || 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6 * zoom }}>
            <span style={{ opacity: 0.5 }}>{def.icon} {element.name}</span>
          </div>
        );
    }
  };

  const resizeHandles: { dir: ResizeDir; cursor: string; style: React.CSSProperties }[] = [
    { dir: 'nw', cursor: 'nw-resize', style: { top: -HANDLE_SIZE/2, left: -HANDLE_SIZE/2 } },
    { dir: 'ne', cursor: 'ne-resize', style: { top: -HANDLE_SIZE/2, right: -HANDLE_SIZE/2 } },
    { dir: 'sw', cursor: 'sw-resize', style: { bottom: -HANDLE_SIZE/2, left: -HANDLE_SIZE/2 } },
    { dir: 'se', cursor: 'se-resize', style: { bottom: -HANDLE_SIZE/2, right: -HANDLE_SIZE/2 } },
    { dir: 'n', cursor: 'n-resize', style: { top: -HANDLE_SIZE/2, left: '50%', marginLeft: -HANDLE_SIZE/2 } },
    { dir: 's', cursor: 's-resize', style: { bottom: -HANDLE_SIZE/2, left: '50%', marginLeft: -HANDLE_SIZE/2 } },
    { dir: 'e', cursor: 'e-resize', style: { top: '50%', right: -HANDLE_SIZE/2, marginTop: -HANDLE_SIZE/2 } },
    { dir: 'w', cursor: 'w-resize', style: { top: '50%', left: -HANDLE_SIZE/2, marginTop: -HANDLE_SIZE/2 } },
  ];

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: element.position.x * zoom,
          top: element.position.y * zoom,
          width: element.size.width * zoom,
          height: element.size.height * zoom,
          cursor: element.locked ? 'default' : 'move',
          outline: isSelected ? '2px solid var(--accent)' : isHovered ? '1px solid var(--accent-muted)' : element.outlineWidth > 0 ? `${element.outlineWidth}px solid ${element.outlineColor || '#fff'}` : 'none',
          outlineOffset: isSelected || isHovered ? 2 : 0,
          zIndex: element.zIndex,
          opacity: element.opacity,
          borderRadius: element.borderRadius > 0 ? element.borderRadius * zoom : undefined,
          overflow: element.borderRadius > 0 ? 'hidden' : undefined,
        }}
        onMouseDown={handleMouseDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onMouseEnter={() => setHoveredElement(element.id)}
        onMouseLeave={() => setHoveredElement(null)}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        {renderContent()}

        {/* Linked item badges */}
        {element.linkedItems.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: -8,
              right: -8,
              background: 'var(--accent)',
              borderRadius: '50%',
              width: 18,
              height: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontWeight: 700,
              color: 'white',
              zIndex: 1000,
            }}
          >
            {element.linkedItems.length}
          </div>
        )}

        {/* AI note indicator */}
        {element.aiNote && (
          <div
            style={{
              position: 'absolute',
              top: -8,
              left: -8,
              background: 'var(--warning)',
              borderRadius: '50%',
              width: 16,
              height: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 9,
              zIndex: 1000,
            }}
          >
            AI
          </div>
        )}

        {/* Hover label */}
        {isHovered && !isSelected && (
          <div style={{
            position: 'absolute',
            top: -20,
            left: 0,
            fontSize: 10,
            color: 'var(--accent)',
            background: 'var(--bg-elevated)',
            padding: '1px 6px',
            borderRadius: 3,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            zIndex: 1000,
          }}>
            {element.text || element.name}
          </div>
        )}

        {/* Screen color dots */}
        {element.screenIds.length > 0 && (
          <div style={{ position: 'absolute', bottom: -10, left: 0, display: 'flex', gap: 2, zIndex: 1000 }}>
            {element.screenIds.map(sid => {
              const screen = useUIForgeStore.getState().project.screens.find(s => s.id === sid);
              return screen ? (
                <div key={sid} style={{ width: 8, height: 8, borderRadius: '50%', background: screen.color, border: '1px solid rgba(0,0,0,0.3)' }} />
              ) : null;
            })}
          </div>
        )}

        {/* Resize handles */}
        {isSelected && !element.locked && resizeHandles.map(({ dir, cursor, style }) => (
          <div
            key={dir}
            style={{
              position: 'absolute',
              width: HANDLE_SIZE,
              height: HANDLE_SIZE,
              background: 'var(--accent)',
              border: '1px solid white',
              borderRadius: 2,
              cursor,
              zIndex: 1001,
              ...style,
            }}
            onMouseDown={(e) => handleResizeStart(e, dir)}
          />
        ))}
      </div>

      {/* Popover */}
      {isSelected && showPopover && (
        <ElementPopover
          element={element}
          zoom={zoom}
          onClose={() => setShowPopover(false)}
        />
      )}

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          element={element}
          position={contextMenu}
          onClose={() => setContextMenu(null)}
        />
      )}
    </>
  );
}
