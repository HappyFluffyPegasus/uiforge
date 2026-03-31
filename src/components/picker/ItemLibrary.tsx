'use client';

import { useState } from 'react';
import { useUIForgeStore } from '@/stores/uiforge-store';
import { SmartImport } from './SmartImport';

export function ItemLibrary() {
  const items = useUIForgeStore(s => s.project.items);
  const deleteItem = useUIForgeStore(s => s.deleteItem);
  const addItem = useUIForgeStore(s => s.addItem);
  const toggleImportDialog = useUIForgeStore(s => s.toggleImportDialog);
  const importDialogOpen = useUIForgeStore(s => s.importDialogOpen);

  const [addingManual, setAddingManual] = useState(false);
  const [manualName, setManualName] = useState('');

  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    e.dataTransfer.setData('item-id', itemId);
    e.dataTransfer.effectAllowed = 'link';
  };

  const handleAddManual = () => {
    if (manualName.trim()) {
      addItem({ name: manualName.trim(), imageUrl: null, description: '' });
      setManualName('');
      setAddingManual(false);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Actions */}
      <div style={{ padding: 12, display: 'flex', gap: 8 }}>
        <button
          onClick={() => toggleImportDialog(true)}
          style={{
            flex: 1,
            padding: '8px 12px',
            background: 'var(--accent)',
            border: 'none',
            borderRadius: 8,
            color: 'white',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Import Items
        </button>
        <button
          onClick={() => setAddingManual(true)}
          style={{
            padding: '8px 12px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text-secondary)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          + Manual
        </button>
      </div>

      {/* Manual add */}
      {addingManual && (
        <div style={{ padding: '0 12px 12px', display: 'flex', gap: 6 }}>
          <input
            value={manualName}
            onChange={e => setManualName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddManual()}
            placeholder="Item name..."
            autoFocus
            style={{
              flex: 1,
              padding: '6px 10px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              color: 'var(--text-primary)',
              fontSize: 12,
              outline: 'none',
            }}
          />
          <button
            onClick={handleAddManual}
            style={{ padding: '6px 10px', background: 'var(--accent)', border: 'none', borderRadius: 6, color: 'white', fontSize: 12, cursor: 'pointer' }}
          >
            Add
          </button>
          <button
            onClick={() => { setAddingManual(false); setManualName(''); }}
            style={{ padding: '6px 10px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer' }}
          >
            X
          </button>
        </div>
      )}

      {/* Item list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px 12px' }}>
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 13 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📦</div>
            No items yet. Import some or add manually!
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {items.map(item => (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(e, item.id)}
                style={{
                  padding: 8,
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  cursor: 'grab',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  position: 'relative',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    style={{ width: 48, height: 48, borderRadius: 6, objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: 6,
                    background: 'var(--accent-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    fontWeight: 700,
                    color: 'white',
                  }}>
                    {item.name[0]?.toUpperCase()}
                  </div>
                )}
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.2, wordBreak: 'break-word' }}>
                  {item.name}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteItem(item.id); }}
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 12,
                    padding: 0,
                    lineHeight: 1,
                    opacity: 0.5,
                  }}
                  onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--danger)'; }}
                  onMouseLeave={e => { e.currentTarget.style.opacity = '0.5'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                >
                  x
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smart Import Dialog */}
      {importDialogOpen && <SmartImport />}
    </div>
  );
}
