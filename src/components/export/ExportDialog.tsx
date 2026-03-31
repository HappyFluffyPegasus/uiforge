'use client';

import { useState, useMemo } from 'react';
import { useUIForgeStore, NoteExportMode } from '@/stores/uiforge-store';
import { generateJSON } from './generators/json';
import { generateReact } from './generators/react';
import { generateUnityUIToolkit } from './generators/unity-uitoolkit';
import { generateUnityUGUI } from './generators/unity-ugui';
import { generateGodot } from './generators/godot';

type ExportTarget = 'json' | 'react' | 'unity-uitoolkit' | 'unity-ugui' | 'godot';

interface ExportFile {
  name: string;
  content: string;
  language: string;
}

const TARGETS: { id: ExportTarget; label: string; description: string }[] = [
  { id: 'react', label: 'React / Web', description: 'TSX component + Tailwind' },
  { id: 'unity-uitoolkit', label: 'Unity UI Toolkit', description: 'UXML + USS + C# controller' },
  { id: 'unity-ugui', label: 'Unity UGUI', description: 'C# builder with Canvas + RectTransform' },
  { id: 'godot', label: 'Godot', description: '.tscn scene + GDScript' },
  { id: 'json', label: 'Generic JSON', description: 'Universal spec for custom pipelines' },
];

export function ExportDialog() {
  const exportDialogOpen = useUIForgeStore(s => s.exportDialogOpen);
  const toggleExportDialog = useUIForgeStore(s => s.toggleExportDialog);
  const project = useUIForgeStore(s => s.project);
  const noteExportMode = useUIForgeStore(s => s.noteExportMode);
  const setNoteExportMode = useUIForgeStore(s => s.setNoteExportMode);

  const [target, setTarget] = useState<ExportTarget>('react');
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const files: ExportFile[] = useMemo(() => {
    switch (target) {
      case 'json':
        return [{ name: `${project.name || 'ui'}.uiforge.json`, content: generateJSON(project, noteExportMode), language: 'json' }];
      case 'react':
        return [{ name: `${project.name || 'GameUI'}.tsx`, content: generateReact(project, noteExportMode), language: 'tsx' }];
      case 'unity-uitoolkit': {
        const result = generateUnityUIToolkit(project, noteExportMode);
        return [
          { name: `${project.name || 'GameUI'}.uxml`, content: result.uxml, language: 'xml' },
          { name: `${project.name || 'GameUI'}.uss`, content: result.uss, language: 'css' },
          { name: `${project.name || 'GameUI'}Controller.cs`, content: result.cs, language: 'csharp' },
        ];
      }
      case 'unity-ugui':
        return [{ name: `${project.name || 'GameUI'}Builder.cs`, content: generateUnityUGUI(project, noteExportMode), language: 'csharp' }];
      case 'godot': {
        const result = generateGodot(project, noteExportMode);
        return [
          { name: `${project.name || 'game_ui'}.tscn`, content: result.tscn, language: 'ini' },
          { name: `${project.name || 'game_ui'}.gd`, content: result.gd, language: 'gdscript' },
        ];
      }
      default:
        return [];
    }
  }, [target, project, noteExportMode]);

  if (!exportDialogOpen) return null;

  const activeFile = files[activeFileIndex] || files[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadAll = () => {
    for (const file of files) {
      const blob = new Blob([file.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3000,
      }}
      onClick={() => toggleExportDialog(false)}
    >
      <div
        style={{
          width: 800,
          maxHeight: '85vh',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 16px 64px rgba(0,0,0,0.5)',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Export Code</h2>
          <button
            onClick={() => toggleExportDialog(false)}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20 }}
          >
            x
          </button>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left: Target selection */}
          <div style={{ width: 220, borderRight: '1px solid var(--border)', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4, fontWeight: 700 }}>
              Target Engine
            </div>
            {TARGETS.map(t => (
              <button
                key={t.id}
                onClick={() => { setTarget(t.id); setActiveFileIndex(0); }}
                style={{
                  padding: '10px 12px',
                  background: target === t.id ? 'rgba(124, 91, 245, 0.15)' : 'var(--bg-surface)',
                  border: target === t.id ? '1px solid var(--accent)' : '1px solid var(--border)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: target === t.id ? 'var(--accent)' : 'var(--text-primary)' }}>{t.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{t.description}</div>
              </button>
            ))}

            {/* Note export mode */}
            <div style={{ marginTop: 16, fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
              AI Notes
            </div>
            {(['comments', 'specfile', 'internal'] as NoteExportMode[]).map(mode => (
              <label
                key={mode}
                style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-secondary)' }}
              >
                <input
                  type="radio"
                  name="noteMode"
                  checked={noteExportMode === mode}
                  onChange={() => setNoteExportMode(mode)}
                  style={{ accentColor: 'var(--accent)' }}
                />
                {mode === 'comments' ? 'As code comments' : mode === 'specfile' ? 'As spec block' : 'Internal only'}
              </label>
            ))}
          </div>

          {/* Right: Code preview */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* File tabs */}
            {files.length > 1 && (
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 12px' }}>
                {files.map((f, i) => (
                  <button
                    key={f.name}
                    onClick={() => setActiveFileIndex(i)}
                    style={{
                      padding: '8px 16px',
                      background: 'none',
                      border: 'none',
                      borderBottom: activeFileIndex === i ? '2px solid var(--accent)' : '2px solid transparent',
                      color: activeFileIndex === i ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontSize: 12,
                      cursor: 'pointer',
                      fontWeight: activeFileIndex === i ? 600 : 400,
                    }}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}

            {/* Code */}
            <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
              <pre
                style={{
                  fontFamily: "'Fira Code', 'Cascadia Code', 'JetBrains Mono', monospace",
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                }}
              >
                {activeFile?.content || '// No elements to export'}
              </pre>
            </div>

            {/* Actions */}
            <div style={{ padding: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={handleCopy}
                style={{
                  padding: '8px 16px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: copied ? 'var(--success)' : 'var(--text-secondary)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                {copied ? 'Copied!' : 'Copy to Clipboard'}
              </button>
              <button
                onClick={handleDownloadAll}
                style={{
                  padding: '8px 16px',
                  background: 'var(--accent)',
                  border: 'none',
                  borderRadius: 8,
                  color: 'white',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Download {files.length > 1 ? `All ${files.length} Files` : 'File'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
