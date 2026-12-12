# Mosquito Night

A browser game: drag back from the bed to aim, release to zap the mosquito.
Keyboard: arrow keys to aim, Space to shoot, P to pause.

## Files
- `index.html`: page and menus
- `style.css`: layout and buttons
- `game.js`: game logic, drawing and sound
- `assets/sound.mp3`: sound clips
- `assets/head.png`: the sleeper's face (replace it to change the face)

## Run on your computer
    python -m http.server 8000
Then open http://localhost:8000. Opening index.html by double-clicking will not load the sound.

## Deploy on Vercel
Import the GitHub repository, set Framework Preset to "Other", leave the build settings empty, and deploy.
