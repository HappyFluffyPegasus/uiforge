import { UIForgeProject } from '@/stores/uiforge-store';
import { NoteExportMode } from '@/stores/uiforge-store';

export function generateJSON(project: UIForgeProject, noteMode: NoteExportMode): string {
  const spec = {
    name: project.name,
    canvasSize: project.canvasSize,
    elements: project.elements.map(el => ({
      id: el.id,
      type: el.type,
      name: el.name,
      position: el.position,
      size: el.size,
      parentId: el.parentId,
      properties: el.properties,
      linkedItems: el.linkedItems.map(itemId => {
        const item = project.items.find(i => i.id === itemId);
        return item ? { id: item.id, name: item.name, description: item.description } : null;
      }).filter(Boolean),
      ...(noteMode !== 'internal' && el.aiNote ? { aiNote: el.aiNote } : {}),
    })),
    items: project.items.map(item => ({
      id: item.id,
      name: item.name,
      description: item.description,
    })),
  };
  return JSON.stringify(spec, null, 2);
}
