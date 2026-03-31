import { create } from 'zustand';
import { ComponentType, getComponentDef } from '@/lib/component-registry';
import { UIRuleset, createDefaultRuleset, resolveRule } from '@/lib/ruleset';

// ── Types ──────────────────────────────────────────

export type FontSizeMode = 'px' | 'percent';

export interface UIElement {
  id: string;
  type: ComponentType;
  name: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  parentId: string | null;
  linkedItems: string[];
  aiNote: string;
  properties: Record<string, unknown>;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  color: string | null;
  opacity: number;
  outlineColor: string | null;
  outlineWidth: number;
  borderRadius: number;
  // Text
  text: string;
  fontSize: number;
  fontSizeMode: FontSizeMode;
  textColor: string | null;
  // Icon button
  iconUrl: string | null;
  iconOnly: boolean;
  showTooltip: boolean;
  // Custom preset source
  customPresetId: string | null;
  // Screens this element belongs to (empty = always visible)
  screenIds: string[];
}

export type ScreenLayer = 'base' | 'overlay';

export interface UIScreen {
  id: string;
  name: string;
  color: string;
  layer: ScreenLayer;
  description: string;
}

export interface GameItem {
  id: string;
  name: string;
  imageUrl: string | null;
  description: string;
}

export interface CustomPreset {
  id: string;
  name: string;
  description: string;
  baseType: ComponentType;
  iconUrl: string | null;
  defaults: Partial<UIElement>;
  createdAt: number;
}

export interface UIForgeProject {
  id: string;
  name: string;
  canvasSize: { width: number; height: number };
  canvasColor: string;
  elements: UIElement[];
  items: GameItem[];
  customPresets: CustomPreset[];
  screens: UIScreen[];
  createdAt: number;
  updatedAt: number;
}

export type NoteExportMode = 'comments' | 'specfile' | 'internal';

interface UIForgeState {
  // Project
  project: UIForgeProject;

  // Editor state — multi-select
  selectedElementIds: string[];
  hoveredElementId: string | null;
  pickerOpen: boolean;
  pickerTab: 'components' | 'items' | 'presets';
  layerPanelOpen: boolean;
  exportDialogOpen: boolean;
  settingsOpen: boolean;
  importDialogOpen: boolean;
  noteExportMode: NoteExportMode;
  showCustomPresets: boolean;
  showDefaultComponents: boolean;

  // Canvas state
  canvasOffset: { x: number; y: number };
  canvasZoom: number;
  snapToGrid: boolean;
  gridSize: number;
  showGrid: boolean;

  // Actions - Project
  setProjectName: (name: string) => void;
  setCanvasSize: (size: { width: number; height: number }) => void;
  loadProject: (project: UIForgeProject) => void;
  newProject: () => void;

  // Actions - Elements
  addElement: (type: ComponentType, position: { x: number; y: number }) => void;
  addElementFromPreset: (presetId: string, position: { x: number; y: number }) => void;
  updateElement: (id: string, updates: Partial<UIElement>) => void;
  deleteElement: (id: string) => void;
  selectElement: (id: string | null, additive?: boolean) => void;
  selectElements: (ids: string[]) => void;
  clearSelection: () => void;
  setHoveredElement: (id: string | null) => void;
  moveElement: (id: string, position: { x: number; y: number }) => void;
  moveSelectedElements: (dx: number, dy: number) => void;
  resizeElement: (id: string, size: { width: number; height: number }) => void;
  resizeSelectedElements: (scaleX: number, scaleY: number) => void;
  reorderElement: (id: string, newZIndex: number) => void;
  duplicateElement: (id: string) => void;

  // Actions - Items
  addItem: (item: Omit<GameItem, 'id'>) => void;
  updateItem: (id: string, updates: Partial<GameItem>) => void;
  deleteItem: (id: string) => void;
  addItems: (items: Omit<GameItem, 'id'>[]) => void;

  // Actions - Custom Presets
  addCustomPreset: (preset: Omit<CustomPreset, 'id' | 'createdAt'>) => void;
  updateCustomPreset: (id: string, updates: Partial<CustomPreset>) => void;
  deleteCustomPreset: (id: string) => void;

