import { UIForgeProject, UIElement, NoteExportMode } from '@/stores/uiforge-store';

function indent(level: number): string {
  return '    '.repeat(level);
}

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_');
}

function typeToUxml(el: UIElement): string {
  switch (el.type) {
    case 'button': return 'Button';
    case 'text': return 'Label';
    case 'input': return 'TextField';
    case 'slider': return 'Slider';
    case 'toggle': return 'Toggle';
    case 'dropdown': return 'DropdownField';
    case 'progressbar':
    case 'statbar': return 'ProgressBar';
    case 'scrollview': return 'ScrollView';
    default: return 'VisualElement';
  }
}

export function generateUnityUIToolkit(project: UIForgeProject, noteMode: NoteExportMode): { uxml: string; uss: string; cs: string } {
  const rootName = sanitizeName(project.name) || 'GameUI';
  const sortedElements = [...project.elements].sort((a, b) => a.zIndex - b.zIndex);

  // ── UXML ──
  const uxmlLines: string[] = [];
  uxmlLines.push(`<ui:UXML xmlns:ui="UnityEngine.UIElements" xmlns:uie="UnityEditor.UIElements">`);
  uxmlLines.push(`${indent(1)}<ui:VisualElement name="${rootName}" class="root">`);

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const tag = typeToUxml(el);
    const eName = sanitizeName(el.name);
    const attrs: string[] = [`name="${eName}"`, `class="${el.type}"`];

    if (el.type === 'button') attrs.push(`text="${el.properties.text || el.name}"`);
    if (el.type === 'text') attrs.push(`text="${el.properties.text || el.name}"`);
    if (el.type === 'input') attrs.push(`value="" label=""`);
    if (el.type === 'slider') attrs.push(`low-value="${el.properties.min || 0}" high-value="${el.properties.max || 100}" value="${el.properties.value || 50}"`);

    if (noteMode === 'comments' && el.aiNote) {
      uxmlLines.push(`${indent(2)}<!-- AI: ${el.aiNote} -->`);
    }
    uxmlLines.push(`${indent(2)}<ui:${tag} ${attrs.join(' ')} />`);
  }

  uxmlLines.push(`${indent(1)}</ui:VisualElement>`);
  uxmlLines.push(`</ui:UXML>`);

  // ── USS ──
  const ussLines: string[] = [];
  ussLines.push(`.root {`);
  ussLines.push(`    width: ${project.canvasSize.width}px;`);
  ussLines.push(`    height: ${project.canvasSize.height}px;`);
  ussLines.push(`    position: relative;`);
  ussLines.push(`}`);
  ussLines.push('');

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    ussLines.push(`#${eName} {`);
    ussLines.push(`    position: absolute;`);
    ussLines.push(`    left: ${Math.round(el.position.x)}px;`);
    ussLines.push(`    top: ${Math.round(el.position.y)}px;`);
    ussLines.push(`    width: ${Math.round(el.size.width)}px;`);
    ussLines.push(`    height: ${Math.round(el.size.height)}px;`);
    ussLines.push(`}`);
    ussLines.push('');
  }

  // ── C# ──
  const csLines: string[] = [];
  csLines.push(`using UnityEngine;`);
  csLines.push(`using UnityEngine.UIElements;`);
  csLines.push('');
  csLines.push(`public class ${rootName}Controller : MonoBehaviour`);
  csLines.push(`{`);

  // Fields
  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const csType = typeToUxml(el);
    csLines.push(`    private ${csType} ${eName};`);
  }

  csLines.push('');
  csLines.push(`    void OnEnable()`);
  csLines.push(`    {`);
  csLines.push(`        var root = GetComponent<UIDocument>().rootVisualElement;`);

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const csType = typeToUxml(el);
    csLines.push(`        ${eName} = root.Q<${csType}>("${eName}");`);
  }

  csLines.push('');
  csLines.push(`        // Register callbacks`);

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const linkedItems = el.linkedItems.map(id => project.items.find(i => i.id === id)).filter(Boolean);

    if (el.type === 'button') {
      if (noteMode === 'comments' && el.aiNote) {
        csLines.push(`        // AI: ${el.aiNote}`);
      }
      if (noteMode === 'comments' && linkedItems.length > 0) {
        csLines.push(`        // Linked: ${linkedItems.map(i => i!.name).join(', ')}`);
      }
      csLines.push(`        ${eName}.clicked += () =>`);
      csLines.push(`        {`);
      csLines.push(`            // TODO: ${el.aiNote || 'Handle ' + el.name + ' click'}`);
      csLines.push(`        };`);
    }
  }

  csLines.push(`    }`);
  csLines.push(`}`);

  // Spec comment
  if (noteMode === 'specfile') {
    csLines.push('');
    csLines.push('/*');
    csLines.push(' * UIForge Spec - AI Context');
    csLines.push(' * ─────────────────────────');
    for (const el of sortedElements) {
      if (el.aiNote || el.linkedItems.length > 0) {
        csLines.push(` * ${el.name} (${el.type}):`);
        if (el.aiNote) csLines.push(` *   Note: ${el.aiNote}`);
        const linked = el.linkedItems.map(id => project.items.find(i => i.id === id)?.name).filter(Boolean);
        if (linked.length > 0) csLines.push(` *   Items: ${linked.join(', ')}`);
      }
    }
    csLines.push(' */');
  }

  return {
    uxml: uxmlLines.join('\n'),
    uss: ussLines.join('\n'),
    cs: csLines.join('\n'),
  };
}
