# UIForge

A visual, drag-and-drop editor for designing **game UIs** — lay out screens on a
canvas, then export clean UI code for the engine you actually use: **Unity
(uGUI + UI Toolkit), Godot, React, or JSON**. Design once, ship to any engine.

<!-- STELLA: your personal intro goes at the top here — why you built it, when,
     what inspired it. Send me your words and I'll drop them in above this line. -->

## What it does

- **Drag-and-drop canvas** — place, move, and resize UI elements with snap-to-grid,
  alignment guides, and keyboard nudging.
- **Multi-engine code export** — generate UI code for **Unity uGUI**, **Unity UI
  Toolkit**, **Godot**, **React**, or raw **JSON** from the same design.
- **Component library** — a picker of reusable UI components to build from.
- **Layers panel** — manage stacking order and structure like a design tool.
- **Screens** — organize a project into multiple UI screens.
- **Rulesets** — define layout/style rules that apply across the design.
- **Undo / redo** — full history while you work.

## Built with

- **Next.js** + **React** + **TypeScript**
- **@dnd-kit** for drag-and-drop interactions
- **Zustand** for editor state
- **Tailwind CSS** for styling

## Project structure

```
src/
  components/
    canvas/    the design surface
    picker/    component library
    layers/    layers panel
    screens/   multi-screen management
    ruleset/   layout/style rules
    export/    per-engine code generators
    popover/   ui/  shared interface pieces
  lib/         shared helpers
  stores/      Zustand state
```

## Running it locally

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build && npm run start
```

## License

[MIT](./LICENSE) © 2026 Stella Cole
