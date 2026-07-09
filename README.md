# UIForge

A visual, drag-and-drop editor for designing **game UIs** — lay out screens on a
canvas, then export clean UI code for the engine you actually use: **Unity
(uGUI + UI Toolkit), Godot, React, or JSON**. Design once, ship to any engine.

## Why I built this

I made this while working on the actual game of Bibliarch — specifically the
lot-builder UI. Claude Code would NOT listen to me about where I wanted the UI
panels, even as I described exactly what I wanted and showed reference pictures.
In my frustration, I took a break to build something that would let me create the
UI myself: UIForge. I used it to place panels and buttons exactly where I wanted
them, with notes attached for the AI once exported, to make them match the game's
style. This ended up being a big help for the lot-builder UI and finally got
Claude Code to understand my vision.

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
