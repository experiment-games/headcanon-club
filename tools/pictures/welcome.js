// The player arrives at the fountain, and Poppy says hello: the whole window, with the menus.

/** @type {import('../picture.js').Scene} */
export default {
  async run(debug) {
    await debug.go('grounds');
    debug.quiet();
    debug.stay();
    debug.put('player', 20, 43, 6);
    debug.put('Poppy', 20, 41, 2);
    debug.gesture('Poppy', 'wave');
    debug.say('Poppy', 'Hi Sam! Welcome to the club!');
    debug.step(0.5);
  },
};
