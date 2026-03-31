'use client';

import { useState } from 'react';
import { useUIForgeStore, UIScreen, ScreenLayer } from '@/stores/uiforge-store';

const SCREEN_COLORS = ['#7c5bf5', '#0091ff', '#30a46c', '#f5a623', '#e5484d', '#e93d82', '#06b6d4', '#f76b15'];

export function ScreenPanel() {
  const screenPanelOpen = useUIForgeStore(s => s.screenPanelOpen);
  const toggleScreenPanel = useUIForgeStore(s => s.toggleScreenPanel);
  const screens = useUIForgeStore(s => s.project.screens);
  const activeScreenIds = useUIForgeStore(s => s.activeScreenIds);
  const addScreen = useUIForgeStore(s => s.addScreen);
  const updateScreen = useUIForgeStore(s => s.updateScreen);
  const deleteScreen = useUIForgeStore(s => s.deleteScreen);
  const toggleScreenActive = useUIForgeStore(s => s.toggleScreenActive);
  const elements = useUIForgeStore(s => s.project.elements);
  const selectedElementIds = useUIForgeStore(s => s.selectedElementIds);
  const assignElementToScreen = useUIForgeStore(s => s.assignElementToScreen);
  const unassignElementFromScreen = useUIForgeStore(s => s.unassignElementFromScreen);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLayer, setNewLayer] = useState<ScreenLayer>('base');
  const [editingId, setEditingId] = useState<string | null>(null);

  const baseScreens = screens.filter(s => s.layer === 'base');
  const overlayScreens = screens.filter(s => s.layer === 'overlay');

  const handleAdd = () => {
    if (!newName.trim()) return;
    const colorIndex = screens.length % SCREEN_COLORS.length;
    addScreen({
      name: newName.trim(),
      color: SCREEN_COLORS[colorIndex],
      layer: newLayer,
      description: '',
    });
    setNewName('');
    setAdding(false);
  };

  // Count elements per screen
  const countForScreen = (screenId: string) =>
    elements.filter(el => el.screenIds.includes(screenId)).length;

  // Elements with no screen assigned
  const unassignedCount = elements.filter(el => el.screenIds.length === 0).length;

  return (
    <div
      style={{
        position: 'fixed',
        right: 0,
        top: 48,
        bottom: 0,
        width: screenPanelOpen ? 260 : 36,
        background: 'var(--bg-secondary)',
        borderLeft: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 100,
        transition: 'width 0.2s ease',
        overflow: 'hidden',
      }}
    >
      {/* Toggle button */}
      <button
        onClick={() => toggleScreenPanel()}
        style={{
          width: '100%',
          height: 36,
          padding: '0 10px',
          background: 'none',
          border: 'none',
          borderBottom: '1px solid var(--border)',
          color: 'var(--text-secondary)',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ transform: screenPanelOpen ? 'none' : 'rotate(180deg)', transition: 'transform 0.2s', display: 'inline-block' }}>
          ◂
        </span>
        {screenPanelOpen ? 'Screens' : ''}
      </button>

      {screenPanelOpen && (
        <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Always visible (no screen) */}
          <div style={{ padding: '6px 8px', background: 'var(--bg-surface)', borderRadius: 6, fontSize: 11, color: 'var(--text-muted)' }}>
            Always Visible: {unassignedCount} elements
          </div>

          {/* Base screens */}
          {baseScreens.length > 0 && (
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                Base Screens
              </div>
              <div style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 6 }}>
                Only one base active at a time
              </div>
              {baseScreens.map(sc => (
                <ScreenCard
                  key={sc.id}
                  screen={sc}
                  isActive={activeScreenIds.includes(sc.id)}
                  count={countForScreen(sc.id)}
                  selectedElementIds={selectedElementIds}
                  elements={elements}
                  isEditing={editingId === sc.id}
                  onToggle={() => {
                    // For base screens, deactivate other bases first
                    const otherBases = baseScreens.filter(b => b.id !== sc.id).map(b => b.id);
                    const newActive = activeScreenIds.filter(id => !otherBases.includes(id));
                    if (!newActive.includes(sc.id)) {
                      newActive.push(sc.id);
                    } else {
                      newActive.splice(newActive.indexOf(sc.id), 1);
                    }
                    useUIForgeStore.getState().setActiveScreenIds(newActive);
                  }}
                  onEdit={() => setEditingId(editingId === sc.id ? null : sc.id)}
                  onUpdate={(updates) => updateScreen(sc.id, updates)}
                  onDelete={() => deleteScreen(sc.id)}
                  onAssign={(elId) => assignElementToScreen(elId, sc.id)}
                  onUnassign={(elId) => unassignElementFromScreen(elId, sc.id)}
                  onAssignSelected={() => selectedElementIds.forEach(id => assignElementToScreen(id, sc.id))}
                />
              ))}
            </div>
          )}

          {/* Overlay screens */}
          {overlayScreens.length > 0 && (
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                Overlays
              </div>
              <div style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 6 }}>
                Multiple overlays can be active
              </div>
              {overlayScreens.map(sc => (
                <ScreenCard
                  key={sc.id}
                  screen={sc}
                  isActive={activeScreenIds.includes(sc.id)}
                  count={countForScreen(sc.id)}
                  selectedElementIds={selectedElementIds}
                  elements={elements}
                  isEditing={editingId === sc.id}
                  onToggle={() => toggleScreenActive(sc.id)}
                  onEdit={() => setEditingId(editingId === sc.id ? null : sc.id)}
                  onUpdate={(updates) => updateScreen(sc.id, updates)}
                  onDelete={() => deleteScreen(sc.id)}
                  onAssign={(elId) => assignElementToScreen(elId, sc.id)}
                  onUnassign={(elId) => unassignElementFromScreen(elId, sc.id)}
                  onAssignSelected={() => selectedElementIds.forEach(id => assignElementToScreen(id, sc.id))}
                />
              ))}
            </div>
          )}

          {/* Add screen */}
          {adding ? (
            <div style={{ padding: 8, background: 'var(--bg-surface)', borderRadius: 8, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
                placeholder="Screen name..."
                autoFocus
                style={{ width: '100%', padding: '6px 8px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', fontSize: 12, outline: 'none' }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => setNewLayer('base')}
                  style={{
                    flex: 1, padding: '4px 0', borderRadius: 4, border: 'none', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    background: newLayer === 'base' ? 'var(--accent)' : 'var(--bg-primary)',
                    color: newLayer === 'base' ? 'white' : 'var(--text-muted)',
                  }}
                >
                  Base
                </button>
                <button
                  onClick={() => setNewLayer('overlay')}
                  style={{
                    flex: 1, padding: '4px 0', borderRadius: 4, border: 'none', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    background: newLayer === 'overlay' ? 'var(--accent)' : 'var(--bg-primary)',
                    color: newLayer === 'overlay' ? 'white' : 'var(--text-muted)',
                  }}
                >
                  Overlay
                </button>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button onClick={handleAdd} style={{ flex: 1, padding: '5px 0', background: 'var(--accent)', border: 'none', borderRadius: 4, color: 'white', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Add</button>
                <button onClick={() => { setAdding(false); setNewName(''); }} style={{ padding: '5px 8px', background: 'none', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer' }}>X</button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAdding(true)}
              style={{ padding: '8px 0', background: 'none', border: '1px dashed var(--border)', borderRadius: 8, color: 'var(--accent)', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}
            >
              + Add Screen
            </button>
          )}

          {/* Help text */}
          {screens.length === 0 && (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6, padding: 8 }}>
              <strong>Screens</strong> let you group UI elements into states like "Build Mode", "Inventory Open", etc.
              <br/><br/>
              <strong>Base screens</strong> are exclusive — only one active at a time (like tabs).
              <br/><br/>
              <strong>Overlays</strong> can stack — multiple active at once (like popups).
              <br/><br/>
              Elements with no screen are always visible.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Screen Card ──────────────────────────────────

import { UIElement } from '@/stores/uiforge-store';

function ScreenCard({ screen, isActive, count, selectedElementIds, elements, isEditing, onToggle, onEdit, onUpdate, onDelete, onAssign, onUnassign, onAssignSelected }: {
  screen: UIScreen;
  isActive: boolean;
  count: number;
  selectedElementIds: string[];
  elements: UIElement[];
  isEditing: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onUpdate: (updates: Partial<UIScreen>) => void;
  onDelete: () => void;
  onAssign: (elId: string) => void;
  onUnassign: (elId: string) => void;
  onAssignSelected: () => void;
}) {
  const screenElements = elements.filter(el => el.screenIds.includes(screen.id));

  return (
    <div style={{
      marginBottom: 6,
      borderRadius: 8,
      border: isActive ? `2px solid ${screen.color}` : '1px solid var(--border)',
      background: isActive ? `${screen.color}15` : 'var(--bg-surface)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px', cursor: 'pointer' }}
        onClick={onToggle}
      >
        <div style={{ width: 10, height: 10, borderRadius: 3, background: screen.color, flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
          {screen.name}
        </span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{count}</span>
        <span style={{ fontSize: 9, color: isActive ? screen.color : 'var(--text-muted)', fontWeight: 700 }}>
          {isActive ? 'ON' : 'OFF'}
        </span>
        <button onClick={(e) => { e.stopPropagation(); onEdit(); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 10, padding: '0 2px' }}>
          {isEditing ? '▴' : '▾'}
        </button>
      </div>

      {/* Expanded editor */}
      {isEditing && (
        <div style={{ padding: '4px 8px 8px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {/* Name */}
          <input
            value={screen.name}
            onChange={e => onUpdate({ name: e.target.value })}
            style={{ width: '100%', padding: '4px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', fontSize: 11, outline: 'none' }}
          />

          {/* Color */}
          <div style={{ display: 'flex', gap: 3 }}>
            {SCREEN_COLORS.map(c => (
              <button
                key={c}
                onClick={() => onUpdate({ color: c })}
                style={{ width: 18, height: 18, borderRadius: 3, background: c, border: screen.color === c ? '2px solid white' : '1px solid var(--border)', cursor: 'pointer', padding: 0 }}
              />
            ))}
          </div>

          {/* Description */}
          <input
            value={screen.description}
            onChange={e => onUpdate({ description: e.target.value })}
            placeholder="Description..."
            style={{ width: '100%', padding: '4px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--text-primary)', fontSize: 11, outline: 'none' }}
          />

          {/* Assign selected elements */}
          {selectedElementIds.length > 0 && (
            <button
              onClick={onAssignSelected}
              style={{ padding: '4px 0', background: screen.color, border: 'none', borderRadius: 4, color: 'white', fontSize: 10, fontWeight: 600, cursor: 'pointer' }}
            >
              + Add {selectedElementIds.length} selected element{selectedElementIds.length > 1 ? 's' : ''}
            </button>
          )}

          {/* Elements in this screen */}
          {screenElements.length > 0 && (
            <div style={{ maxHeight: 100, overflowY: 'auto' }}>
              {screenElements.map(el => (
                <div key={el.id} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 4px', fontSize: 10, color: 'var(--text-secondary)' }}>
                  <span style={{ flex: 1 }}>{el.text || el.name}</span>
                  <button onClick={() => onUnassign(el.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 10 }}>x</button>
                </div>
              ))}
            </div>
          )}

          {/* Delete */}
          <button onClick={onDelete} style={{ padding: '4px 0', background: 'rgba(229,72,77,0.15)', border: '1px solid rgba(229,72,77,0.3)', borderRadius: 4, color: 'var(--danger)', fontSize: 10, cursor: 'pointer' }}>
            Delete Screen
          </button>
        </div>
      )}
    </div>
  );
}
