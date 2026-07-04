# Mockup Generator

Bulk mobile screenshot mockup tool. Drop your app screenshots, pick a background and phone colour, and export everything as 1920×1080 PNGs — individually or as a single ZIP.

## Setup

```bash
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser.

## Features

- **Drag & drop** — load multiple screenshots at once
- **8 background presets** — gradients (Orange, Indigo, Sky, Teal, Rose, Night) and solids (Light, Cream)
- **4 phone colours** — Black, White, Silver, Gold
- **1920 × 1080 output** — PowerPoint / Canva presentation-ready
- **ZIP export** — "Export all" bundles every mockup in one download
- **Keyboard nav** — ← → arrows to browse images

## Customising

### Add your own background
In `main.js`, add an entry to `BKGS`:
```js
{ c1: '#yourColor', c2: '#yourColor2', t: 'g', lbl: 'My BG' },  // gradient
{ c1: '#yourSolid',                    t: 's', lbl: 'My BG' },  // solid
```

### Change the phone frame size
The frame is drawn on a 1920×1080 canvas. Tweak `PH` (height) and `PW` (width) at the top of `main.js`. `PX` and `PY` are auto-centred.

### Change the output resolution
Update `CW` and `CH` at the top of `main.js`. Everything else scales automatically.

## Output

Files are named `mockup_01_yourfile.png`, `mockup_02_yourfile.png`, etc.
