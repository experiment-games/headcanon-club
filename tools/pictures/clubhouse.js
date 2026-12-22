// The whole clubhouse on its own, like the pictures of the places on the website.

/** @type {import('../picture.js').Scene} */
export default {
  room: { trim: true },
  async run(debug) {
    debug.zoom(1);
    debug.stay();
    debug.put('player', 5, 7, 3);
    debug.sit('Mika', 'sofa');
    debug.gesture('player', 'wave');
    debug.step(0.4);
  },
};
