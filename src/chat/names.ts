import { pickRandom } from '../random';

// A name is two picked words, because a typed name could be used to share contact details.
// See "Adding names" in CONVENTIONS.md for what can be in these lists.

const FIRST_NAMES_TEXT = `
  Adventurous Amazing Artistic Bold Brave Breezy Bright Bubbly Calm Cheerful Clever Cloudy
  Colourful Cosmic Cosy Crafty Creative Crimson Curious Dancing Dapper Daring Dazzling Dizzy Eager
  Electric Emerald Epic Fantastic Fearless Fizzy Floating Flying Frosty Funky Fuzzy Galactic
  Gentle Giggling Gleaming Glittery Glowing Groovy Happy Heroic Humming Incredible Indigo
  Inventive Invisible Jazzy Jolly Joyful Juggling Jumping Leafy Lively Lucky Lunar Mellow Merry
  Mighty Minty Misty Mossy Musical Nifty Nimble Orbiting Patient Peppy Pixelated Playful Plucky
  Polite Purple Quiet Quirky Rapid Shiny Silly Singing Skating Sleepy Snazzy Snowy Solar Sparkly
  Speckled Speedy Splendid Spotted Starry Stellar Striped Sunny Super Surfing Swift Thoughtful
  Tropical Tumbling Turbo Turquoise Twinkling Twirling Wacky Wandering Whimsical Whistling Wise
  Witty Zany Zesty Zippy
`;

const LAST_NAMES_TEXT = `
  Acorn Acrobat Aladdin Alpaca Antelope Armadillo Astronaut Avocado Axolotl Badger Biscuit Bison
  Bumblebee Butterfly Cactus Capybara Chameleon Cheetah Chinchilla Chipmunk Cinderella Clover
  Comet Detective Dinosaur Dolphin Dormouse Dragon Dragonfly Drummer Eagle Elephant Explorer
  Falcon Ferret Firefly Flamingo Fox Galaxy Gecko Genie Giraffe Goalkeeper Grasshopper Griffin
  Hamster Hedgehog Hercules Heron Hummingbird Iguana Inventor Jellyfish Jester Joker Juggler
  Kangaroo Kingfisher Knight Koala Kraken Ladybird Lemur Leopard Lion Llama Lobster Lynx Magician
  Manatee Meerkat Merlin Meteor Moose Narwhal Ninja Octopus Orca Ostrich Otter Owl Panda Parrot
  Pegasus Pelican Penguin Phoenix Pinocchio Pirate Planet Platypus Popcorn Porcupine Pretzel
  Puffin Pumpkin Quokka Rabbit Raccoon Rainbow Rapunzel Reindeer Robot Rocket Salamander Seahorse
  Sherlock Skater Sloth Sphinx Squirrel Stingray Striker Sunflower Surfer Swan Tapir Teapot Tiger
  Toucan Triceratops Turtle Unicorn Viking Volcano Waffle Wallaby Walrus Wizard Wolf Wombat Yeti
  Zebra
`;

export const FIRST_NAMES = FIRST_NAMES_TEXT.trim().split(/\s+/);
export const LAST_NAMES = LAST_NAMES_TEXT.trim().split(/\s+/);

export function createRandomName(): string {
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
}

export function isValidName(name: unknown): boolean {
  const [firstName, lastName, ...otherWords] = String(name).split(' ');

  return FIRST_NAMES.includes(firstName) && LAST_NAMES.includes(lastName) && otherWords.length === 0;
}
