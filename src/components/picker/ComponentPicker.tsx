'use client';

import { useState } from 'react';
import { useUIForgeStore, CustomPreset } from '@/stores/uiforge-store';
import { COMPONENT_REGISTRY, CATEGORIES, ComponentDef, ComponentCategory } from '@/lib/component-registry';
import { ItemLibrary } from './ItemLibrary';

export function ComponentPicker() {
  const pickerOpen = useUIForgeStore(s => s.pickerOpen);
  const pickerTab = useUIForgeStore(s => s.pickerTab);
  const setPickerTab = useUIForgeStore(s => s.setPickerTab);
  const togglePicker = useUIForgeStore(s => s.togglePicker);
  const customPresets = useUIForgeStore(s => s.project.customPresets);
  const deleteCustomPreset = useUIForgeStore(s => s.deleteCustomPreset);
  const showCustomPresets = useUIForgeStore(s => s.showCustomPresets);
  const showDefaultComponents = useUIForgeStore(s => s.showDefaultComponents);
  const toggleShowCustomPresets = useUIForgeStore(s => s.toggleShowCustomPresets);
  const toggleShowDefaultComponents = useUIForgeStore(s => s.toggleShowDefaultComponents);

  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<ComponentCategory | null>('Controls');

  if (!pickerOpen) return null;

  const filteredComponents = searchTerm
    ? COMPONENT_REGISTRY.filter(c => c.label.toLowerCase().includes(searchTerm.toLowerCase()))
    : COMPONENT_REGISTRY;

  const filteredPresets = searchTerm
    ? customPresets.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    : customPresets;

  const handleDragStart = (e: React.DragEvent, def: ComponentDef) => {
    e.dataTransfer.setData('component-type', def.type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handlePresetDragStart = (e: React.DragEvent, preset: CustomPreset) => {
    e.dataTransfer.setData('preset-id', preset.id);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const tabs = [
    { id: 'components' as const, label: 'Components' },
    { id: 'presets' as const, label: `Presets${customPresets.length > 0 ? ` (${customPresets.length})` : ''}` },
    { id: 'items' as const, label: 'Items' },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        top: 48,
        bottom: 0,
        width: 280,
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 100,
      }}
    >
      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setPickerTab(t.id)}
            style={{
              flex: 1,
              padding: '10px 0',
              background: pickerTab === t.id ? 'var(--bg-surface)' : 'transparent',
              border: 'none',
              borderBottom: pickerTab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
              color: pickerTab === t.id ? 'var(--text-primary)' : 'var(--text-muted)',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {pickerTab === 'components' && (
        <>
          {/* Search */}
          <div style={{ padding: 12 }}>
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search..."
              style={{
                width: '100%',
                padding: '8px 12px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--text-primary)',
                fontSize: 13,
                outline: 'none',
              }}
            />
          </div>

          {/* Toggles */}
          <div style={{ padding: '0 12px 8px', display: 'flex', gap: 6 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)', cursor: 'pointer' }}>
              <input type="checkbox" checked={showDefaultComponents} onChange={toggleShowDefaultComponents} style={{ accentColor: 'var(--accent)' }} />
              Defaults
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)', cursor: 'pointer' }}>
              <input type="checkbox" checked={showCustomPresets} onChange={toggleShowCustomPresets} style={{ accentColor: 'var(--accent)' }} />
              My Presets
            </label>
          </div>

          {/* Component list */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px 12px' }}>
            {/* Custom presets in their matching categories */}
            {showCustomPresets && filteredPresets.length > 0 && !searchTerm && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1.2, padding: '6px 0' }}>
                  My Presets
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {filteredPresets.map(p => (
                    <PresetCard key={p.id} preset={p} onDragStart={handlePresetDragStart} onDelete={deleteCustomPreset} />
                  ))}
                </div>
              </div>
            )}

            {showDefaultComponents && (
              searchTerm ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {showCustomPresets && filteredPresets.map(p => (
                    <PresetCard key={p.id} preset={p} onDragStart={handlePresetDragStart} onDelete={deleteCustomPreset} />
                  ))}
                  {filteredComponents.map(def => (
                    <ComponentCard key={def.type} def={def} onDragStart={handleDragStart} />
                  ))}
                </div>
              ) : (
                CATEGORIES.map(cat => {
                  const catPresets = showCustomPresets ? customPresets.filter(p => {
                    const def = COMPONENT_REGISTRY.find(c => c.type === p.baseType);
                    return def?.category === cat;
                  }) : [];

                  return (
                    <div key={cat} style={{ marginBottom: 8 }}>
                      <button
                        onClick={() => setExpandedCategory(expandedCategory === cat ? null : cat)}
                        style={{
                          width: '100%',
                          padding: '6px 0',
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-secondary)',
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: 1.2,
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span style={{ transform: expandedCategory === cat ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s', display: 'inline-block' }}>
                          ▸
                        </span>
                        {cat}
                        {catPresets.length > 0 && <span style={{ fontSize: 9, color: 'var(--accent)' }}>+{catPresets.length}</span>}
                      </button>
                      {expandedCategory === cat && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, paddingTop: 4 }}>
                          {catPresets.map(p => (
                            <PresetCard key={p.id} preset={p} onDragStart={handlePresetDragStart} onDelete={deleteCustomPreset} />
                          ))}
                          {COMPONENT_REGISTRY.filter(c => c.category === cat).map(def => (
                            <ComponentCard key={def.type} def={def} onDragStart={handleDragStart} />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )
            )}
          </div>
        </>
      )}

      {pickerTab === 'presets' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
          {customPresets.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 13 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🧩</div>
              No custom presets yet.<br/>Right-click any element and choose "Save as Preset" to create one!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {customPresets.map(p => (
                <PresetCard key={p.id} preset={p} onDragStart={handlePresetDragStart} onDelete={deleteCustomPreset} showDetails />
              ))}
            </div>
          )}
        </div>
      )}

      {pickerTab === 'items' && <ItemLibrary />}

      {/* Close */}
      <button
        onClick={() => togglePicker(false)}
        style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 4 }}
      >
        x
      </button>
    </div>
  );
}

function ComponentCard({ def, onDragStart }: { def: ComponentDef; onDragStart: (e: React.DragEvent, def: ComponentDef) => void }) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, def)}
      style={{
        padding: '10px 8px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        cursor: 'grab',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        transition: 'border-color 0.15s, background 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--bg-elevated)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-surface)'; }}
    >
      <span style={{ fontSize: 18 }}>{def.icon}</span>
      <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>{def.label}</span>
    </div>
  );
}

