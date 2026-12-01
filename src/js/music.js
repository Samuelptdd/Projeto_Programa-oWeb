'use strict';

function initMusicPage() {
  const prevCover = document.getElementById('music_1_art');
  const currentCover = document.getElementById('music_2_art');
  const nextCover = document.getElementById('music_3_art');
  const prevButton = document.getElementById('skip_back_button');
  const nextButton = document.getElementById('skip_forward_button');
  const player = document.getElementById('audio-player');
  const title = document.getElementById('music_title');

  if (!prevCover || !currentCover || !nextCover || !prevButton || !nextButton || !player || !title) {
    console.warn('music.js: algum elemento da página não foi encontrado (confira os ids no HTML).');
    return;
  }

  let tracks = [];
  let index = 0;

  //  UTILITARIOS

  function wrap(position) {
    return ((position % tracks.length) + tracks.length) % tracks.length;
  }

  function setCover(img, track) {
    img.src = track.cover;
    img.alt = `Capa de ${track.title}`;
  }

  // Atualiza capas, título e botões de acordo com a música atual
  function render() {
    const current = tracks[index];
    setCover(currentCover, current);
    setCover(prevCover, tracks[wrap(index - 1)]);
    setCover(nextCover, tracks[wrap(index + 1)]);
    title.textContent = current.title;

    // Com somente uma musica, não existem músicas anteriores ou posteriores, então esconde as capas laterais e desabilita os botões
    const hasOthers = tracks.length > 1;
    prevCover.classList.toggle('is_hidden', !hasOthers);
    nextCover.classList.toggle('is_hidden', !hasOthers);
    prevButton.disabled = !hasOthers;
    nextButton.disabled = !hasOthers;
  }

  function loadTrack(position, autoplay) {
    index = wrap(position);
    player.src = tracks[index].src;
    render();

    if (autoplay) {
      // O navegador pode bloquear a reprodução automática, nesse caso o usuário aperta play
      player.play().catch(() => {});
    }
  }

  function isPlaying() {
    return !player.paused && !player.ended;
  }

  function showEmpty(text) {
    title.textContent = text;
    prevCover.classList.add('is_hidden');
    nextCover.classList.add('is_hidden');
    currentCover.classList.add('is_hidden');
    prevButton.disabled = true;
    nextButton.disabled = true;
  }

  // EVENTOS

  // Troca de música mantendo o estado de reprodução
  prevButton.addEventListener('click', () => {
    if (tracks.length > 1) loadTrack(index - 1, isPlaying());
  });

  nextButton.addEventListener('click', () => {
    if (tracks.length > 1) loadTrack(index + 1, isPlaying());
  });

  // Clicar nas capas laterais também troca de música
  prevCover.addEventListener('click', () => {
    if (tracks.length > 1) loadTrack(index - 1, isPlaying());
  });

  nextCover.addEventListener('click', () => {
    if (tracks.length > 1) loadTrack(index + 1, isPlaying());
  });

  // Ao terminar, passa sozinho para a próxima músicada playlist
  player.addEventListener('ended', () => {
    if (tracks.length > 1) loadTrack(index + 1, true);
  });

  // CARREGAMENTO DA PLAYLIST

  async function loadPlaylist() {
    try {
      const response = await fetch('/api/musics');
      if (!response.ok) throw new Error(`Status ${response.status}`);

      const data = await response.json();
      tracks = Array.isArray(data.musics) ? data.musics : [];
    } catch {
      showEmpty('Não foi possível carregar as músicas.');
      return;
    }

    if (tracks.length === 0) {
      showEmpty('Nenhuma música disponível.');
      return;
    }

    loadTrack(0, false);
  }

  loadPlaylist();
}

// Inicializa a página quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMusicPage);
} else {
  initMusicPage();
}
