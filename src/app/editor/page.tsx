'use client';

import { useEffect, useCallback } from 'react';
import { useUIForgeStore } from '@/stores/uiforge-store';
import { Canvas } from '@/components/canvas/Canvas';
import { ComponentPicker } from '@/components/picker/ComponentPicker';
import { LayerPanel } from '@/components/layers/LayerPanel';
import { ExportDialog } from '@/components/export/ExportDialog';
import { RulesetDialog } from '@/components/ruleset/RulesetDialog';
import { ScreenPanel } from '@/components/screens/ScreenPanel';

const STORAGE_KEY = 'uiforge_project';

export default function EditorPage() {
  const project = useUIForgeStore(s => s.project);
  const setProjectName = useUIForgeStore(s => s.setProjectName);
  const togglePicker = useUIForgeStore(s => s.togglePicker);
  const toggleExportDialog = useUIForgeStore(s => s.toggleExportDialog);
  const loadProject = useUIForgeStore(s => s.loadProject);
  const newProject = useUIForgeStore(s => s.newProject);
  const selectedElementIds = useUIForgeStore(s => s.selectedElementIds);
  const selectElement = useUIForgeStore(s => s.selectElement);
  const deleteElement = useUIForgeStore(s => s.deleteElement);
  const duplicateElement = useUIForgeStore(s => s.duplicateElement);
  const copySelected = useUIForgeStore(s => s.copySelected);
  const pasteClipboard = useUIForgeStore(s => s.pasteClipboard);
  const canvasColor = useUIForgeStore(s => s.project.canvasColor);
  const setCanvasColor = useUIForgeStore(s => s.setCanvasColor);
  const activeRuleset = useUIForgeStore(s => s.activeRuleset);
  const rulesetDialogOpen = useUIForgeStore(s => s.rulesetDialogOpen);
  const toggleRulesetDialog = useUIForgeStore(s => s.toggleRulesetDialog);
  const setActiveRuleset = useUIForgeStore(s => s.setActiveRuleset);
  const applyRulesetToAll = useUIForgeStore(s => s.applyRulesetToAll);
  const undo = useUIForgeStore(s => s.undo);
  const redo = useUIForgeStore(s => s.redo);
  const pushUndo = useUIForgeStore(s => s.pushUndo);
  const moveSelectedElements = useUIForgeStore(s => s.moveSelectedElements);
  const alignSelected = useUIForgeStore(s => s.alignSelected);
  const snapToGrid = useUIForgeStore(s => s.snapToGrid);
  const gridSize = useUIForgeStore(s => s.gridSize);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        loadProject(JSON.parse(saved));
      }
    } catch { /* ignore parse errors */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-save to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    }, 500);
    return () => clearTimeout(timer);
  }, [project]);

  // Keyboard shortcuts
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const inInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
    const ctrl = e.ctrlKey || e.metaKey;

    // Undo/Redo
    if (ctrl && e.key === 'z' && !e.shiftKey && !inInput) {
      e.preventDefault();
      undo();
      return;
    }
    if (ctrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey)) && !inInput) {
      e.preventDefault();
      redo();
      return;
    }

    // Delete selected elements
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementIds.length > 0 && !inInput) {
      pushUndo();
      selectedElementIds.forEach(id => deleteElement(id));
    }

    // Escape to deselect
    if (e.key === 'Escape') {
      selectElement(null);
    }

    // Ctrl+D to duplicate
    if (ctrl && e.key === 'd' && selectedElementIds.length > 0) {
      e.preventDefault();
      pushUndo();
      selectedElementIds.forEach(id => duplicateElement(id));
    }

    // Ctrl+C to copy
    if (ctrl && e.key === 'c' && selectedElementIds.length > 0 && !inInput) {
      copySelected();
    }

    // Ctrl+V to paste
    if (ctrl && e.key === 'v' && !inInput) {
      pushUndo();
      pasteClipboard();
    }

    // Ctrl+A to select all
    if (ctrl && e.key === 'a' && !inInput) {
      e.preventDefault();
      const allIds = useUIForgeStore.getState().project.elements.filter(el => el.visible && !el.locked).map(el => el.id);
      useUIForgeStore.getState().selectElements(allIds);
    }

    // Arrow keys to nudge
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedElementIds.length > 0 && !inInput) {
      e.preventDefault();
      const step = snapToGrid ? gridSize : (e.shiftKey ? 10 : 1);
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      moveSelectedElements(dx, dy);
    }
  }, [selectedElementIds, deleteElement, selectElement, duplicateElement, copySelected, pasteClipboard, undo, redo, pushUndo, moveSelectedElements, snapToGrid, gridSize]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Top bar */}
      <div
        style={{
          height: 48,
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          paddingInline: 12,
          gap: 12,
          flexShrink: 0,
          zIndex: 200,
        }}
      >
        {/* [+] button */}
        <button
          onClick={() => togglePicker()}
          style={{
            width: 32,
            height: 32,
            background: 'var(--accent)',
            border: 'none',
            borderRadius: 8,
            color: 'white',
            fontSize: 18,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1,
          }}
        >
          +
        </button>

        {/* Logo */}
        <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--accent)', letterSpacing: -0.5 }}>
          UIForge
        </span>

        {/* Undo/Redo */}
        <div style={{ display: 'flex', gap: 2 }}>
          <button
            onClick={() => undo()}
            title="Undo (Ctrl+Z)"
            style={{ width: 28, height: 28, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            ↩
          </button>
          <button
            onClick={() => redo()}
            title="Redo (Ctrl+Y)"
            style={{ width: 28, height: 28, background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            ↪
          </button>
        </div>

        {/* Project name */}
        <input
          value={project.name}
          onChange={e => setProjectName(e.target.value)}
          style={{
            flex: 1,
            maxWidth: 300,
            padding: '4px 10px',
            background: 'transparent',
            border: '1px solid transparent',
            borderRadius: 6,
            color: 'var(--text-primary)',
            fontSize: 14,
            fontWeight: 500,
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          onBlur={e => { e.currentTarget.style.borderColor = 'transparent'; }}
        />

        <div style={{ flex: 1 }} />

        {/* Canvas background color */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>BG</span>
          <input
            type="color"
            value={canvasColor || '#16213e'}
            onChange={e => setCanvasColor(e.target.value)}
            title="Canvas background color"
            style={{
              width: 24,
              height: 24,
              padding: 0,
              border: '2px solid var(--border)',
              borderRadius: 4,
              cursor: 'pointer',
              background: 'none',
            }}
          />
        </div>

        {/* Rulesets */}
        <button
          onClick={() => toggleRulesetDialog()}
          style={{
            padding: '6px 12px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text-secondary)',
            fontSize: 12,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: 2, background: activeRuleset.global.color }} />
          Rulesets
        </button>

        {/* Element count */}
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {project.elements.length} elements · {project.items.length} items
        </span>

        {/* New project */}
        <button
          onClick={newProject}
          style={{
            padding: '6px 12px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text-secondary)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          New
        </button>

        {/* Export button */}
        <button
          onClick={() => toggleExportDialog()}
          style={{
            padding: '6px 16px',
            background: 'var(--accent)',
            border: 'none',
            borderRadius: 8,
            color: 'white',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Export
        </button>
      </div>

      {/* Alignment toolbar — shows when 2+ selected */}
      {selectedElementIds.length >= 2 && (
        <div style={{
          height: 32,
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          flexShrink: 0,
          zIndex: 200,
        }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 8 }}>{selectedElementIds.length} selected</span>
          {([
            ['left', 'Align Left', '⫷'],
            ['centerH', 'Center H', '⫿'],
            ['right', 'Align Right', '⫸'],
            ['top', 'Align Top', '⊤'],
            ['centerV', 'Center V', '⊝'],
            ['bottom', 'Align Bottom', '⊥'],
            ['distributeH', 'Distribute H', '⋯'],
            ['distributeV', 'Distribute V', '⋮'],
          ] as [string, string, string][]).map(([key, title, icon]) => (
            <button
              key={key}
              title={title}
              onClick={() => { pushUndo(); alignSelected(key as any); }}
              style={{
                width: 28,
                height: 24,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 4,
                color: 'var(--text-secondary)',
                fontSize: 14,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
            >
              {icon}
            </button>
          ))}
        </div>
      )}

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        <ComponentPicker />
        <Canvas />
        <ScreenPanel />
      </div>

      {/* Layer panel */}
      <LayerPanel />

      {/* Export dialog */}
      <ExportDialog />

      {/* Ruleset dialog */}
      <RulesetDialog
        open={rulesetDialogOpen}
        onClose={() => toggleRulesetDialog(false)}
        activeRuleset={activeRuleset}
        onApplyRuleset={(rs) => {
          applyRulesetToAll(rs);
          toggleRulesetDialog(false);
        }}
      />
    </div>
  );
}
