'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useUIForgeStore, UIElement } from '@/stores/uiforge-store';

interface ContextMenuProps {
  element: UIElement;
  position: { x: number; y: number };
  onClose: () => void;
}

const PRESET_COLORS = [
  '#e5484d', '#f76b15', '#f5a623', '#30a46c', '#0091ff',
  '#7c5bf5', '#e93d82', '#ffffff', '#888888', '#222222',
];

export function ContextMenu({ element, position, onClose }: ContextMenuProps) {
  const updateElement = useUIForgeStore(s => s.updateElement);
  const deleteElement = useUIForgeStore(s => s.deleteElement);
  const duplicateElement = useUIForgeStore(s => s.duplicateElement);
  const copySelected = useUIForgeStore(s => s.copySelected);
  const addCustomPreset = useUIForgeStore(s => s.addCustomPreset);
  const screens = useUIForgeStore(s => s.project.screens);
  const assignToScreen = useUIForgeStore(s => s.assignElementToScreen);
  const unassignFromScreen = useUIForgeStore(s => s.unassignElementFromScreen);
  const items = useUIForgeStore(s => s.project.items);
  const linkItem = useUIForgeStore(s => s.linkItem);

  const [subMenu, setSubMenu] = useState<'color' | 'outline' | 'link' | null>(null);
  const [aiNote, setAiNote] = useState(element.aiNote);
  const [showAiNote, setShowAiNote] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [adjustedPos, setAdjustedPos] = useState(position);

  const availableItems = items.filter(it => !element.linkedItems.includes(it.id));

  // Measure menu after render and clamp to viewport
  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 8;

      let x = position.x;
      let y = position.y;

      if (x + rect.width > vw - pad) x = vw - rect.width - pad;
      if (y + rect.height > vh - pad) y = vh - rect.height - pad;
      if (x < pad) x = pad;
      if (y < pad) y = pad;

      if (x !== adjustedPos.x || y !== adjustedPos.y) {
        setAdjustedPos({ x, y });
      }
    };

    // Measure on mount and after any content change
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position.x, position.y, showAiNote, subMenu]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    setTimeout(() => document.addEventListener('mousedown', handler), 10);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [onClose]);

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: adjustedPos.x,
    top: adjustedPos.y,
    zIndex: 5000,
    minWidth: 220,
    maxHeight: 'calc(100vh - 16px)',
    overflowY: 'auto',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    padding: '6px 0',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    fontSize: 13,
  };

  const itemStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '7px 14px',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    background: 'none',
    border: 'none',
    width: '100%',
    textAlign: 'left',
    fontSize: 13,
  };

  const hoverProps = {
    onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = 'var(--bg-surface)';
    },
    onMouseLeave: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.style.background = 'none';
    },
  };

  const sep = <div style={{ height: 1, background: 'var(--border)', margin: '4px 8px' }} />;

  const labelStyle: React.CSSProperties = {
    fontSize: 10,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    padding: '4px 14px 2px',
    fontWeight: 700,
  };

  const saveAiNote = useCallback(() => {
    updateElement(element.id, { aiNote });
  }, [aiNote, element.id, updateElement]);

  return (
    <div ref={menuRef} style={menuStyle} onClick={e => e.stopPropagation()}>
      {/* Header */}
      <div style={{ padding: '4px 14px 6px', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
        {element.name} ({element.type})
      </div>
      {sep}

      {/* Color */}
      <div style={labelStyle}>Color</div>
      <div style={{ padding: '4px 14px 8px', display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        {PRESET_COLORS.map(c => (
          <button
            key={c}
            onClick={() => updateElement(element.id, { color: c })}
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              border: element.color === c ? '2px solid white' : '1px solid var(--border)',
              background: c,
              cursor: 'pointer',
              padding: 0,
            }}
          />
        ))}
        <input
          type="color"
          value={element.color || '#7c5bf5'}
          onChange={e => updateElement(element.id, { color: e.target.value })}
          style={{ width: 22, height: 22, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer', padding: 0, background: 'none' }}
          title="Custom color"
        />
        {element.color && (
          <button
            onClick={() => updateElement(element.id, { color: null })}
            style={{ fontSize: 10, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}
          >
            Reset
          </button>
        )}
      </div>

      {/* Opacity */}
      <div style={labelStyle}>Opacity</div>
      <div style={{ padding: '4px 14px 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={element.opacity}
          onChange={e => updateElement(element.id, { opacity: parseFloat(e.target.value) })}
          style={{ flex: 1, accentColor: 'var(--accent)' }}
        />
        <span style={{ fontSize: 11, color: 'var(--text-secondary)', minWidth: 32, textAlign: 'right' }}>
          {Math.round(element.opacity * 100)}%
        </span>
      </div>

      {/* Outline */}
      <div style={labelStyle}>Outline</div>
      <div style={{ padding: '4px 14px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="color"
            value={element.outlineColor || '#ffffff'}
            onChange={e => updateElement(element.id, { outlineColor: e.target.value, outlineWidth: element.outlineWidth || 2 })}
            style={{ width: 22, height: 22, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer', padding: 0, background: 'none' }}
          />
          <input
            type="range"
            min={0}
            max={8}
            step={1}
            value={element.outlineWidth}
            onChange={e => updateElement(element.id, { outlineWidth: parseInt(e.target.value) })}
            style={{ flex: 1, accentColor: 'var(--accent)' }}
          />
          <span style={{ fontSize: 11, color: 'var(--text-secondary)', minWidth: 24 }}>{element.outlineWidth}px</span>
          {element.outlineWidth > 0 && (
            <button
              onClick={() => updateElement(element.id, { outlineColor: null, outlineWidth: 0 })}
              style={{ fontSize: 10, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Off
            </button>
          )}
        </div>
      </div>

      {/* Border Radius */}
      <div style={labelStyle}>Border Radius</div>
      <div style={{ padding: '4px 14px 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          type="range"
          min={0}
          max={50}
          step={1}
          value={element.borderRadius}
          onChange={e => updateElement(element.id, { borderRadius: parseInt(e.target.value) })}
          style={{ flex: 1, accentColor: 'var(--accent)' }}
        />
        <span style={{ fontSize: 11, color: 'var(--text-secondary)', minWidth: 32, textAlign: 'right' }}>{element.borderRadius}px</span>
      </div>

      {sep}

      {/* Text */}
      <div style={labelStyle}>Text</div>
      <div style={{ padding: '4px 14px 8px' }}>
        <input
          value={element.text}
          onChange={e => updateElement(element.id, { text: e.target.value, name: e.target.value || element.name })}
          placeholder="Display text..."
          style={{ width: '100%', padding: '4px 8px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', fontSize: 12, outline: 'none' }}
        />
      </div>

      {/* Font Size */}
      <div style={labelStyle}>Font Size</div>
      <div style={{ padding: '4px 14px 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
        <input
          type="number"
          min={1}
          max={element.fontSizeMode === 'percent' ? 100 : 200}
          value={element.fontSize}
          onChange={e => updateElement(element.id, { fontSize: parseFloat(e.target.value) || 14 })}
          style={{ width: 50, padding: '4px 6px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', fontSize: 11, outline: 'none' }}
        />
        <button
          onClick={() => updateElement(element.id, { fontSizeMode: element.fontSizeMode === 'px' ? 'percent' : 'px', fontSize: element.fontSizeMode === 'px' ? 40 : 14 })}
          style={{ padding: '3px 8px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--accent)', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
        >
          {element.fontSizeMode === 'px' ? 'px' : '%'}
        </button>
        <input
          type="color"
          value={element.textColor || '#ffffff'}
          onChange={e => updateElement(element.id, { textColor: e.target.value })}
          title="Text color"
          style={{ width: 22, height: 22, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer', padding: 0, background: 'none' }}
        />
      </div>

      {/* Icon (for buttons) */}
      {element.type === 'button' && (
        <>
          <div style={labelStyle}>Icon</div>
          <div style={{ padding: '4px 14px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <label style={{ padding: '3px 8px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-secondary)', fontSize: 11, cursor: 'pointer' }}>
                {element.iconUrl ? 'Change' : 'Upload'}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => updateElement(element.id, { iconUrl: reader.result as string });
                  reader.readAsDataURL(file);
                }} />
              </label>
              {element.iconUrl && (
                <>
                  <img src={element.iconUrl} alt="" style={{ width: 20, height: 20, borderRadius: 3, objectFit: 'contain' }} />
                  <button onClick={() => updateElement(element.id, { iconUrl: null })} style={{ fontSize: 10, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>Remove</button>
                </>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input type="checkbox" checked={element.iconOnly} onChange={e => updateElement(element.id, { iconOnly: e.target.checked })} style={{ accentColor: 'var(--accent)' }} />
                Icon only
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input type="checkbox" checked={element.showTooltip} onChange={e => updateElement(element.id, { showTooltip: e.target.checked })} style={{ accentColor: 'var(--accent)' }} />
                Hover tooltip
              </label>
            </div>
          </div>
        </>
      )}

      {sep}

      {/* AI Note */}
      <div style={labelStyle}>AI Note</div>
      {showAiNote ? (
        <div style={{ padding: '4px 14px 8px' }}>
          <textarea
            value={aiNote}
            onChange={e => setAiNote(e.target.value)}
            onBlur={saveAiNote}
            placeholder="Describe what this element should do..."
            rows={3}
            autoFocus
            style={{
              width: '100%',
              padding: '6px 8px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              color: 'var(--text-primary)',
              fontSize: 12,
              outline: 'none',
              resize: 'vertical',
              fontFamily: 'inherit',
            }}
          />
        </div>
      ) : (
        <button
          style={{ ...itemStyle, color: element.aiNote ? 'var(--text-primary)' : 'var(--text-muted)' }}
          {...hoverProps}
          onClick={() => setShowAiNote(true)}
        >
          {element.aiNote ? `"${element.aiNote.slice(0, 40)}${element.aiNote.length > 40 ? '...' : ''}"` : 'Add AI note...'}
        </button>
      )}

      {sep}

      {/* Link Item */}
      {availableItems.length > 0 && (
        <>
          {subMenu === 'link' ? (
            <div style={{ maxHeight: 150, overflowY: 'auto' }}>
              {availableItems.map(item => (
                <button
                  key={item.id}
                  style={itemStyle}
                  {...hoverProps}
                  onClick={() => { linkItem(element.id, item.id); setSubMenu(null); }}
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" style={{ width: 18, height: 18, borderRadius: 3, objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: 18, height: 18, borderRadius: 3, background: 'var(--accent-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: 'white' }}>
                      {item.name[0]?.toUpperCase()}
                    </div>
                  )}
                  {item.name}
                </button>
              ))}
            </div>
          ) : (
            <button style={itemStyle} {...hoverProps} onClick={() => setSubMenu('link')}>
              <span style={{ opacity: 0.7 }}>+</span> Link Item ({availableItems.length} available)
            </button>
          )}
          {sep}
        </>
      )}

      {/* Screen assignment */}
      {screens.length > 0 && (
        <>
          <div style={labelStyle}>Screens</div>
          <div style={{ padding: '4px 14px 8px', display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {screens.map(sc => {
              const assigned = element.screenIds.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  onClick={() => assigned ? unassignFromScreen(element.id, sc.id) : assignToScreen(element.id, sc.id)}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 4,
                    border: assigned ? `1px solid ${sc.color}` : '1px solid var(--border)',
                    background: assigned ? `${sc.color}25` : 'var(--bg-surface)',
                    color: assigned ? sc.color : 'var(--text-muted)',
                    fontSize: 10,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {sc.name}
                </button>
              );
            })}
          </div>
          {sep}
        </>
      )}

      {/* Actions */}
      <button style={itemStyle} {...hoverProps} onClick={() => { copySelected(); onClose(); }}>
        Copy
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>Ctrl+C</span>
      </button>
      <button style={itemStyle} {...hoverProps} onClick={() => { duplicateElement(element.id); onClose(); }}>
        Duplicate
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>Ctrl+D</span>
      </button>
      <button style={itemStyle} {...hoverProps} onClick={() => {
        addCustomPreset({
          name: element.text || element.name,
          description: element.aiNote || `Custom ${element.type}`,
          baseType: element.type,
          iconUrl: element.iconUrl,
          defaults: {
            text: element.text,
            fontSize: element.fontSize,
            fontSizeMode: element.fontSizeMode,
            textColor: element.textColor,
            color: element.color,
            opacity: element.opacity,
            outlineColor: element.outlineColor,
            outlineWidth: element.outlineWidth,
            borderRadius: element.borderRadius,
            iconUrl: element.iconUrl,
            iconOnly: element.iconOnly,
            showTooltip: element.showTooltip,
            aiNote: element.aiNote,
            size: { ...element.size },
          },
        });
        onClose();
      }}>
        Save as Preset
      </button>
      <button
        style={itemStyle} {...hoverProps}
        onClick={() => { updateElement(element.id, { locked: !element.locked }); onClose(); }}
      >
        {element.locked ? 'Unlock' : 'Lock'}
      </button>
      <button
        style={itemStyle} {...hoverProps}
        onClick={() => { updateElement(element.id, { visible: false }); onClose(); }}
      >
        Hide
      </button>
      {sep}
      <button
        style={{ ...itemStyle, color: 'var(--danger)' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(229,72,77,0.1)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
        onClick={() => { deleteElement(element.id); onClose(); }}
      >
        Delete
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>Del</span>
      </button>
    </div>
  );
}