function PresetCard({ preset, onDragStart, onDelete, showDetails }: {
  preset: CustomPreset;
  onDragStart: (e: React.DragEvent, p: CustomPreset) => void;
  onDelete: (id: string) => void;
  showDetails?: boolean;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, preset)}
      style={{
        padding: '10px 8px',
        background: 'rgba(124,91,245,0.08)',
        border: '1px solid var(--accent-muted)',
        borderRadius: 8,
        cursor: 'grab',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        position: 'relative',
        transition: 'border-color 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--accent-muted)'; }}
    >
      {preset.iconUrl ? (
        <img src={preset.iconUrl} alt="" style={{ width: 24, height: 24, borderRadius: 4, objectFit: 'contain' }} />
      ) : (
        <div style={{ width: 24, height: 24, borderRadius: 4, background: 'var(--accent-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'white' }}>
          {preset.name[0]?.toUpperCase()}
        </div>
      )}
      <span style={{ fontSize: 10, color: 'var(--text-primary)', fontWeight: 600, textAlign: 'center', lineHeight: 1.2 }}>{preset.name}</span>
      {showDetails && preset.description && (
        <span style={{ fontSize: 9, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.2 }}>{preset.description.slice(0, 50)}</span>
      )}
      <span style={{ fontSize: 8, color: 'var(--accent)', fontWeight: 600 }}>{preset.baseType}</span>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(preset.id); }}
        style={{ position: 'absolute', top: 2, right: 4, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 10, opacity: 0.4 }}
        onMouseEnter={e => { e.currentTarget.style.opacity = '1'; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = '0.4'; }}
      >
        x
      </button>
    </div>
  );
}
