// High-Resolution Procedural CanvasTexture Generator (512x512)
(function (global) {
  function makeCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 16;
    return tex;
  }

  const TextureGen = {
    createRoadTexture(act) {
      return makeCanvas(512, 512, (ctx, w, h) => {
        if (act === 1) {
          // Crisp Alpine Cobblestone & Snow Curbs
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 32) {
            const offset = (y / 32) % 2 === 0 ? 0 : 16;
            for (let x = -16; x < w; x += 32) {
              const s = 68 + Math.floor(Math.random() * 26);
              ctx.fillStyle = `rgb(${s},${s + 8},${s + 18})`;
              ctx.fillRect(x + offset + 2, y + 2, 28, 28);
              ctx.fillStyle = 'rgba(255,255,255,0.08)';
              ctx.fillRect(x + offset + 2, y + 2, 28, 4);
            }
          }
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(0, 0, 22, h);
          ctx.fillRect(w - 22, 0, 22, h);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(w / 3 - 3, 0, 6, h);
          ctx.fillRect((2 * w) / 3 - 3, 0, 6, h);
        } else if (act === 2) {
          // Grassland / Swamp / Sakura Plaza Stone
          ctx.fillStyle = '#2e253b';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 32) {
            for (let x = 0; x < w; x += 32) {
              ctx.fillStyle = (x + y) % 64 === 0 ? '#453859' : '#3a2f4b';
              ctx.fillRect(x + 1, y + 1, 30, 30);
            }
          }
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(0, 0, 18, h);
          ctx.fillRect(w - 18, 0, 18, h);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
          ctx.fillRect(w / 3 - 3, 0, 6, h);
          ctx.fillRect((2 * w) / 3 - 3, 0, 6, h);
        } else if (act === 3) {
          // Ancient Acropolis Fluted Marble & Gold Trim
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 64) {
            for (let x = 0; x < w; x += 64) {
              ctx.fillStyle = (x + y) % 128 === 0 ? '#e2e8f0' : '#cbd5e1';
              ctx.fillRect(x + 2, y + 2, 60, 60);
              ctx.strokeStyle = 'rgba(148,163,184,0.4)';
              ctx.strokeRect(x + 4, y + 4, 56, 56);
            }
          }
          ctx.fillStyle = '#d97706';
          ctx.fillRect(0, 0, 20, h);
          ctx.fillRect(w - 20, 0, 20, h);
          ctx.fillStyle = 'rgba(217, 119, 6, 0.45)';
          ctx.fillRect(w / 3 - 3, 0, 6, h);
          ctx.fillRect((2 * w) / 3 - 3, 0, 6, h);
        } else {
          // AARBEE Structures Metropolis Asphalt + Neon Engineering Stripes
          ctx.fillStyle = '#090d16';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#111827';
          ctx.fillRect(22, 0, w - 44, h);
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(0, 0, 20, h);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(w - 20, 0, 20, h);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
          for (let y = 0; y < h; y += 64) {
            ctx.fillRect(w / 3 - 3, y, 6, 36);
            ctx.fillRect((2 * w) / 3 - 3, y, 6, 36);
          }
        }
      });
    },

    createStoneBrickTexture(mainColor, mortarColor) {
      return makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = mortarColor;
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 32) {
          const off = (y / 32) % 2 === 0 ? 0 : 16;
          for (let x = -16; x < w; x += 32) {
            ctx.fillStyle = mainColor;
            ctx.fillRect(x + off + 2, y + 2, 28, 28);
          }
        }
      });
    },

    createRoofTileTexture() {
      return makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 24) {
          for (let x = 0; x < w; x += 24) {
            ctx.fillStyle = (x + y) % 48 === 0 ? '#ea580c' : '#f97316';
            ctx.fillRect(x + 1, y + 1, 22, 20);
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(x + 1, y + 1, 22, 4);
          }
        }
      });
    },

    createRadioTowerSign() {
      return makeCanvas(512, 256, (ctx, w, h) => {
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, w - 14, h - 14);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 64px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NORTH POLE FM', w / 2, h / 2 - 22);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('ON AIR • LIVE', w / 2, h / 2 + 46);
      });
    },

    createAarbbeeBannerTexture() {
      const tex = makeCanvas(512, 256, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 0, w, 24);
        ctx.fillRect(0, h - 24, w, 24);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 58px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AARBEE', w / 2, h / 2 - 14);
        ctx.fillStyle = '#0284c7';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('STRUCTURES • INNOVATIVE • RELIABLE', w / 2, h / 2 + 38);
      });

      const img = new Image();
      img.onload = () => {
        const c = tex.image;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        const aspect = img.width / img.height;
        const drawH = c.height * 0.84;
        const drawW = drawH * aspect;
        ctx.drawImage(img, (c.width - drawW) / 2, (c.height - drawH) / 2, drawW, drawH);
        tex.needsUpdate = true;
      };
      img.src = 'assets/aarbee-logo.png';
      return tex;
    },

    createBuildingGridTexture(baseColor, windowColor) {
      return makeCanvas(256, 512, (ctx, w, h) => {
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, w, h);
        for (let y = 16; y < h - 16; y += 32) {
          for (let x = 14; x < w - 14; x += 28) {
            const lit = Math.random() > 0.22;
            ctx.fillStyle = lit ? windowColor : '#0f172a';
            ctx.fillRect(x, y, 18, 22);
            if (lit) {
              ctx.fillStyle = 'rgba(255,255,255,0.28)';
              ctx.fillRect(x + 2, y + 2, 14, 4);
            }
          }
        }
      });
    }
  };

  global.TextureGen = TextureGen;
})(window);
