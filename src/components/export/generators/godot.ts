import { UIForgeProject, UIElement, NoteExportMode } from '@/stores/uiforge-store';

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_');
}

function godotNodeType(el: UIElement): string {
  switch (el.type) {
    case 'button': return 'Button';
    case 'text': return 'Label';
    case 'input': return 'LineEdit';
    case 'slider': return 'HSlider';
    case 'toggle': return 'CheckButton';
    case 'dropdown': return 'OptionButton';
    case 'panel': return 'Panel';
    case 'scrollview': return 'ScrollContainer';
    case 'progressbar':
    case 'statbar': return 'ProgressBar';
    case 'grid':
    case 'itemgrid': return 'GridContainer';
    case 'image': return 'TextureRect';
    default: return 'Control';
  }
}

export function generateGodot(project: UIForgeProject, noteMode: NoteExportMode): { tscn: string; gd: string } {
  const rootName = sanitizeName(project.name) || 'GameUI';
  const sortedElements = [...project.elements].sort((a, b) => a.zIndex - b.zIndex);

  // ── TSCN ──
  const tscnLines: string[] = [];
  const subResourceCount = sortedElements.length + 1;
  tscnLines.push(`[gd_scene format=3]`);
  tscnLines.push('');
  tscnLines.push(`[node name="${rootName}" type="Control"]`);
  tscnLines.push(`layout_mode = 3`);
  tscnLines.push(`anchors_preset = 15`);
  tscnLines.push(`anchor_right = 1.0`);
  tscnLines.push(`anchor_bottom = 1.0`);
  tscnLines.push(`script = ExtResource("1")`);
  tscnLines.push('');

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const nodeType = godotNodeType(el);

    tscnLines.push(`[node name="${eName}" type="${nodeType}" parent="."]`);
    tscnLines.push(`layout_mode = 0`);
    tscnLines.push(`offset_left = ${Math.round(el.position.x)}.0`);
    tscnLines.push(`offset_top = ${Math.round(el.position.y)}.0`);
    tscnLines.push(`offset_right = ${Math.round(el.position.x + el.size.width)}.0`);
    tscnLines.push(`offset_bottom = ${Math.round(el.position.y + el.size.height)}.0`);

    if (el.type === 'button') tscnLines.push(`text = "${el.properties.text || el.name}"`);
    if (el.type === 'text') tscnLines.push(`text = "${el.properties.text || el.name}"`);
    if (el.type === 'slider') {
      tscnLines.push(`min_value = ${el.properties.min || 0}.0`);
      tscnLines.push(`max_value = ${el.properties.max || 100}.0`);
      tscnLines.push(`value = ${el.properties.value || 50}.0`);
    }
    if (el.type === 'progressbar' || el.type === 'statbar') {
      tscnLines.push(`max_value = ${el.properties.max || 100}.0`);
      tscnLines.push(`value = ${el.properties.value || 75}.0`);
    }
    if (el.type === 'grid' || el.type === 'itemgrid') {
      tscnLines.push(`columns = ${el.properties.columns || 4}`);
    }
    if (el.type === 'input') {
      tscnLines.push(`placeholder_text = "${el.properties.placeholder || ''}"`);
    }

    tscnLines.push('');
  }

  // ── GDScript ──
  const gdLines: string[] = [];
  gdLines.push(`extends Control`);
  gdLines.push('');

  // @onready vars
  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    gdLines.push(`@onready var ${eName.toLowerCase()}: ${godotNodeType(el)} = $${eName}`);
  }

  gdLines.push('');
  gdLines.push(`func _ready() -> void:`);

  const hasButtons = sortedElements.some(el => el.type === 'button' && el.visible);
  if (!hasButtons) {
    gdLines.push(`\tpass`);
  }

  for (const el of sortedElements) {
    if (!el.visible) continue;
    const eName = sanitizeName(el.name);
    const linkedItems = el.linkedItems.map(id => project.items.find(i => i.id === id)).filter(Boolean);

    if (noteMode === 'comments' && el.aiNote) {
      gdLines.push(`\t# AI: ${el.aiNote}`);
    }
    if (noteMode === 'comments' && linkedItems.length > 0) {
      gdLines.push(`\t# Linked: ${linkedItems.map(i => i!.name).join(', ')}`);
    }

    if (el.type === 'button') {
      gdLines.push(`\t${eName.toLowerCase()}.pressed.connect(_on_${eName.toLowerCase()}_pressed)`);
    }
  }

  gdLines.push('');

  // Signal handlers
  for (const el of sortedElements) {
    if (!el.visible || el.type !== 'button') continue;
    const eName = sanitizeName(el.name);
    gdLines.push(`func _on_${eName.toLowerCase()}_pressed() -> void:`);
    gdLines.push(`\t# TODO: ${el.aiNote || 'Handle ' + el.name + ' press'}`);
    gdLines.push(`\tpass`);
    gdLines.push('');
  }

  // Spec
  if (noteMode === 'specfile') {
    gdLines.push('# ─── UIForge Spec - AI Context ───');
    for (const el of sortedElements) {
      if (el.aiNote || el.linkedItems.length > 0) {
        gdLines.push(`# ${el.name} (${el.type}):`);
        if (el.aiNote) gdLines.push(`#   Note: ${el.aiNote}`);
        const linked = el.linkedItems.map(id => project.items.find(i => i.id === id)?.name).filter(Boolean);
        if (linked.length > 0) gdLines.push(`#   Items: ${linked.join(', ')}`);
      }
    }
  }

  return {
    tscn: tscnLines.join('\n'),
    gd: gdLines.join('\n'),
  };
}
