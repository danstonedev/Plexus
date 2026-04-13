# Brachial Plexus Puzzle

Static Vite app for a brachial plexus drag-and-drop practice game. It is designed for GitHub Pages and keeps the puzzle content in one editable data file.

## Run locally

```bash
cmd /c npm install
cmd /c npm run dev
```

## Build for GitHub Pages

```bash
cmd /c npm run build
```

The production files are written to `dist/`.

## Update the board

- Replace `public/board-template.svg` with your final board asset.
- Keep the aspect ratio the same or adjust hotspot positions in `src/puzzleData.js`.

## Update the puzzle content

Edit `src/puzzleData.js`:

- `items` controls the draggable labels.
- `hotspots` controls where each label snaps on the board.
- Coordinates are percentages so the layout scales with the image.
