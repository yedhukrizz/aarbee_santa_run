# Asset Collection & License Register

All audio and visual assets are locally hosted under `assets/` or generated procedurally in Three.js / HTML5 Canvas / Web Audio API. No external hotlinks, paid assets, or unlicensed copyrighted music/SFX are used.

## 1. Bundled CC0 1.0 Audio & SFX Packs (`assets/packs/`)

| Asset / Pack | Original Source | Author | License | Local Path (`assets/packs/...`) | Usage in Game |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Music Jingles** (`jingles_NES03.ogg`, `jingles_NES06.ogg`, `jingles_NES10.ogg`, `jingles_NES13.ogg`) | https://kenney.nl/assets/music-jingles | Kenney | CC0 1.0 Universal | `kenney-music-jingles/` | Act transitions, victory fanfare, poster unlock, and celebration jingles |
| **SFX: The Ultimate 2017 8-bit Mini Pack** (`Jump__001.ogg`, `Pickup__004.ogg`, `Powerup__002.ogg`, `Ouch__002.ogg`, `Menu__001.ogg`) | https://opengameart.org/content/sfx-the-ultimate-2017-8-bit-mini-pack | phoenix1291 | CC0 1.0 Universal | `oga-8bit-sfx/` | Jump, gift/collectible pickup, power-up/nitro, damage/wrong-answer hit, UI click SFX |
| **Cheerful Christmas Time** (`christmass_0.mp3`) | https://opengameart.org/content/cheerful-christmas-time | Tarush Singhal | CC0 1.0 Universal | `oga-christmas-music/` | Background music for Acts II & III |
| **Jingle Bells** (`JingleBells_0.mp3`) | https://opengameart.org/content/jingle-bells | ChristmasSongs | CC0 1.0 Universal | `oga-christmas-music/` | Background music for Acts I & IV |

## 2. Bundled Libraries & Original Procedural Systems

| Component | Author / Source | License | Local Path | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Three.js (r128)** | Three.js Authors (https://threejs.org/) | MIT License | `vendor/three.min.js` | Core WebGL 3D renderer and scene graph |
| **Hybrid Audio Engine** | Project Contributors | MIT License | `js/audio.js` | Decodes CC0 OGG/MP3 packs via Web Audio API with procedural chiptune/SFX fallback |
| **3D Entities, Textures & Post-FX** | Project Contributors | MIT License | `js/entities.js`, `js/textures.js`, `js/postprocess.js` | Procedural 3D models, 512×512 CanvasTextures, and Bokeh DoF / Bloom / SSAO / God Rays shader |
| **Campaign API & Leaderboard** | Project Contributors | MIT License | `js/campaign.js`, `js/leaderboard.js`, `leaderboard.html` | Google Apps Script run submission and secret encrypted leaderboard gate |
