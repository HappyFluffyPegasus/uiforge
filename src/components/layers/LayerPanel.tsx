'use client';

import { useUIForgeStore } from '@/stores/uiforge-store';
import { getComponentDef } from '@/lib/component-registry';

export function LayerPanel() {
  const layerPanelOpen = useUIForgeStore(s => s.layerPanelOpen);
  const toggleLayerPanel = useUIForgeStore(s => s.toggleLayerPanel);
  const elements = useUIForgeStore(s => s.project.elements);
  const selectedElementIds = useUIForgeStore(s => s.selectedElementIds);
  const selectElement = useUIForgeStore(s => s.selectElement);
  const updateElement = useUIForgeStore(s => s.updateElement);
  const deleteElement = useUIForgeStore(s => s.deleteElement);

  const sortedElements = [...elements].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border)',
        zIndex: 50,
        transition: 'height 0.2s ease',
        height: layerPanelOpen ? 200 : 36,
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <button
        onClick={() => toggleLayerPanel()}
        style={{
          width: '100%',
          height: 36,
          padding: '0 16px',
          background: 'none',
          border: 'none',
          color: 'var(--text-secondary)',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          textAlign: 'left',
        }}
      >
        <span style={{ transform: layerPanelOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', display: 'inline-block' }}>
          ▴
        </span>
        Layers ({elements.length})
      </button>

      {/* Layer list */}
      {layerPanelOpen && (
        <div style={{ height: 164, overflowY: 'auto', padding: '0 8px 8px' }}>
          {sortedElements.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 12 }}>
              No elements yet. Drag components from the picker!
            </div>
          ) : (
            sortedElements.map(el => {
              const def = getComponentDef(el.type);
              const isSelected = selectedElementIds.includes(el.id);
              return (
                <div
                  key={el.id}
                  onClick={() => selectElement(el.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    background: isSelected ? 'rgba(124, 91, 245, 0.15)' : 'transparent',
                    borderRadius: 6,
                    cursor: 'pointer',
                    marginBottom: 2,
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-surface)'; }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                >
                  {/* Visibility toggle */}
                  <button
                    onClick={(e) => { e.stopPropagation(); updateElement(el.id, { visible: !el.visible }); }}
                    style={{ background: 'none', border: 'none', color: el.visible ? 'var(--text-secondary)' : 'var(--text-muted)', cursor: 'pointer', fontSize: 12, padding: 0, opacity: el.visible ? 1 : 0.4 }}
                  >
                    {el.visible ? '👁' : '👁'}
                  </button>

                  {/* Lock toggle */}
                  <button
                    onClick={(e) => { e.stopPropagation(); updateElement(el.id, { locked: !el.locked }); }}
                    style={{ background: 'none', border: 'none', color: el.locked ? 'var(--warning)' : 'var(--text-muted)', cursor: 'pointer', fontSize: 12, padding: 0, opacity: el.locked ? 1 : 0.4 }}
                  >
                    {el.locked ? '🔒' : '🔓'}
                  </button>

                  {/* Icon + name */}
                  <span style={{ fontSize: 13, marginRight: 4 }}>{def.icon}</span>
                  <span style={{ flex: 1, fontSize: 12, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: isSelected ? 600 : 400 }}>
                    {el.name}
                  </span>

                  {/* Linked items indicator */}
                  {el.linkedItems.length > 0 && (
                    <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 600 }}>
                      {el.linkedItems.length} linked
                    </span>
                  )}

                  {/* AI note indicator */}
                  {el.aiNote && (
                    <span style={{ fontSize: 9, background: 'var(--warning)', color: 'black', borderRadius: 3, padding: '1px 4px', fontWeight: 700 }}>
                      AI
                    </span>
                  )}

                  {/* Delete */}
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteElement(el.id); }}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12, padding: '0 2px', opacity: 0.5 }}
                    onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--danger)'; }}
                    onMouseLeave={e => { e.currentTarget.style.opacity = '0.5'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                  >
                    x
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
