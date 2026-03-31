'use client';

import { useState, useEffect, useCallback } from 'react';
import { CATEGORIES, COMPONENT_REGISTRY, ComponentCategory, ComponentType } from '@/lib/component-registry';
import {
  UIRuleset,
  StyleRule,
  BUILTIN_PRESETS,
  createDefaultRuleset,
  loadSavedRulesets,
  saveRulesets,
  generateQuestionnaire,
  parseQuestionnaire,
} from '@/lib/ruleset';

interface RulesetDialogProps {
  open: boolean;
  onClose: () => void;
  activeRuleset: UIRuleset;
  onApplyRuleset: (ruleset: UIRuleset) => void;
}

type Tab = 'library' | 'editor' | 'questionnaire';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 10px',
  background: 'var(--bg-surface)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'var(--text-primary)',
  fontSize: 12,
  outline: 'none',
};

const labelStyle: React.CSSProperties = {
  fontSize: 10,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: 1,
  fontWeight: 700,
  marginBottom: 4,
  display: 'block',
};

export function RulesetDialog({ open, onClose, activeRuleset, onApplyRuleset }: RulesetDialogProps) {
  const [tab, setTab] = useState<Tab>('library');
  const [savedRulesets, setSavedRulesets] = useState<UIRuleset[]>([]);
  const [editing, setEditing] = useState<UIRuleset | null>(null);
  const [questText, setQuestText] = useState('');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setSavedRulesets(loadSavedRulesets());
    }
  }, [open]);

  const allRulesets = [...BUILTIN_PRESETS, ...savedRulesets];

  const handleSaveRuleset = useCallback((ruleset: UIRuleset) => {
    const updated = savedRulesets.some(r => r.id === ruleset.id)
      ? savedRulesets.map(r => r.id === ruleset.id ? ruleset : r)
      : [...savedRulesets, ruleset];
    setSavedRulesets(updated);
    saveRulesets(updated);
  }, [savedRulesets]);

  const handleDeleteRuleset = useCallback((id: string) => {
    const updated = savedRulesets.filter(r => r.id !== id);
    setSavedRulesets(updated);
    saveRulesets(updated);
  }, [savedRulesets]);

  const handleExportQuestionnaire = () => {
    setQuestText(generateQuestionnaire());
    setTab('questionnaire');
  };

  const handleImportAnswers = () => {
    setImportError('');
    const parsed = parseQuestionnaire(importText);
    if (parsed) {
      handleSaveRuleset(parsed);
      onApplyRuleset(parsed);
      setImportText('');
      setTab('library');
    } else {
      setImportError('Could not parse answers. Make sure at least the primary color question is answered.');
    }
  };

  const handleCopyQuestionnaire = async () => {
    await navigator.clipboard.writeText(questText || generateQuestionnaire());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportRuleset = async (ruleset: UIRuleset) => {
    const json = JSON.stringify(ruleset, null, 2);
    await navigator.clipboard.writeText(json);
  };

  const handleImportRuleset = () => {
    try {
      const parsed = JSON.parse(importText);
      if (parsed.global && parsed.name) {
        parsed.id = `rs-${Date.now()}`;
        parsed.createdAt = Date.now();
        handleSaveRuleset(parsed as UIRuleset);
        setImportText('');
        setTab('library');
      } else {
        setImportError('Invalid ruleset format.');
      }
    } catch {
      // Try questionnaire format
      handleImportAnswers();
    }
  };

  if (!open) return null;

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 }}
      onClick={onClose}
    >
      <div
        style={{
          width: 780,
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
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>UI Rulesets</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20 }}>x</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
          {([['library', 'Library'], ['editor', 'Editor'], ['questionnaire', 'AI Questionnaire']] as [Tab, string][]).map(([t, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1,
                padding: '10px 0',
                background: tab === t ? 'var(--bg-surface)' : 'transparent',
                border: 'none',
                borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent',
                color: tab === t ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {tab === 'library' && (
            <LibraryTab
              rulesets={allRulesets}
              activeId={activeRuleset.id}
              onApply={onApplyRuleset}
              onEdit={(rs) => { setEditing({ ...rs }); setTab('editor'); }}
              onDuplicate={(rs) => {
                const dup = { ...rs, id: `rs-${Date.now()}`, name: `${rs.name} Copy`, createdAt: Date.now() };
                handleSaveRuleset(dup);
              }}
              onDelete={handleDeleteRuleset}
              onExport={handleExportRuleset}
              onNewRuleset={() => { setEditing({ ...createDefaultRuleset(), id: `rs-${Date.now()}`, name: 'New Ruleset' }); setTab('editor'); }}
              onExportQuestionnaire={handleExportQuestionnaire}
              builtinIds={BUILTIN_PRESETS.map(p => p.id)}
            />
          )}

          {tab === 'editor' && editing && (
            <EditorTab
              ruleset={editing}
              onChange={setEditing}
              onSave={() => {
                handleSaveRuleset(editing);
                onApplyRuleset(editing);
                setTab('library');
              }}
              onCancel={() => setTab('library')}
            />
          )}

          {tab === 'questionnaire' && (
            <QuestionnaireTab
              questText={questText || generateQuestionnaire()}
              importText={importText}
              importError={importError}
              copied={copied}
              onQuestTextChange={setQuestText}
              onImportTextChange={(t) => { setImportText(t); setImportError(''); }}
              onCopy={handleCopyQuestionnaire}
              onImport={handleImportRuleset}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Library Tab ────────────────────────────────────

function LibraryTab({ rulesets, activeId, onApply, onEdit, onDuplicate, onDelete, onExport, onNewRuleset, onExportQuestionnaire, builtinIds }: {
  rulesets: UIRuleset[];
  activeId: string;
  onApply: (rs: UIRuleset) => void;
  onEdit: (rs: UIRuleset) => void;
  onDuplicate: (rs: UIRuleset) => void;
  onDelete: (id: string) => void;
  onExport: (rs: UIRuleset) => void;
  onNewRuleset: () => void;
  onExportQuestionnaire: () => void;
  builtinIds: string[];
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <button onClick={onNewRuleset} style={actionBtnStyle('#7c5bf5')}>
          + New Ruleset
        </button>
        <button onClick={onExportQuestionnaire} style={actionBtnStyle('#0091ff')}>
          AI Questionnaire
        </button>
      </div>

      {/* Ruleset cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {rulesets.map(rs => {
          const isActive = rs.id === activeId;
          const isBuiltin = builtinIds.includes(rs.id);
          return (
            <div
              key={rs.id}
              style={{
                padding: 14,
                background: isActive ? 'rgba(124,91,245,0.12)' : 'var(--bg-surface)',
                border: isActive ? '2px solid var(--accent)' : '1px solid var(--border)',
                borderRadius: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {/* Preview swatches */}
              <div style={{ display: 'flex', gap: 3 }}>
                <div style={{ width: 20, height: 20, borderRadius: 4, background: rs.global.color, border: '1px solid rgba(255,255,255,0.1)' }} />
                <div style={{ width: 20, height: 20, borderRadius: 4, background: rs.categories?.Containers?.color || rs.global.color, border: '1px solid rgba(255,255,255,0.1)' }} />
                <div style={{ width: 20, height: 20, borderRadius: 4, background: rs.components?.statbar?.color || '#e5484d', border: '1px solid rgba(255,255,255,0.1)' }} />
                <div style={{ width: 20, height: 20, borderRadius: rs.global.borderRadius, background: rs.global.color, border: rs.global.outlineWidth > 0 ? `${rs.global.outlineWidth}px solid ${rs.global.outlineColor}` : '1px solid rgba(255,255,255,0.1)' }} />
              </div>

              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {rs.name} {isActive && <span style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 600 }}>ACTIVE</span>}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{rs.description}</div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                <button onClick={() => onApply(rs)} style={smallBtnStyle(isActive ? 'var(--text-muted)' : 'var(--accent)')}>
                  {isActive ? 'Active' : 'Apply'}
                </button>
                <button onClick={() => onEdit(rs)} style={smallBtnStyle('var(--text-secondary)')}>Edit</button>
                <button onClick={() => onDuplicate(rs)} style={smallBtnStyle('var(--text-secondary)')}>Dup</button>
                <button onClick={() => onExport(rs)} style={smallBtnStyle('var(--text-secondary)')}>Copy</button>
                {!isBuiltin && (
                  <button onClick={() => onDelete(rs.id)} style={smallBtnStyle('var(--danger)')}>Del</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Editor Tab ─────────────────────────────────────

function EditorTab({ ruleset, onChange, onSave, onCancel }: {
  ruleset: UIRuleset;
  onChange: (rs: UIRuleset) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const updateGlobal = (key: keyof StyleRule, value: unknown) => {
    onChange({ ...ruleset, global: { ...ruleset.global, [key]: value } });
  };

  const updateCategory = (cat: ComponentCategory, key: keyof StyleRule, value: unknown) => {
    const existing = ruleset.categories[cat] || {};
    onChange({ ...ruleset, categories: { ...ruleset.categories, [cat]: { ...existing, [key]: value } } });
  };

  const updateComponent = (type: ComponentType, key: keyof StyleRule, value: unknown) => {
    const existing = ruleset.components[type] || {};
    onChange({ ...ruleset, components: { ...ruleset.components, [type]: { ...existing, [key]: value } } });
  };

  const [section, setSection] = useState<'global' | 'categories' | 'components'>('global');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Name + Description */}
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Name</label>
          <input value={ruleset.name} onChange={e => onChange({ ...ruleset, name: e.target.value })} style={inputStyle} />
        </div>
        <div style={{ flex: 2 }}>
          <label style={labelStyle}>Description</label>
          <input value={ruleset.description} onChange={e => onChange({ ...ruleset, description: e.target.value })} style={inputStyle} />
        </div>
      </div>

      {/* Section tabs */}
      <div style={{ display: 'flex', gap: 4 }}>
        {(['global', 'categories', 'components'] as const).map(s => (
          <button
            key={s}
            onClick={() => setSection(s)}
            style={{
              padding: '6px 14px',
              background: section === s ? 'var(--accent)' : 'var(--bg-surface)',
              border: 'none',
              borderRadius: 6,
              color: section === s ? 'white' : 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'capitalize',
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Global rules */}
      {section === 'global' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <StyleRuleEditor
            label="Global Defaults"
            rule={ruleset.global}
            onUpdate={(key, val) => updateGlobal(key, val)}
          />
        </div>
      )}

      {/* Category rules */}
      {section === 'categories' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {CATEGORIES.map(cat => (
            <StyleRuleEditor
              key={cat}
              label={cat}
              rule={ruleset.categories[cat] || {}}
              onUpdate={(key, val) => updateCategory(cat, key, val)}
              fallback={ruleset.global}
            />
          ))}
        </div>
      )}

      {/* Component rules */}
      {section === 'components' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {COMPONENT_REGISTRY.filter(c => !['spacer', 'divider'].includes(c.type)).map(comp => (
            <StyleRuleEditor
              key={comp.type}
              label={`${comp.icon} ${comp.label}`}
              rule={ruleset.components[comp.type] || {}}
              onUpdate={(key, val) => updateComponent(comp.type, key, val)}
              fallback={{ ...ruleset.global, ...(ruleset.categories[comp.category] || {}) }}
            />
          ))}
        </div>
      )}

      {/* Save / Cancel */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
        <button onClick={onCancel} style={{ padding: '8px 16px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer' }}>
          Cancel
        </button>
        <button onClick={onSave} style={{ padding: '8px 20px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          Save & Apply
        </button>
      </div>
    </div>
  );
}

// ── Style Rule Editor (reusable row) ───────────────

function StyleRuleEditor({ label, rule, onUpdate, fallback }: {
  label: string;
  rule: StyleRule;
  onUpdate: (key: keyof StyleRule, value: unknown) => void;
  fallback?: Required<StyleRule>;
}) {
  return (
    <div style={{ padding: 12, background: 'var(--bg-surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 10 }}>{label}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
        {/* Color */}
        <div>
          <label style={{ ...labelStyle, fontSize: 9 }}>Color</label>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <input
              type="color"
              value={rule.color || fallback?.color || '#7c5bf5'}
              onChange={e => onUpdate('color', e.target.value)}
              style={{ width: 28, height: 28, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer', padding: 0, background: 'none' }}
            />
            {rule.color && (
              <button onClick={() => onUpdate('color', undefined)} style={{ fontSize: 9, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>x</button>
            )}
          </div>
        </div>

        {/* Border Radius */}
        <div>
          <label style={{ ...labelStyle, fontSize: 9 }}>Radius</label>
          <input
            type="number"
            min={0}
            max={50}
            value={rule.borderRadius ?? fallback?.borderRadius ?? 8}
            onChange={e => onUpdate('borderRadius', parseInt(e.target.value) || 0)}
            style={{ ...inputStyle, width: 60, padding: '4px 6px' }}
          />
        </div>

        {/* Opacity */}
        <div>
          <label style={{ ...labelStyle, fontSize: 9 }}>Opacity</label>
          <input
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={rule.opacity ?? fallback?.opacity ?? 1}
            onChange={e => onUpdate('opacity', parseFloat(e.target.value) || 1)}
            style={{ ...inputStyle, width: 60, padding: '4px 6px' }}
          />
        </div>

        {/* Outline Width */}
        <div>
          <label style={{ ...labelStyle, fontSize: 9 }}>Outline W</label>
          <input
            type="number"
            min={0}
            max={8}
            value={rule.outlineWidth ?? fallback?.outlineWidth ?? 0}
            onChange={e => onUpdate('outlineWidth', parseInt(e.target.value) || 0)}
            style={{ ...inputStyle, width: 60, padding: '4px 6px' }}
          />
        </div>

        {/* Outline Color */}
        <div>
          <label style={{ ...labelStyle, fontSize: 9 }}>Outline C</label>
          <input
            type="color"
            value={rule.outlineColor || fallback?.outlineColor || '#ffffff'}
            onChange={e => onUpdate('outlineColor', e.target.value)}
            style={{ width: 28, height: 28, border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer', padding: 0, background: 'none' }}
          />
        </div>
      </div>
    </div>
  );
}

// ── Questionnaire Tab ──────────────────────────────

function QuestionnaireTab({ questText, importText, importError, copied, onQuestTextChange, onImportTextChange, onCopy, onImport }: {
  questText: string;
  importText: string;
  importError: string;
  copied: boolean;
  onQuestTextChange: (t: string) => void;
  onImportTextChange: (t: string) => void;
  onCopy: () => void;
  onImport: () => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Explanation */}
      <div style={{ padding: 14, background: 'var(--bg-surface)', borderRadius: 10, border: '1px solid var(--border)' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>How it works</div>
        <ol style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
          <li>Copy the questionnaire below</li>
          <li>Paste it to your AI along with a screenshot or description of your existing UI style</li>
          <li>Ask the AI to fill in the answers</li>
          <li>Paste the filled-in questionnaire back here and click Import</li>
        </ol>
      </div>

      {/* Questionnaire preview */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <label style={labelStyle}>Questionnaire (copy this)</label>
          <button onClick={onCopy} style={{ padding: '4px 12px', background: 'var(--accent)', border: 'none', borderRadius: 6, color: 'white', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <textarea
          value={questText}
          onChange={e => onQuestTextChange(e.target.value)}
          rows={10}
          style={{
            ...inputStyle,
            fontFamily: "'Fira Code', 'Cascadia Code', monospace",
            fontSize: 11,
            lineHeight: 1.6,
            resize: 'vertical',
          }}
        />
      </div>

      {/* Import */}
      <div>
        <label style={labelStyle}>Paste filled-in answers or a ruleset JSON here</label>
        <textarea
          value={importText}
          onChange={e => onImportTextChange(e.target.value)}
          placeholder="Paste the AI's filled-in questionnaire or a previously exported ruleset JSON..."
          rows={8}
          style={{
            ...inputStyle,
            fontFamily: "'Fira Code', 'Cascadia Code', monospace",
            fontSize: 11,
            lineHeight: 1.6,
            resize: 'vertical',
          }}
        />
        {importError && (
          <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{importError}</div>
        )}
        <button
          onClick={onImport}
          disabled={!importText.trim()}
          style={{
            marginTop: 8,
            padding: '8px 20px',
            background: importText.trim() ? 'var(--accent)' : 'var(--bg-surface)',
            border: 'none',
            borderRadius: 8,
            color: importText.trim() ? 'white' : 'var(--text-muted)',
            fontSize: 13,
            fontWeight: 600,
            cursor: importText.trim() ? 'pointer' : 'default',
          }}
        >
          Import & Apply
        </button>
      </div>
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────

function actionBtnStyle(color: string): React.CSSProperties {
  return {
    padding: '8px 16px',
    background: color,
    border: 'none',
    borderRadius: 8,
    color: 'white',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  };
}

function smallBtnStyle(color: string): React.CSSProperties {
  return {
    padding: '3px 8px',
    background: 'none',
    border: '1px solid var(--border)',
    borderRadius: 4,
    color,
    fontSize: 11,
    cursor: 'pointer',
  };
}