  // Actions - Linking
  linkItem: (elementId: string, itemId: string) => void;
  unlinkItem: (elementId: string, itemId: string) => void;

  // Actions - UI state
  togglePicker: (open?: boolean) => void;
  setPickerTab: (tab: 'components' | 'items' | 'presets') => void;
  toggleLayerPanel: (open?: boolean) => void;
  toggleExportDialog: (open?: boolean) => void;
  toggleSettings: (open?: boolean) => void;
  toggleImportDialog: (open?: boolean) => void;
  setNoteExportMode: (mode: NoteExportMode) => void;
  toggleShowCustomPresets: () => void;
  toggleShowDefaultComponents: () => void;

  // Actions - Canvas
  setCanvasOffset: (offset: { x: number; y: number }) => void;
  setCanvasZoom: (zoom: number) => void;
  toggleSnapToGrid: () => void;
  toggleShowGrid: () => void;
  setGridSize: (size: number) => void;
  setCanvasColor: (color: string) => void;

  // Screens
  activeScreenIds: string[];
  screenPanelOpen: boolean;
  addScreen: (screen: Omit<UIScreen, 'id'>) => void;
  updateScreen: (id: string, updates: Partial<UIScreen>) => void;
  deleteScreen: (id: string) => void;
  toggleScreenActive: (id: string) => void;
  setActiveScreenIds: (ids: string[]) => void;
  toggleScreenPanel: (open?: boolean) => void;
  assignElementToScreen: (elementId: string, screenId: string) => void;
  unassignElementFromScreen: (elementId: string, screenId: string) => void;

  // Undo/Redo
  undoStack: UIForgeProject[];
  redoStack: UIForgeProject[];
  pushUndo: () => void;
  undo: () => void;
  redo: () => void;

  // Alignment (multi-select)
  alignSelected: (alignment: 'left' | 'right' | 'top' | 'bottom' | 'centerH' | 'centerV' | 'distributeH' | 'distributeV') => void;

  // Clipboard — supports multi
  clipboard: UIElement[];
  copySelected: () => void;
  pasteClipboard: () => void;

  // Rulesets
  activeRuleset: UIRuleset;
  rulesetDialogOpen: boolean;
  setActiveRuleset: (ruleset: UIRuleset) => void;
  toggleRulesetDialog: (open?: boolean) => void;
  applyRulesetToAll: (ruleset: UIRuleset) => void;
}

