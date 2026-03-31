import { UIForgeProject, UIElement, NoteExportMode } from '@/stores/uiforge-store';

function indent(level: number): string {
  return '    '.repeat(level);
}

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_');
}

export function generateUnityUGUI(project: UIForgeProject, noteMode: NoteExportMode): string {
  const rootName = sanitizeName(project.name) || 'GameUI';
  const sortedElements = [...project.elements].sort((a, b) => a.zIndex - b.zIndex);
  const lines: string[] = [];

  lines.push(`using UnityEngine;`);
  lines.push(`using UnityEngine.UI;`);
  lines.push(`using TMPro;`);
  lines.push('');
  lines.push(`public class ${rootName}Builder : MonoBehaviour`);
  lines.push(`{`);

  // Fields for each element
  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const type = ugUIType(el);
    lines.push(`${indent(1)}private ${type} ${eName};`);
  }

  lines.push('');
  lines.push(`${indent(1)}void Start()`);
  lines.push(`${indent(1)}{`);
  lines.push(`${indent(2)}BuildUI();`);
  lines.push(`${indent(1)}}`);
  lines.push('');
  lines.push(`${indent(1)}void BuildUI()`);
  lines.push(`${indent(1)}{`);
  lines.push(`${indent(2)}// Canvas setup`);
  lines.push(`${indent(2)}Canvas canvas = gameObject.AddComponent<Canvas>();`);
  lines.push(`${indent(2)}canvas.renderMode = RenderMode.ScreenSpaceOverlay;`);
  lines.push(`${indent(2)}gameObject.AddComponent<CanvasScaler>();`);
  lines.push(`${indent(2)}gameObject.AddComponent<GraphicRaycaster>();`);
  lines.push('');

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const linkedItems = el.linkedItems.map(id => project.items.find(i => i.id === id)).filter(Boolean);

    if (noteMode === 'comments' && el.aiNote) {
      lines.push(`${indent(2)}// AI: ${el.aiNote}`);
    }
    if (noteMode === 'comments' && linkedItems.length > 0) {
      lines.push(`${indent(2)}// Linked: ${linkedItems.map(i => i!.name).join(', ')}`);
    }

    lines.push(`${indent(2)}// ${el.name}`);
    lines.push(`${indent(2)}GameObject ${eName}Obj = new GameObject("${el.name}");`);
    lines.push(`${indent(2)}${eName}Obj.transform.SetParent(transform);`);
    lines.push(`${indent(2)}RectTransform ${eName}Rect = ${eName}Obj.AddComponent<RectTransform>();`);
    lines.push(`${indent(2)}${eName}Rect.anchoredPosition = new Vector2(${Math.round(el.position.x)}f, ${Math.round(-el.position.y)}f);`);
    lines.push(`${indent(2)}${eName}Rect.sizeDelta = new Vector2(${Math.round(el.size.width)}f, ${Math.round(el.size.height)}f);`);

    switch (el.type) {
      case 'button':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<Button>();`);
        lines.push(`${indent(2)}${eName}Obj.AddComponent<Image>().color = new Color(0.49f, 0.36f, 0.96f);`);
        lines.push(`${indent(2)}GameObject ${eName}Text = new GameObject("Text");`);
        lines.push(`${indent(2)}${eName}Text.transform.SetParent(${eName}Obj.transform);`);
        lines.push(`${indent(2)}TextMeshProUGUI ${eName}TMP = ${eName}Text.AddComponent<TextMeshProUGUI>();`);
        lines.push(`${indent(2)}${eName}TMP.text = "${el.properties.text || el.name}";`);
        lines.push(`${indent(2)}${eName}TMP.alignment = TextAlignmentOptions.Center;`);
        lines.push(`${indent(2)}${eName}.onClick.AddListener(() => { /* TODO: ${el.aiNote || 'Handle click'} */ });`);
        break;
      case 'text':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<TextMeshProUGUI>();`);
        lines.push(`${indent(2)}${eName}.text = "${el.properties.text || el.name}";`);
        break;
      case 'image':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<Image>();`);
        break;
      case 'slider':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<Slider>();`);
        lines.push(`${indent(2)}${eName}.minValue = ${el.properties.min || 0}f;`);
        lines.push(`${indent(2)}${eName}.maxValue = ${el.properties.max || 100}f;`);
        lines.push(`${indent(2)}${eName}.value = ${el.properties.value || 50}f;`);
        break;
      case 'toggle':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<Toggle>();`);
        break;
      case 'input':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<TMP_InputField>();`);
        lines.push(`${indent(2)}// ${eName}.placeholder text = "${el.properties.placeholder || ''}";`);
        break;
      case 'progressbar':
      case 'statbar':
        lines.push(`${indent(2)}${eName} = ${eName}Obj.AddComponent<Slider>();`);
        lines.push(`${indent(2)}${eName}.interactable = false;`);
        lines.push(`${indent(2)}${eName}.maxValue = ${el.properties.max || 100}f;`);
        lines.push(`${indent(2)}${eName}.value = ${el.properties.value || 75}f;`);
        break;
      default:
        lines.push(`${indent(2)}${eName}Obj.AddComponent<Image>().color = new Color(0.1f, 0.1f, 0.15f, 0.8f);`);
    }

    lines.push('');
  }

  lines.push(`${indent(1)}}`);
  lines.push(`}`);

  // Spec file comment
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

function ugUIType(el: UIElement): string {
  switch (el.type) {
    case 'button': return 'Button';
    case 'text': return 'TextMeshProUGUI';
    case 'image': return 'Image';
    case 'slider': return 'Slider';
    case 'toggle': return 'Toggle';
    case 'input': return 'TMP_InputField';
    case 'progressbar':
    case 'statbar': return 'Slider';
    default: return 'GameObject';
  }
}
