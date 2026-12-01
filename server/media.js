'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MUSIC_DIR = path.join(ROOT, 'assets', 'music');
const GALLERY_DIR = path.join(ROOT, 'assets', 'gallery');

const AUDIO_EXTENSIONS = new Set(['.mp3', '.mpeg', '.wav', '.ogg', '.m4a']);
const COVER_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

// Capa padrão usada quando a música não tem uma capa própria
const DEFAULT_COVER = '/assets/images/CapaMusicas.jpeg';

// "01 - Nome_da_musica.mp3" - "Nome da musica"
function titleFromFileName(fileName) {
  const base = path.parse(fileName).name;
  const title = base
    .replace(/^\d+\s*[-_.)]\s*/, '')
    .replace(/_+/g, ' ')
    .trim();
  return title || base;
}

function toUrl(...segments) {
  return '/' + segments.map(encodeURIComponent).join('/');
}

//Lista as músicas de assets/music em ordem alfabética (numeração respeitada)
async function listMusics() {
  let entries;
  try {
    entries = await fs.readdir(MUSIC_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }

  const files = entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name);

  // nome em minúsculas - nome real
  const covers = new Map(
    files
      .filter((name) => COVER_EXTENSIONS.includes(path.extname(name).toLowerCase()))
      .map((name) => [name.toLowerCase(), name])
  );

  return files
    .filter((name) => AUDIO_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' }))
    .map((fileName) => {
      const baseName = path.parse(fileName).name.toLowerCase();

      let cover = DEFAULT_COVER;
      for (const ext of COVER_EXTENSIONS) {
        const found = covers.get(baseName + ext);
        if (found) {
          cover = toUrl('assets', 'music', found);
          break;
        }
      }

      return {
        title: titleFromFileName(fileName),
        src: toUrl('assets', 'music', fileName),
        cover,
      };
    });
}

//Lista das fotos de assets/gallery em ordem alfabética (numeração respeitada).
async function listGallery() {
  let entries;
  try {
    entries = await fs.readdir(GALLERY_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }

  return entries
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .filter((name) => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true, sensitivity: 'base' }))
    .map((fileName) => ({
      title: titleFromFileName(fileName),
      src: toUrl('assets', 'gallery', fileName),
    }));
}

module.exports = { listMusics, listGallery };
