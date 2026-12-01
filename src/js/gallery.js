'use strict';

function initGalleryPage() {
  // As 3 "janelas" de imagem padrão da galeria, que podem ser preenchidas com fotos ou escondidas
  const slots = [
    document.getElementById('image_1'),
    document.getElementById('image_2'),
    document.getElementById('image_3'),
  ];
  const prevButton = document.getElementById('skip-back');
  const nextButton = document.getElementById('skip-forward');
  const message = document.getElementById('gallery_message');

  if (slots.some((slot) => !slot) || !prevButton || !nextButton || !message) {
    console.warn('gallery.js: algum elemento da página não foi encontrado (confira os ids no HTML).');
    return;
  }

  let photos = [];
  let start = 0;

  function wrap(position) {
    return ((position % photos.length) + photos.length) % photos.length;
  }

  // Só rola o carrosel quando existem mais fotos do que janelas (slots) na tela
  function canScroll() {
    return photos.length > slots.length;
  }

  function render() {
    slots.forEach((img, i) => {
      // Caso tenha menos fotos do que janelas, esconde as janelas extras
      if (i >= photos.length) {
        img.classList.add('is_hidden');
        return;
      }

      const photo = photos[canScroll() ? wrap(start + i) : i];
      img.src = photo.src;
      img.alt = photo.title;
      img.classList.remove('is_hidden');
    });

    prevButton.disabled = !canScroll();
    nextButton.disabled = !canScroll();
  }

  function showEmpty(text) {
    slots.forEach((img) => img.classList.add('is_hidden'));
    prevButton.disabled = true;
    nextButton.disabled = true;
    message.textContent = text;
  }

  prevButton.addEventListener('click', () => {
    if (!canScroll()) return;
    start = wrap(start - 1);
    render();
  });

  nextButton.addEventListener('click', () => {
    if (!canScroll()) return;
    start = wrap(start + 1);
    render();
  });

  async function loadGallery() {
    try {
      const response = await fetch('/api/gallery');
      if (!response.ok) throw new Error(`Status ${response.status}`);

      const data = await response.json();
      photos = Array.isArray(data.photos) ? data.photos : [];
    } catch (err) {
      // O motivo aparece no Console do navegador (F12) para facilitar o diagnóstico
      console.error('gallery.js: falha ao carregar /api/gallery ->', err.message);
      showEmpty('Não foi possível carregar as fotos.');
      return;
    }

    if (photos.length === 0) {
      showEmpty('Nenhuma foto disponível.');
      return;
    }

    message.textContent = '';
    render();
  }

  loadGallery();
}

// Inicializa a página quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGalleryPage);
} else {
  initGalleryPage();
}