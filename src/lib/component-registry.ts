export type ComponentType =
  | 'panel' | 'scrollview' | 'grid' | 'tabgroup' | 'toolbar' | 'sidebar'
  | 'button' | 'toggle' | 'slider' | 'dropdown' | 'input'
  | 'text' | 'image' | 'progressbar' | 'badge' | 'tooltip'
  | 'inventoryslot' | 'hotbarslot' | 'itemgrid' | 'statbar' | 'minimap'
  | 'spacer' | 'divider';

export type ComponentCategory = 'Containers' | 'Controls' | 'Display' | 'Game UI' | 'Layout';

export interface ComponentDef {
  type: ComponentType;
  label: string;
  category: ComponentCategory;
  icon: string;
  defaultSize: { width: number; height: number };
  defaultProps: Record<string, unknown>;
}

export const COMPONENT_REGISTRY: ComponentDef[] = [
  // Containers
  { type: 'panel', label: 'Panel', category: 'Containers', icon: '▢', defaultSize: { width: 300, height: 200 }, defaultProps: { cornerRadius: 8 } },
  { type: 'scrollview', label: 'ScrollView', category: 'Containers', icon: '⬓', defaultSize: { width: 280, height: 300 }, defaultProps: { scrollDirection: 'vertical' } },
  { type: 'grid', label: 'Grid', category: 'Containers', icon: '⊞', defaultSize: { width: 320, height: 240 }, defaultProps: { columns: 4, rows: 3, gap: 4 } },
  { type: 'tabgroup', label: 'TabGroup', category: 'Containers', icon: '⊟', defaultSize: { width: 400, height: 300 }, defaultProps: { tabs: ['Tab 1', 'Tab 2'] } },
  { type: 'toolbar', label: 'Toolbar', category: 'Containers', icon: '▬', defaultSize: { width: 400, height: 48 }, defaultProps: { direction: 'horizontal' } },
  { type: 'sidebar', label: 'Sidebar', category: 'Containers', icon: '▐', defaultSize: { width: 200, height: 400 }, defaultProps: { side: 'left' } },
  // Controls
  { type: 'button', label: 'Button', category: 'Controls', icon: '⬜', defaultSize: { width: 120, height: 40 }, defaultProps: { text: 'Button' } },
  { type: 'toggle', label: 'Toggle', category: 'Controls', icon: '⊘', defaultSize: { width: 48, height: 24 }, defaultProps: { defaultOn: false } },
  { type: 'slider', label: 'Slider', category: 'Controls', icon: '⊶', defaultSize: { width: 200, height: 24 }, defaultProps: { min: 0, max: 100, value: 50 } },
  { type: 'dropdown', label: 'Dropdown', category: 'Controls', icon: '⊻', defaultSize: { width: 180, height: 36 }, defaultProps: { options: ['Option 1', 'Option 2'] } },
  { type: 'input', label: 'InputField', category: 'Controls', icon: '⊡', defaultSize: { width: 200, height: 36 }, defaultProps: { placeholder: 'Enter text...' } },
  // Display
  { type: 'text', label: 'Text', category: 'Display', icon: 'T', defaultSize: { width: 150, height: 24 }, defaultProps: { text: 'Label', fontSize: 14 } },
  { type: 'image', label: 'Image', category: 'Display', icon: '⊞', defaultSize: { width: 100, height: 100 }, defaultProps: {} },
  { type: 'progressbar', label: 'ProgressBar', category: 'Display', icon: '▰', defaultSize: { width: 200, height: 20 }, defaultProps: { value: 75, max: 100 } },
  { type: 'badge', label: 'Badge', category: 'Display', icon: '●', defaultSize: { width: 24, height: 24 }, defaultProps: { count: 3 } },
  { type: 'tooltip', label: 'Tooltip', category: 'Display', icon: '💬', defaultSize: { width: 160, height: 40 }, defaultProps: { text: 'Tooltip text' } },
  // Game UI
  { type: 'inventoryslot', label: 'InventorySlot', category: 'Game UI', icon: '⬚', defaultSize: { width: 48, height: 48 }, defaultProps: {} },
  { type: 'hotbarslot', label: 'HotbarSlot', category: 'Game UI', icon: '⬛', defaultSize: { width: 56, height: 56 }, defaultProps: { keybind: '1' } },
  { type: 'itemgrid', label: 'ItemGrid', category: 'Game UI', icon: '⊞', defaultSize: { width: 240, height: 240 }, defaultProps: { columns: 4, rows: 4, slotSize: 48 } },
  { type: 'statbar', label: 'StatBar', category: 'Game UI', icon: '♥', defaultSize: { width: 200, height: 24 }, defaultProps: { stat: 'HP', value: 80, max: 100, color: '#e5484d' } },
  { type: 'minimap', label: 'Minimap', category: 'Game UI', icon: '◎', defaultSize: { width: 150, height: 150 }, defaultProps: { shape: 'circle' } },
  // Layout
  { type: 'spacer', label: 'Spacer', category: 'Layout', icon: '⋯', defaultSize: { width: 20, height: 20 }, defaultProps: {} },
  { type: 'divider', label: 'Divider', category: 'Layout', icon: '—', defaultSize: { width: 200, height: 2 }, defaultProps: { direction: 'horizontal' } },
];

export const CATEGORIES: ComponentCategory[] = ['Containers', 'Controls', 'Display', 'Game UI', 'Layout'];

export function getComponentDef(type: ComponentType): ComponentDef {
  return COMPONENT_REGISTRY.find(c => c.type === type)!;
}
