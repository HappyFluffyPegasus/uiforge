'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useUIForgeStore, UIElement } from '@/stores/uiforge-store';

interface ElementPopoverProps {
  element: UIElement;
  zoom: number;
  onClose: () => void;
}

export function ElementPopover({ element, zoom, onClose }: ElementPopoverProps) {
  const updateElement = useUIForgeStore(s => s.updateElement);
  const deleteElement = useUIForgeStore(s => s.deleteElement);
  const unlinkItem = useUIForgeStore(s => s.unlinkItem);
  const items = useUIForgeStore(s => s.project.items);
  const linkItem = useUIForgeStore(s => s.linkItem);
  const canvasOffset = useUIForgeStore(s => s.canvasOffset);

  const [name, setName] = useState(element.name);
  const [aiNote, setAiNote] = useState(element.aiNote);
  const [color, setColor] = useState(element.color || '');
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const linkedItems = items.filter(it => element.linkedItems.includes(it.id));
  const availableItems = items.filter(it => !element.linkedItems.includes(it.id));

  // Update store on blur
  const saveName = useCallback(() => {
    if (name !== element.name) updateElement(element.id, { name, text: name });
  }, [name, element.id, element.name, updateElement]);

  const saveNote = useCallback(() => {
    if (aiNote !== element.aiNote) updateElement(element.id, { aiNote });
  }, [aiNote, element.id, element.aiNote, updateElement]);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        saveName();
        saveNote();
        onClose();
      }
    };
    // Delay so the click that opened us doesn't immediately close
    const timer = setTimeout(() => document.addEventListener('mousedown', handler), 50);
    return () => { clearTimeout(timer); document.removeEventListener('mousedown', handler); };
  }, [onClose, saveName, saveNote]);

  // Position popover to the right of the element
  const popX = canvasOffset.x + (element.position.x + element.size.width) * zoom + 12;
  const popY = canvasOffset.y + element.position.y * zoom;

  return (
    <div
      ref={popoverRef}
      style={{
        position: 'fixed',
        left: popX,
        top: popY,
        width: 280,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 16,
        zIndex: 2000,
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxHeight: '80vh',
        overflowY: 'auto',
      }}
    >
      {/* Name */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Name</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          onBlur={saveName}
          style={{
            width: '100%',
            marginTop: 4,
            padding: '6px 10px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            color: 'var(--text-primary)',
            fontSize: 13,
            outline: 'none',
          }}
        />
      </div>

      {/* Size & Position */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div>
          <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>Size</label>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {Math.round(element.size.width)} x {Math.round(element.size.height)}
          </div>
        </div>
        <div>
          <label style={{ fontSize: 11, color: 'var(--text-muted)' }}>Position</label>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
            {Math.round(element.position.x)}, {Math.round(element.position.y)}
          </div>
        </div>
      </div>

      {/* Color */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Color</label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
          <input
            type="color"
            value={color || '#7c5bf5'}
            onChange={e => {
              setColor(e.target.value);
              updateElement(element.id, { color: e.target.value });
            }}
            style={{
              width: 32,
              height: 32,
              padding: 0,
              border: '2px solid var(--border)',
              borderRadius: 6,
              cursor: 'pointer',
              background: 'none',
            }}
          />
          {color && (
            <button
              onClick={() => { setColor(''); updateElement(element.id, { color: null }); }}
              style={{
                padding: '4px 8px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                fontSize: 11,
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          )}
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{color || 'Default'}</span>
        </div>
      </div>

      {/* Linked Items */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
          Linked Items
        </label>
        <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {linkedItems.map(item => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '4px 8px',
                background: 'var(--bg-surface)',
                borderRadius: 6,
                fontSize: 12,
              }}
            >
              {item.imageUrl ? (
                <img src={item.imageUrl} alt="" style={{ width: 20, height: 20, borderRadius: 3, objectFit: 'cover' }} />
              ) : (
                <div style={{ width: 20, height: 20, borderRadius: 3, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'white' }}>
                  {item.name[0]?.toUpperCase()}
                </div>
              )}
              <span style={{ flex: 1, color: 'var(--text-primary)' }}>{item.name}</span>
              <button
                onClick={() => unlinkItem(element.id, item.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: 14,
                  padding: 0,
                  lineHeight: 1,
                }}
              >
                x
              </button>
            </div>
          ))}

          {showLinkPicker ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
              {availableItems.length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--text-muted)', padding: 4 }}>No items available. Import some first!</div>
              ) : (
                availableItems.map(item => (
                  <button
                    key={item.id}
                    onClick={() => { linkItem(element.id, item.id); setShowLinkPicker(false); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '4px 8px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      fontSize: 12,
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="" style={{ width: 20, height: 20, borderRadius: 3, objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 20, height: 20, borderRadius: 3, background: 'var(--accent-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'white' }}>
                        {item.name[0]?.toUpperCase()}
                      </div>
                    )}
                    {item.name}
                  </button>
                ))
              )}
              <button
                onClick={() => setShowLinkPicker(false)}
                style={{ fontSize: 11, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 4, textAlign: 'left' }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLinkPicker(true)}
              style={{
                padding: '4px 8px',
                background: 'none',
                border: '1px dashed var(--border)',
                borderRadius: 6,
                fontSize: 12,
                color: 'var(--accent)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              + Link item
            </button>
          )}
        </div>
      </div>

      {/* AI Note */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
          AI Note
        </label>
        <textarea
          value={aiNote}
          onChange={e => setAiNote(e.target.value)}
          onBlur={saveNote}
          placeholder="Describe what this element should do..."
          rows={3}
          style={{
            width: '100%',
            marginTop: 4,
            padding: '8px 10px',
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

      {/* Delete */}
      <button
        onClick={() => { deleteElement(element.id); onClose(); }}
        style={{
          padding: '6px 12px',
          background: 'rgba(229, 72, 77, 0.15)',
          border: '1px solid rgba(229, 72, 77, 0.3)',
          borderRadius: 6,
          fontSize: 12,
          color: 'var(--danger)',
          cursor: 'pointer',
          textAlign: 'center',
        }}
      >
        Delete Element
      </button>
    </div>
  );
}
