/**
 * main.js
 * Entry point: initializes canvas and boots the game loop.
 */

(() => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Canvas element #game-canvas not found.');
  }

  const renderer = new Renderer(canvas);
  const game = new Game(renderer);

  window.addEventListener('resize', () => renderer.resize());
  game.start();
})();