let nextZIndex = 1;

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createDefaultProject(): UIForgeProject {
  return {
    id: generateId(),
    name: 'Untitled Project',
    canvasSize: { width: 1920, height: 1080 },
    canvasColor: '#16213e',
    elements: [],
    items: [],
    customPresets: [],
    screens: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function snapPosition(pos: { x: number; y: number }, gridSize: number, snap: boolean) {
  if (!snap) return pos;
  return {
    x: Math.round(pos.x / gridSize) * gridSize,
    y: Math.round(pos.y / gridSize) * gridSize,
  };
}

function createDefaultElement(type: ComponentType, position: { x: number; y: number }, snap: boolean, gridSize: number, activeRuleset: UIRuleset): UIElement {
  const def = getComponentDef(type);
  const snapped = snapPosition(position, gridSize, snap);
  const resolved = resolveRule(activeRuleset, type, def.category);
  return {
    id: generateId(),
    type,
    name: def.label,
    position: snapped,
    size: { ...def.defaultSize },
    parentId: null,
    linkedItems: [],
    aiNote: '',
    properties: { ...def.defaultProps },
    visible: true,
    locked: false,
    zIndex: nextZIndex++,
    color: resolved.color,
    opacity: resolved.opacity,
    outlineColor: resolved.outlineColor,
    outlineWidth: resolved.outlineWidth,
    borderRadius: resolved.borderRadius,
    text: def.label,
    fontSize: 14,
    fontSizeMode: 'px',
    textColor: null,
    iconUrl: null,
    iconOnly: false,
    showTooltip: false,
    customPresetId: null,
    screenIds: [],
  };
}

export const useUIForgeStore = create<UIForgeState>((set, get) => ({
  // Initial state
  project: createDefaultProject(),
  selectedElementIds: [],
  hoveredElementId: null,
  pickerOpen: false,
  pickerTab: 'components',
  layerPanelOpen: false,
  exportDialogOpen: false,
  settingsOpen: false,
  importDialogOpen: false,
  noteExportMode: 'comments',
  showCustomPresets: true,
  showDefaultComponents: true,
  canvasOffset: { x: 0, y: 0 },
  canvasZoom: 1,
  snapToGrid: true,
  gridSize: 16,
  showGrid: true,

  // Project actions
  setProjectName: (name) => set((s) => ({
    project: { ...s.project, name, updatedAt: Date.now() }
  })),

  setCanvasSize: (size) => set((s) => ({
    project: { ...s.project, canvasSize: size, updatedAt: Date.now() }
  })),

  loadProject: (project) => {
    // Migrate old projects missing new fields
    const migrated = {
      ...project,
      customPresets: project.customPresets || [],
      screens: project.screens || [],
      elements: project.elements.map(el => {
        const defaults = {
          text: el.name,
          fontSize: 14,
          fontSizeMode: 'px' as FontSizeMode,
          textColor: null,
          iconUrl: null,
          iconOnly: false,
          showTooltip: false,
          customPresetId: null,
          screenIds: [] as string[],
        };
        return { ...defaults, ...el };
      }),
    };
    nextZIndex = Math.max(...migrated.elements.map(e => e.zIndex), 0) + 1;
    set({ project: migrated, selectedElementIds: [] });
  },

  newProject: () => {
    nextZIndex = 1;
    set({ project: createDefaultProject(), selectedElementIds: [] });
  },

  // Element actions
  addElement: (type, position) => {
    const { snapToGrid: snap, gridSize, activeRuleset } = get();
    const element = createDefaultElement(type, position, snap, gridSize, activeRuleset);
    set((s) => ({
      project: {
        ...s.project,
        elements: [...s.project.elements, element],
        updatedAt: Date.now(),
      },
      selectedElementIds: [element.id],
    }));
  },

  addElementFromPreset: (presetId, position) => {
    const preset = get().project.customPresets.find(p => p.id === presetId);
    if (!preset) return;
    const { snapToGrid: snap, gridSize, activeRuleset } = get();
    const base = createDefaultElement(preset.baseType, position, snap, gridSize, activeRuleset);
    const element: UIElement = {
      ...base,
      ...preset.defaults,
      id: base.id,
      position: base.position,
      zIndex: base.zIndex,
      customPresetId: presetId,
      name: preset.defaults.name || preset.name,
      text: preset.defaults.text || preset.name,
      aiNote: preset.defaults.aiNote || preset.description,
      iconUrl: preset.defaults.iconUrl || preset.iconUrl,
    };
    set((s) => ({
      project: {
        ...s.project,
        elements: [...s.project.elements, element],
        updatedAt: Date.now(),
      },
      selectedElementIds: [element.id],
    }));
  },

  updateElement: (id, updates) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === id ? { ...el, ...updates } : el
      ),
      updatedAt: Date.now(),
    },
  })),

  deleteElement: (id) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.filter(el => el.id !== id),
      updatedAt: Date.now(),
    },
    selectedElementIds: s.selectedElementIds.filter(sid => sid !== id),
  })),

  // Multi-select
  selectElement: (id, additive) => {
    if (id === null) {
      set({ selectedElementIds: [] });
      return;
    }
    if (additive) {
      set((s) => {
        const ids = s.selectedElementIds;
        return { selectedElementIds: ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id] };
      });
    } else {
      set({ selectedElementIds: [id] });
    }
  },

  selectElements: (ids) => set({ selectedElementIds: ids }),
  clearSelection: () => set({ selectedElementIds: [] }),

  setHoveredElement: (id) => set({ hoveredElementId: id }),

  moveElement: (id, position) => {
    const { snapToGrid: snap, gridSize } = get();
    const snapped = snapPosition(position, gridSize, snap);
    set((s) => ({
      project: {
        ...s.project,
        elements: s.project.elements.map(el =>
          el.id === id ? { ...el, position: snapped } : el
        ),
        updatedAt: Date.now(),
      },
    }));
  },

  moveSelectedElements: (dx, dy) => {
    const { selectedElementIds } = get();
    // No per-element snap during multi-move — apply raw delta for smooth movement
    set((s) => ({
      project: {
        ...s.project,
        elements: s.project.elements.map(el => {
          if (!selectedElementIds.includes(el.id)) return el;
          return { ...el, position: { x: el.position.x + dx, y: el.position.y + dy } };
        }),
        updatedAt: Date.now(),
      },
    }));
  },

  resizeElement: (id, size) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === id ? { ...el, size: { width: Math.max(16, size.width), height: Math.max(16, size.height) } } : el
      ),
      updatedAt: Date.now(),
    },
  })),

  resizeSelectedElements: (scaleX, scaleY) => {
    const { selectedElementIds } = get();
    set((s) => ({
      project: {
        ...s.project,
        elements: s.project.elements.map(el => {
          if (!selectedElementIds.includes(el.id)) return el;
          return {
            ...el,
            size: {
              width: Math.max(16, Math.round(el.size.width * scaleX)),
              height: Math.max(16, Math.round(el.size.height * scaleY)),
            },
          };
        }),
        updatedAt: Date.now(),
      },
    }));
  },

  reorderElement: (id, newZIndex) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === id ? { ...el, zIndex: newZIndex } : el
      ),
      updatedAt: Date.now(),
    },
  })),

  duplicateElement: (id) => {
    const el = get().project.elements.find(e => e.id === id);
    if (!el) return;
    const newEl: UIElement = {
      ...el,
      id: generateId(),
      name: `${el.name} Copy`,
      position: { x: el.position.x + 20, y: el.position.y + 20 },
      zIndex: nextZIndex++,
    };
    set((s) => ({
      project: {
        ...s.project,
        elements: [...s.project.elements, newEl],
        updatedAt: Date.now(),
      },
      selectedElementIds: [newEl.id],
    }));
  },

  // Item actions
  addItem: (item) => {
    const newItem: GameItem = { id: generateId(), ...item };
    set((s) => ({
      project: { ...s.project, items: [...s.project.items, newItem], updatedAt: Date.now() },
    }));
  },

  updateItem: (id, updates) => set((s) => ({
    project: {
      ...s.project,
      items: s.project.items.map(it => it.id === id ? { ...it, ...updates } : it),
      updatedAt: Date.now(),
    },
  })),

  deleteItem: (id) => set((s) => ({
    project: {
      ...s.project,
      items: s.project.items.filter(it => it.id !== id),
      elements: s.project.elements.map(el => ({ ...el, linkedItems: el.linkedItems.filter(li => li !== id) })),
      updatedAt: Date.now(),
    },
  })),

  addItems: (items) => {
    const newItems = items.map(item => ({ id: generateId(), ...item }));
    set((s) => ({
      project: { ...s.project, items: [...s.project.items, ...newItems], updatedAt: Date.now() },
    }));
  },

  // Custom Presets
  addCustomPreset: (preset) => {
    const newPreset: CustomPreset = { id: generateId(), createdAt: Date.now(), ...preset };
    set((s) => ({
      project: { ...s.project, customPresets: [...s.project.customPresets, newPreset], updatedAt: Date.now() },
    }));
  },

  updateCustomPreset: (id, updates) => set((s) => ({
    project: {
      ...s.project,
      customPresets: s.project.customPresets.map(p => p.id === id ? { ...p, ...updates } : p),
      updatedAt: Date.now(),
    },
  })),

  deleteCustomPreset: (id) => set((s) => ({
    project: {
      ...s.project,
      customPresets: s.project.customPresets.filter(p => p.id !== id),
      updatedAt: Date.now(),
    },
  })),

  // Screens
  activeScreenIds: [],
  screenPanelOpen: false,
  toggleScreenPanel: (open) => set((s) => ({ screenPanelOpen: open ?? !s.screenPanelOpen })),

  addScreen: (screen) => {
    const newScreen: UIScreen = { id: generateId(), ...screen };
    set((s) => ({
      project: { ...s.project, screens: [...s.project.screens, newScreen], updatedAt: Date.now() },
      activeScreenIds: [...s.activeScreenIds, newScreen.id],
    }));
  },

  updateScreen: (id, updates) => set((s) => ({
    project: {
      ...s.project,
      screens: s.project.screens.map(sc => sc.id === id ? { ...sc, ...updates } : sc),
      updatedAt: Date.now(),
    },
  })),

  deleteScreen: (id) => set((s) => ({
    project: {
      ...s.project,
      screens: s.project.screens.filter(sc => sc.id !== id),
      elements: s.project.elements.map(el => ({ ...el, screenIds: el.screenIds.filter(sid => sid !== id) })),
      updatedAt: Date.now(),
    },
    activeScreenIds: s.activeScreenIds.filter(sid => sid !== id),
  })),

  toggleScreenActive: (id) => set((s) => ({
    activeScreenIds: s.activeScreenIds.includes(id)
      ? s.activeScreenIds.filter(sid => sid !== id)
      : [...s.activeScreenIds, id],
  })),

  setActiveScreenIds: (ids) => set({ activeScreenIds: ids }),

  assignElementToScreen: (elementId, screenId) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === elementId && !el.screenIds.includes(screenId)
          ? { ...el, screenIds: [...el.screenIds, screenId] }
          : el
      ),
      updatedAt: Date.now(),
    },
  })),

  unassignElementFromScreen: (elementId, screenId) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === elementId
          ? { ...el, screenIds: el.screenIds.filter(sid => sid !== screenId) }
          : el
      ),
      updatedAt: Date.now(),
    },
  })),

  // Linking
  linkItem: (elementId, itemId) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === elementId && !el.linkedItems.includes(itemId)
          ? { ...el, linkedItems: [...el.linkedItems, itemId] }
          : el
      ),
      updatedAt: Date.now(),
    },
  })),

  unlinkItem: (elementId, itemId) => set((s) => ({
    project: {
      ...s.project,
      elements: s.project.elements.map(el =>
        el.id === elementId ? { ...el, linkedItems: el.linkedItems.filter(i => i !== itemId) } : el
      ),
      updatedAt: Date.now(),
    },
  })),

  // UI state
  togglePicker: (open) => set((s) => ({ pickerOpen: open ?? !s.pickerOpen })),
  setPickerTab: (tab) => set({ pickerTab: tab }),
  toggleLayerPanel: (open) => set((s) => ({ layerPanelOpen: open ?? !s.layerPanelOpen })),
  toggleExportDialog: (open) => set((s) => ({ exportDialogOpen: open ?? !s.exportDialogOpen })),
  toggleSettings: (open) => set((s) => ({ settingsOpen: open ?? !s.settingsOpen })),
  toggleImportDialog: (open) => set((s) => ({ importDialogOpen: open ?? !s.importDialogOpen })),
  setNoteExportMode: (mode) => set({ noteExportMode: mode }),
  toggleShowCustomPresets: () => set((s) => ({ showCustomPresets: !s.showCustomPresets })),
  toggleShowDefaultComponents: () => set((s) => ({ showDefaultComponents: !s.showDefaultComponents })),

  // Canvas
  setCanvasOffset: (offset) => set({ canvasOffset: offset }),
  setCanvasZoom: (zoom) => set({ canvasZoom: Math.min(3, Math.max(0.1, zoom)) }),
  toggleSnapToGrid: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
  toggleShowGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  setGridSize: (size) => set({ gridSize: size }),
  setCanvasColor: (color) => set((s) => ({
    project: { ...s.project, canvasColor: color, updatedAt: Date.now() }
  })),

  // Rulesets
  activeRuleset: createDefaultRuleset(),
  rulesetDialogOpen: false,
  setActiveRuleset: (ruleset) => set({ activeRuleset: ruleset }),
  toggleRulesetDialog: (open) => set((s) => ({ rulesetDialogOpen: open ?? !s.rulesetDialogOpen })),
  applyRulesetToAll: (ruleset) => {
    const state = get();
    const updatedElements = state.project.elements.map(el => {
      const def = getComponentDef(el.type);
      const resolved = resolveRule(ruleset, el.type, def.category);
      return { ...el, color: resolved.color, borderRadius: resolved.borderRadius, opacity: resolved.opacity, outlineWidth: resolved.outlineWidth, outlineColor: resolved.outlineColor };
    });
    set({ activeRuleset: ruleset, project: { ...state.project, elements: updatedElements, updatedAt: Date.now() } });
  },

  // Undo/Redo
  undoStack: [],
  redoStack: [],
  pushUndo: () => {
    const { project, undoStack } = get();
    // Keep max 50 undo states
    const stack = [...undoStack, JSON.parse(JSON.stringify(project))].slice(-50);
    set({ undoStack: stack, redoStack: [] });
  },
  undo: () => {
    const { undoStack, project } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    set((s) => ({
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, JSON.parse(JSON.stringify(project))],
      project: prev,
      selectedElementIds: [],
    }));
  },
  redo: () => {
    const { redoStack, project } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    set((s) => ({
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, JSON.parse(JSON.stringify(project))],
      project: next,
      selectedElementIds: [],
    }));
  },

  // Alignment
  alignSelected: (alignment) => {
    const { selectedElementIds } = get();
    if (selectedElementIds.length < 2) return;
    set((s) => {
      const selected = s.project.elements.filter(el => selectedElementIds.includes(el.id));
      if (selected.length < 2) return s;

      const minX = Math.min(...selected.map(el => el.position.x));
      const maxX = Math.max(...selected.map(el => el.position.x + el.size.width));
      const minY = Math.min(...selected.map(el => el.position.y));
      const maxY = Math.max(...selected.map(el => el.position.y + el.size.height));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      const updates = new Map<string, { x?: number; y?: number }>();

      switch (alignment) {
        case 'left':
          selected.forEach(el => updates.set(el.id, { x: minX }));
          break;
        case 'right':
          selected.forEach(el => updates.set(el.id, { x: maxX - el.size.width }));
          break;
        case 'top':
          selected.forEach(el => updates.set(el.id, { y: minY }));
          break;
        case 'bottom':
          selected.forEach(el => updates.set(el.id, { y: maxY - el.size.height }));
          break;
        case 'centerH':
          selected.forEach(el => updates.set(el.id, { x: centerX - el.size.width / 2 }));
          break;
        case 'centerV':
          selected.forEach(el => updates.set(el.id, { y: centerY - el.size.height / 2 }));
          break;
        case 'distributeH': {
          const sorted = [...selected].sort((a, b) => a.position.x - b.position.x);
          const totalWidth = sorted.reduce((sum, el) => sum + el.size.width, 0);
          const gap = (maxX - minX - totalWidth) / (sorted.length - 1);
          let x = minX;
          sorted.forEach(el => { updates.set(el.id, { x }); x += el.size.width + gap; });
          break;
        }
        case 'distributeV': {
          const sorted = [...selected].sort((a, b) => a.position.y - b.position.y);
          const totalHeight = sorted.reduce((sum, el) => sum + el.size.height, 0);
          const gap = (maxY - minY - totalHeight) / (sorted.length - 1);
          let y = minY;
          sorted.forEach(el => { updates.set(el.id, { y }); y += el.size.height + gap; });
          break;
        }
      }

      return {
        project: {
          ...s.project,
          elements: s.project.elements.map(el => {
            const u = updates.get(el.id);
            if (!u) return el;
            return { ...el, position: { x: u.x ?? el.position.x, y: u.y ?? el.position.y } };
          }),
          updatedAt: Date.now(),
        },
      };
    });
  },

  // Clipboard — multi-element
  clipboard: [],
  copySelected: () => {
    const { selectedElementIds, project } = get();
    const els = project.elements.filter(e => selectedElementIds.includes(e.id));
    if (els.length > 0) set({ clipboard: els.map(e => ({ ...e })) });
  },
  pasteClipboard: () => {
    const { clipboard } = get();
    if (clipboard.length === 0) return;
    const newEls = clipboard.map(el => ({
      ...el,
      id: generateId(),
      position: { x: el.position.x + 30, y: el.position.y + 30 },
      zIndex: nextZIndex++,
    }));
    set((s) => ({
      project: { ...s.project, elements: [...s.project.elements, ...newEls], updatedAt: Date.now() },
      selectedElementIds: newEls.map(e => e.id),
    }));
  },
}));
