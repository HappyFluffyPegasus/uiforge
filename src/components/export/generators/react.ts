import { UIForgeProject, NoteExportMode } from '@/stores/uiforge-store';

function indent(level: number): string {
  return '  '.repeat(level);
}

function pascalCase(s: string): string {
  return s.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase())
    .replace(/^./, c => c.toUpperCase());
}

function typeToTag(type: string): string {
  switch (type) {
    case 'panel': return 'div';
    case 'button': return 'button';
    case 'text': return 'span';
    case 'input': return 'input';
    case 'image': return 'img';
    case 'progressbar': return 'div';
    case 'slider': return 'input';
    case 'toggle': return 'input';
    case 'dropdown': return 'select';
    default: return 'div';
  }
}

export function generateReact(project: UIForgeProject, noteMode: NoteExportMode): string {
  const componentName = pascalCase(project.name) || 'GameUI';
  const lines: string[] = [];

  lines.push(`import React from 'react';`);
  lines.push('');
  lines.push(`export function ${componentName}() {`);
  lines.push(`  return (`);
  lines.push(`    <div className="relative" style={{ width: ${project.canvasSize.width}, height: ${project.canvasSize.height} }}>`);

  const sortedElements = [...project.elements].sort((a, b) => a.zIndex - b.zIndex);

  for (const el of sortedElements) {
    if (!el.visible) continue;

    const tag = typeToTag(el.type);
    const linkedItems = el.linkedItems.map(id => project.items.find(i => i.id === id)).filter(Boolean);

    // AI note comment
    if (noteMode === 'comments' && el.aiNote) {
      lines.push(`${indent(3)}{/* AI: ${el.aiNote} */}`);
    }

    // Linked items comment
    if (noteMode === 'comments' && linkedItems.length > 0) {
      lines.push(`${indent(3)}{/* Linked: ${linkedItems.map(i => i!.name).join(', ')} */}`);
    }

    const style = [
      `position: 'absolute'`,
      `left: ${Math.round(el.position.x)}`,
      `top: ${Math.round(el.position.y)}`,
      `width: ${Math.round(el.size.width)}`,
      `height: ${Math.round(el.size.height)}`,
    ].join(', ');

    switch (el.type) {
      case 'button':
        lines.push(`${indent(3)}<button`);
        lines.push(`${indent(4)}className="${el.name.toLowerCase().replace(/\s+/g, '-')}"`);
        lines.push(`${indent(4)}style={{ ${style} }}`);
        lines.push(`${indent(4)}onClick={() => { /* TODO: ${el.aiNote || 'handle click'} */ }}`);
        lines.push(`${indent(3)}>`);
        lines.push(`${indent(4)}${el.properties.text || el.name}`);
        lines.push(`${indent(3)}</button>`);
        break;

      case 'text':
        lines.push(`${indent(3)}<span style={{ ${style} }}>${el.properties.text || el.name}</span>`);
        break;

      case 'input':
        lines.push(`${indent(3)}<input`);
        lines.push(`${indent(4)}placeholder="${el.properties.placeholder || ''}"`);
        lines.push(`${indent(4)}style={{ ${style} }}`);
        lines.push(`${indent(3)}/>`);
        break;

      case 'slider':
        lines.push(`${indent(3)}<input type="range" min={${el.properties.min || 0}} max={${el.properties.max || 100}} style={{ ${style} }} />`);
        break;

      case 'toggle':
        lines.push(`${indent(3)}<input type="checkbox" style={{ ${style} }} />`);
        break;

      case 'progressbar':
      case 'statbar':
        lines.push(`${indent(3)}<div style={{ ${style}, background: '#333', borderRadius: 4, overflow: 'hidden' }}>`);
        lines.push(`${indent(4)}<div style={{ width: '${el.properties.value || 75}%', height: '100%', background: '${el.type === 'statbar' ? (el.properties.color || '#e5484d') : '#7c5bf5'}' }} />`);
        lines.push(`${indent(3)}</div>`);
        break;

      case 'itemgrid':
      case 'grid': {
        const cols = (el.properties.columns as number) || 4;
        const rows = (el.properties.rows as number) || 4;
        lines.push(`${indent(3)}<div style={{ ${style}, display: 'grid', gridTemplateColumns: 'repeat(${cols}, 1fr)', gridTemplateRows: 'repeat(${rows}, 1fr)', gap: 4 }}>`);
        lines.push(`${indent(4)}{/* ${cols * rows} slots */}`);
        lines.push(`${indent(4)}{Array.from({ length: ${cols * rows} }).map((_, i) => (`);
        lines.push(`${indent(5)}<div key={i} className="slot" />`);
        lines.push(`${indent(4)}))}`);
        lines.push(`${indent(3)}</div>`);
        break;
      }

      default:
        lines.push(`${indent(3)}<div`);
        lines.push(`${indent(4)}className="${el.name.toLowerCase().replace(/\s+/g, '-')}"`);
        lines.push(`${indent(4)}style={{ ${style} }}`);
        lines.push(`${indent(3)}>`);
        lines.push(`${indent(4)}{/* ${el.type}: ${el.name} */}`);
        lines.push(`${indent(3)}</div>`);
    }
  }

  lines.push(`    </div>`);
  lines.push(`  );`);
  lines.push(`}`);

  // Generate spec file content
  if (noteMode === 'specfile') {
    lines.push('');
    lines.push('/*');
    lines.push(' * UIForge Spec - AI Context');
    lines.push(' * ─────────────────────────');
    for (const el of sortedElements) {
      if (el.aiNote || el.linkedItems.length > 0) {
        lines.push(` * ${el.name} (${el.type}):`);
        if (el.aiNote) lines.push(` *   Note: ${el.aiNote}`);
        const linked = el.linkedItems.map(id => project.items.find(i => i.id === id)?.name).filter(Boolean);
        if (linked.length > 0) lines.push(` *   Items: ${linked.join(', ')}`);
      }
    }
    lines.push(' */');
  }

  return lines.join('\n');
}
