import type { BotLineKind } from './botLines';

/** Someone who answers instead of the nearest guest, when they are in the room. */
export interface Listener {
  name: string;
  reply: BotLineKind;
}

export interface PhraseEntry {
  /** The key of its text, and of other words that should find it. */
  id: string;
  /** What guests answer with, if that is not the usual for its topic or for a question. */
  reply?: BotLineKind;
  /** Who it is for, if that is not the usual for its topic. */
  listener?: Listener;
}

/** A group of phrases. Its key is also that of its title in the files of the languages. */
export interface Topic {
  /** What guests answer with to everything in it that is not a question. */
  reply?: BotLineKind;
  listener?: Listener;
  phrases: PhraseEntry[];
}

/** Everything a player can say, with the texts in the files of the languages. See "Phrases" in DESIGN.md before adding to it. */
export const TOPICS: Record<string, Topic> = {
  hello: {
    reply: 'greeting',
    phrases: [
      { id: 'hi' },
      { id: 'hi_all' },
      { id: 'hey' },
      { id: 'morning' },
      { id: 'evening' },
      { id: 'welcome' },
      { id: 'welcome_back' },
      { id: 'meet' },
      { id: 'see_again' },
      { id: 'how_are', reply: 'wellbeing' },
      { id: 'how_day', reply: 'wellbeing' },
      { id: 'im_great' },
      { id: 'tired', reply: 'rest' },
      { id: 'new_here' },
      { id: 'you_new' },
    ],
  },

  bye: {
    reply: 'goodbye',
    phrases: [
      { id: 'bye' },
      { id: 'see_you' },
      { id: 'night' },
      { id: 'brb' },
      { id: 'back', reply: 'greeting' },
      { id: 'go' },
      { id: 'had_fun' },
      { id: 'break' },
      { id: 'care' },
    ],
  },

  reply: {
    phrases: [
      { id: 'yes' },
      { id: 'no', reply: 'boundary' },
      { id: 'no_thanks', reply: 'boundary' },
      { id: 'maybe' },
      { id: 'okay' },
      { id: 'sure' },
      { id: 'of_course' },
      { id: 'dont_know', reply: 'comfort' },
      { id: 'not_sure', reply: 'comfort' },
      { id: 'me_too' },
      { id: 'agree' },
      { id: 'good_idea' },
      { id: 'not_now', reply: 'boundary' },
      { id: 'think_so' },
      { id: 'dont_think' },
      { id: 'really' },
      { id: 'confused', reply: 'comfort' },
      { id: 'rephrase', reply: 'comfort' },
    ],
  },

  kind: {
    phrases: [
      { id: 'thanks', reply: 'thanks' },
      { id: 'youre_welcome' },
      { id: 'no_problem' },
      { id: 'sorry', reply: 'comfort' },
      { id: 'its_okay' },
      { id: 'yes_please' },
      { id: 'well_done', reply: 'compliment' },
      { id: 'team_job', reply: 'compliment' },
      { id: 'doing_great', reply: 'compliment' },
      { id: 'you_can', reply: 'compliment' },
      { id: 'good_luck', reply: 'compliment' },
      { id: 'take_time' },
      { id: 'stop', reply: 'boundary' },
      { id: 'dislike', reply: 'boundary' },
      { id: 'be_kind', reply: 'boundary' },
      { id: 'space', reply: 'boundary' },
      { id: 'help_me', reply: 'help' },
      { id: 'can_help', reply: 'compliment' },
      { id: 'happy' },
      { id: 'excited' },
    ],
  },

  fun: {
    reply: 'laugh',
    phrases: [
      { id: 'haha' },
      { id: 'so_funny' },
      { id: 'wow', reply: 'admiration' },
      { id: 'oops', reply: 'comfort' },
      { id: 'yay', reply: 'admiration' },
      { id: 'cool', reply: 'admiration' },
      { id: 'surprise', reply: 'admiration' },
      { id: 'three_fish' },
      { id: 'robot', reply: 'pretending' },
      { id: 'sofa_did_it' },
      { id: 'lamp_knows' },
      { id: 'potato' },
      { id: 'entrance' },
    ],
  },

  dance: {
    phrases: [
      { id: 'want_dance', reply: 'invitation' },
      { id: 'dance_party', reply: 'invitation' },
      { id: 'love_song', reply: 'liking' },
      { id: 'not_my_song' },
      { id: 'play_music', reply: 'request' },
      { id: 'start_jukebox' },
      { id: 'one_more' },
      { id: 'moves', reply: 'compliment' },
      { id: 'cant_dance', reply: 'comfort' },
      { id: 'to_floor' },
      { id: 'everybody' },
      { id: 'feet', reply: 'rest' },
      { id: 'copy' },
      { id: 'what_next', reply: 'choice' },
      { id: 'try_steps', reply: 'invitation' },
      { id: 'watch_lights' },
      { id: 'know_steps' },
      { id: 'forgot_steps', reply: 'comfort' },
    ],
  },

  room: {
    phrases: [
      { id: 'love_room', reply: 'liking' },
      { id: 'your_room' },
      { id: 'who_built', reply: 'wondering' },
      { id: 'i_built', reply: 'success' },
      { id: 'named_room' },
      { id: 'name_for_room', reply: 'choice' },
      { id: 'look' },
      { id: 'plants', reply: 'admiration' },
      { id: 'cosy', reply: 'admiration' },
      { id: 'comfy_sofa', reply: 'admiration' },
      { id: 'rug', reply: 'liking' },
      { id: 'light', reply: 'admiration' },
      { id: 'lamp', reply: 'request' },
      { id: 'dark' },
      { id: 'fish_hello' },
      { id: 'look_fish', reply: 'admiration' },
      { id: 'move' },
      { id: 'put_here' },
      { id: 'more_plants' },
      {
        id: 'redecorate',
        reply: 'invitation',
      },
      { id: 'colours', reply: 'liking' },
      { id: 'try_build' },
      { id: 'seat_free', reply: 'seat' },
      { id: 'have_seat' },
      { id: 'beanbag', reply: 'admiration' },
      { id: 'fireplace', reply: 'liking' },
      { id: 'love_steps', reply: 'liking' },
      { id: 'great_stage' },
    ],
  },

  places: {
    phrases: [
      { id: 'look_around', reply: 'trip' },
      { id: 'go_grounds', reply: 'trip' },
      { id: 'go_clubhouse', reply: 'trip' },
      { id: 'go_greenhouse', reply: 'trip' },
      { id: 'go_gym', reply: 'trip' },
      { id: 'go_shelter', reply: 'trip' },
      { id: 'go_castle', reply: 'trip' },
      { id: 'go_hall', reply: 'trip' },
      { id: 'go_robes', reply: 'trip' },
      { id: 'go_nursery', reply: 'trip' },
      {
        id: 'go_wand_shop',
        reply: 'trip',
      },
      { id: 'go_sports', reply: 'trip' },
      { id: 'go_cove', reply: 'trip' },
      { id: 'go_lake', reply: 'trip' },
      { id: 'love_beach', reply: 'liking' },
      { id: 'what_there', reply: 'wondering' },
      { id: 'how_there', reply: 'route' },
      { id: 'on_map' },
      { id: 'castle_steps' },
      { id: 'teleporter' },
      {
        id: 'how_teleporter',
        reply: 'wondering',
      },
      {
        id: 'love_teleporter',
        reply: 'liking',
      },
      { id: 'blue_booth', reply: 'liking' },
      { id: 'glass_tube' },
      { id: 'fountain', reply: 'liking' },
      { id: 'lake', reply: 'admiration' },
      { id: 'woods', reply: 'liking' },
      { id: 'snow', reply: 'admiration' },
      { id: 'snow_pretty', reply: 'admiration' },
    ],
  },

  play: {
    phrases: [
      { id: 'want_play', reply: 'invitation' },
      { id: 'lets_play', reply: 'invitation' },
      { id: 'hide_seek', reply: 'invitation' },
      { id: 'hide' },
      { id: 'count' },
      { id: 'found' },
      { id: 'my_turn' },
      { id: 'your_turn' },
      { id: 'you_ready' },
      { id: 'im_ready' },
      { id: 'wait' },
      { id: 'ready_go' },
      { id: 'how_play', reply: 'wondering' },
      { id: 'build_together', reply: 'invitation' },
      { id: 'work_together', reply: 'invitation' },
      { id: 'teams', reply: 'invitation' },
      { id: 'guess' },
    ],
  },

  goodGame: {
    phrases: [
      { id: 'good_game' },
      { id: 'again', reply: 'invitation' },
      { id: 'i_won', reply: 'success' },
      { id: 'you_won' },
      { id: 'i_lost', reply: 'comfort' },
      { id: 'close_one' },
      { id: 'good_try', reply: 'compliment' },
      { id: 'try_again' },
      { id: 'i_missed', reply: 'comfort' },
      { id: 'tricky', reply: 'comfort' },
      { id: 'practise', reply: 'comfort' },
      { id: 'better', reply: 'success' },
      { id: 'pick_level' },
      {
        id: 'other_level',
        reply: 'invitation',
      },
      { id: 'hardest_level', reply: 'invitation' },
      { id: 'use_help' },
    ],
  },

  sport: {
    phrases: [
      { id: 'basketball', reply: 'invitation' },
      {
        id: 'table_football',
        reply: 'invitation',
      },
      {
        id: 'hurdles',
        reply: 'invitation',
      },
      {
        id: 'raft_race',
        reply: 'invitation',
      },
      { id: 'great_steering', reply: 'compliment' },
      { id: 'mind_rocks' },
      { id: 'nice_shot', reply: 'compliment' },
      { id: 'in_hoop', reply: 'success' },
      { id: 'what_goal' },
      { id: 'nice_save', reply: 'compliment' },
      { id: 'great_jump', reply: 'compliment' },
      { id: 'on_green' },
      { id: 'go_go' },
      { id: 'cheering' },
      { id: 'one_more_race' },
    ],
  },

  fishing: {
    phrases: [
      { id: 'go_fishing', reply: 'invitation' },
      { id: 'love_fishing', reply: 'liking' },
      { id: 'fish_biting' },
      { id: 'caught_fish', reply: 'success' },
      { id: 'pretty_fish', reply: 'admiration' },
      { id: 'fish_escaped', reply: 'comfort' },
      { id: 'bye_fish' },
      { id: 'fish_quiet' },
    ],
  },

  arcade: {
    phrases: [
      { id: 'arcade_free' },
      { id: 'try_arcade' },
      { id: 'space_visitors', reply: 'invitation' },
      { id: 'visitors_coming' },
      { id: 'visitors_bye' },
      { id: 'many_stars' },
      { id: 'one_more_game' },
    ],
  },

  animals: {
    phrases: [
      {
        id: 'help_animals',
        reply: 'invitation',
      },
      {
        id: 'cute_animals',
        reply: 'admiration',
      },
      { id: 'fluffy_rabbit', reply: 'admiration' },
      { id: 'hopping_rabbit' },
      { id: 'sleepy_cat' },
      { id: 'playful_dog' },
      { id: 'get_pet_food' },
      { id: 'get_brush' },
      { id: 'get_toy' },
      { id: 'happy_animal', reply: 'admiration' },
      {
        id: 'favourite_animal',
        reply: 'choice',
      },
      { id: 'like_cats', reply: 'liking' },
      { id: 'like_dogs', reply: 'liking' },
      { id: 'like_rabbits', reply: 'liking' },
    ],
  },

  dragons: {
    phrases: [
      { id: 'love_dragons', reply: 'liking' },
      {
        id: 'help_dragons',
        reply: 'invitation',
      },
      { id: 'dragon_hiccups' },
      { id: 'big_dragon' },
      { id: 'dragon_wings', reply: 'admiration' },
      { id: 'dragon_egg' },
      { id: 'get_cocoa' },
      { id: 'get_blanket' },
      { id: 'get_polish' },
      { id: 'shiny_scales', reply: 'admiration' },
    ],
  },

  garden: {
    phrases: [
      {
        id: 'help_plants',
        reply: 'invitation',
      },
      { id: 'needs_water' },
      { id: 'needs_compost' },
      { id: 'get_water' },
      { id: 'get_seeds' },
      { id: 'get_compost' },
      { id: 'growing' },
      { id: 'in_bloom', reply: 'admiration' },
      { id: 'pretty_flowers', reply: 'admiration' },
      { id: 'glass_walls', reply: 'liking' },
      {
        id: 'pretty_clouds',
        reply: 'admiration',
      },
      { id: 'love_garden', reply: 'liking' },
    ],
  },

  cafe: {
    phrases: [
      { id: 'coffee', reply: 'order' },
      { id: 'lemonade', reply: 'order' },
      { id: 'cocoa', reply: 'order' },
      { id: 'tea', reply: 'order' },
      { id: 'cake', reply: 'order' },
      { id: 'sandwich', reply: 'order' },
      {
        id: 'juice',
        reply: 'order',
      },
      { id: 'juice_mix' },
      {
        id: 'work_juice',
        reply: 'invitation',
      },
      { id: 'cafe_open' },
      { id: 'recommend', reply: 'choice' },
      { id: 'looks_tasty' },
      { id: 'delicious' },
      { id: 'thirsty' },
      { id: 'hungry' },
      { id: 'busy' },
      { id: 'have_customer' },
      { id: 'customer_left', reply: 'comfort' },
      {
        id: 'next_customer',
        reply: 'invitation',
      },
      { id: 'love_cafe', reply: 'admiration' },
      { id: 'thanks_bram', listener: { name: 'Bram', reply: 'thanks' } },
      { id: 'coming_up' },
      { id: 'enjoy' },
      { id: 'get_you' },
      { id: 'sold_out' },
      { id: 'work_cafe', reply: 'invitation' },
    ],
  },

  books: {
    phrases: [
      { id: 'book_please', reply: 'order' },
      { id: 'comic_please', reply: 'order' },
      { id: 'love_books', reply: 'liking' },
      { id: 'love_comics', reply: 'liking' },
      { id: 'good_book' },
      { id: 'funny_comic' },
      { id: 'which_book', reply: 'choice' },
      { id: 'here_book' },
      { id: 'work_bookshop', reply: 'invitation' },
    ],
  },

  style: {
    phrases: [
      { id: 'outfit', reply: 'compliment' },
      { id: 'hair', reply: 'compliment' },
      { id: 'haircut', reply: 'compliment' },
      { id: 'hat', reply: 'compliment' },
      { id: 'my_look', reply: 'opinion' },
      { id: 'new_look' },
      { id: 'name', reply: 'compliment' },
      { id: 'my_name' },
      { id: 'like_my_name', reply: 'opinion' },
      { id: 'shoes', reply: 'compliment' },
      { id: 'jumper', reply: 'compliment' },
      { id: 'glasses', reply: 'compliment' },
      { id: 'wings', reply: 'compliment' },
      { id: 'cape', reply: 'compliment' },
      { id: 'robe', reply: 'compliment' },
      { id: 'backpack', reply: 'compliment' },
      { id: 'dinosaur', reply: 'pretending' },
      { id: 'wizard', reply: 'pretending' },
      { id: 'astronaut', reply: 'pretending' },
      { id: 'match' },
      { id: 'that_colour', reply: 'compliment' },
    ],
  },

  treasure: {
    phrases: [
      {
        id: 'treasure_hunt',
        reply: 'invitation',
      },
      { id: 'treasure_x' },
      { id: 'treasure_found', reply: 'success' },
      {
        id: 'treasure_place',
        reply: 'wondering',
      },
      { id: 'treasure_know' },
      { id: 'treasure_warm' },
      { id: 'treasure_wiggle' },
      { id: 'treasure_empty' },
      {
        id: 'treasure_shovels',
      },
      { id: 'i_pirate', reply: 'pretending' },
      { id: 'arr', reply: 'pretending' },
      { id: 'two_patches' },
      {
        id: 'cove_pretty',
        reply: 'admiration',
      },
      {
        id: 'rowing_boat',
        reply: 'liking',
      },
      {
        id: 'pirate_ship',
        reply: 'admiration',
      },
      { id: 'tiny_crab', reply: 'admiration' },
      { id: 'parrot' },
      { id: 'parrot_says' },
      {
        id: 'help_turtles',
        reply: 'invitation',
      },
      {
        id: 'cute_turtles',
        reply: 'admiration',
      },
      { id: 'turtle_row', reply: 'admiration' },
      { id: 'campfire', reply: 'liking' },
      { id: 'ahoy', reply: 'greeting' },
    ],
  },

  nightCity: {
    phrases: [
      {
        id: 'go_night_city',
        reply: 'trip',
      },
      { id: 'take_monorail', reply: 'trip' },
      { id: 'neon_lights', reply: 'liking' },
      {
        id: 'city_view',
        reply: 'admiration',
      },
      {
        id: 'giant_skate',
        reply: 'admiration',
      },
      { id: 'drum_house' },
      { id: 'giant_bowl' },
      {
        id: 'go_skating',
        reply: 'invitation',
      },
      { id: 'skates_rack' },
      { id: 'nice_trick', reply: 'compliment' },
      {
        id: 'skate_rail',
        reply: 'success',
      },
      {
        id: 'skate_roofs',
        reply: 'invitation',
      },
      { id: 'skate_row', reply: 'success' },
      {
        id: 'skate_fell',
        reply: 'comfort',
      },
      {
        id: 'solve_case',
        reply: 'invitation',
      },
      { id: 'clue_wrong' },
      { id: 'clue_hat' },
      { id: 'case_done', reply: 'success' },
      { id: 'want_noodles' },
      { id: 'make_noodles' },
      {
        id: 'red_or_green',
        reply: 'choice',
      },
      {
        id: 'extra_egg',
        reply: 'order',
      },
      {
        id: 'noodles_yum',
        reply: 'admiration',
      },
      { id: 'gloop_tunnels', reply: 'invitation' },
      { id: 'how_feed_blobs', reply: 'wondering' },
      { id: 'blob_hungry' },
      { id: 'blob_lands' },
      { id: 'all_fed', reply: 'success' },
      { id: 'blob_bumped', reply: 'comfort' },
      { id: 'ladder_open', reply: 'admiration' },
      { id: 'blobs_wobble', reply: 'admiration' },
      { id: 'collecting_lost_things' },
      { id: 'new_from_tunnels', reply: 'success' },
      { id: 'rain_boots', reply: 'compliment' },
      { id: 'blob_backpack', reply: 'compliment' },
      { id: 'rain_outfit', reply: 'compliment' },
      { id: 'make_song', reply: 'invitation' },
      { id: 'my_song', reply: 'success' },
      { id: 'love_beat', reply: 'admiration' },
      {
        id: 'cool_jacket',
        reply: 'compliment',
      },
      {
        id: 'get_jacket',
        reply: 'collected',
      },
    ],
  },

  inventors: {
    phrases: [
      {
        id: 'go_yard',
        reply: 'trip',
      },
      { id: 'go_workshop', reply: 'trip' },
      {
        id: 'go_kennel',
        reply: 'trip',
      },
      { id: 'take_crane' },
      { id: 'wire_where' },
      {
        id: 'my_machine',
        reply: 'success',
      },
      {
        id: 'how_machine',
        reply: 'wondering',
      },
      { id: 'pull_lever' },
      {
        id: 'what_happens',
        reply: 'wondering',
      },
      { id: 'spark_goes' },
      { id: 'this_wire', reply: 'wondering' },
      { id: 'step_plate' },
      { id: 'chimes_song' },
      { id: 'bubbles', reply: 'admiration' },
      { id: 'secret_shelf' },
      { id: 'toy_train', reply: 'liking' },
      {
        id: 'fix_machine',
        reply: 'invitation',
      },
      {
        id: 'which_part',
        reply: 'wondering',
      },
      {
        id: 'it_works',
        reply: 'success',
      },
      { id: 'machine_puff', reply: 'comfort' },
      {
        id: 'stack_crates',
        reply: 'invitation',
      },
      { id: 'crates_high' },
      { id: 'crate_fell', reply: 'comfort' },
      {
        id: 'repair_shop',
        reply: 'invitation',
      },
      { id: 'cog_please', reply: 'order' },
      { id: 'bulb_please', reply: 'order' },
      { id: 'spring_please', reply: 'order' },
      {
        id: 'help_robots',
        reply: 'invitation',
      },
      { id: 'cute_robots', reply: 'admiration' },
      {
        id: 'scrapyard_maze',
        reply: 'invitation',
      },
      { id: 'maze_changes', reply: 'admiration' },
      { id: 'swirl_gate_open', reply: 'admiration' },
      { id: 'how_fix_robots', reply: 'wondering' },
      { id: 'robot_dizzy' },
      { id: 'robot_lands' },
      { id: 'all_fixed', reply: 'success' },
      { id: 'bumped', reply: 'comfort' },
      { id: 'beep' },
      { id: 'walking_house' },
      { id: 'giant_cog', reply: 'admiration' },
      {
        id: 'propeller_hat',
        reply: 'compliment',
      },
      {
        id: 'metal_wings',
        reply: 'compliment',
      },
      { id: 'collecting_parts' },
      { id: 'built_it', reply: 'success' },
      { id: 'spring_boots', reply: 'compliment' },
      { id: 'wind_up_key', reply: 'compliment' },
      { id: 'robot_outfit', reply: 'compliment' },
    ],
  },

  quests: {
    phrases: [
      { id: 'quest_go', reply: 'invitation' },
      {
        id: 'quest_which',
        reply: 'choice',
      },
      {
        id: 'quest_stuck',
        reply: 'wondering',
      },
      { id: 'quest_done', reply: 'success' },
      {
        id: 'dusty_party',
        reply: 'invitation',
      },
      { id: 'magic_hiccups' },
      {
        id: 'captains_map',
        reply: 'invitation',
      },
      { id: 'star_away' },
      {
        id: 'wave_back',
        reply: 'invitation',
      },
    ],
  },

  magic: {
    phrases: [
      { id: 'magic_fun', reply: 'admiration' },
      { id: 'watch_spell' },
      { id: 'it_floats' },
      {
        id: 'make_float',
        reply: 'request',
      },
      { id: 'it_is_awake' },
      { id: 'chair_moved' },
      { id: 'it_glows' },
      {
        id: 'make_glow',
        reply: 'request',
      },
      { id: 'it_changed' },
      {
        id: 'next_look',
        reply: 'wondering',
      },
      {
        id: 'brew_spell',
        reply: 'invitation',
      },
      { id: 'step_in' },
      { id: 'stir_it' },
      {
        id: 'what_mix',
        reply: 'choice',
      },
      { id: 'i_am_frog', reply: 'pretending' },
      { id: 'i_glow' },
      { id: 'i_bounce' },
      { id: 'i_jingle' },
      { id: 'star_wand', reply: 'order' },
      { id: 'flower_wand', reply: 'order' },
      { id: 'crystal_wand', reply: 'order' },
      { id: 'wand_tree' },
      { id: 'wand_works' },
      { id: 'castle_lovely', reply: 'admiration' },
      { id: 'towers', reply: 'admiration' },
      { id: 'brooms', reply: 'liking' },
      { id: 'flying' },
      { id: 'fly_lake', reply: 'invitation' },
      {
        id: 'broom_flight',
        reply: 'invitation',
      },
      { id: 'through_ring', reply: 'success' },
      { id: 'landing', reply: 'success' },
      { id: 'candles', reply: 'liking' },
      { id: 'crystal_ball', reply: 'admiration' },
      { id: 'robes_where' },
      { id: 'wand_where' },
      { id: 'broom_where' },
      {
        id: 'catch_books',
        reply: 'invitation',
      },
      { id: 'book_gone', reply: 'comfort' },
      { id: 'book_home' },
      { id: 'draw_shape' },
      { id: 'spell_failed', reply: 'comfort' },
    ],
  },

  dusty: {
    listener: { name: 'Dusty', reply: 'vacuum' },
    phrases: [{ id: 'dusty_hi' }, { id: 'dusty_go' }, { id: 'dusty_job' }, { id: 'dusty_spot' }],
  },
};
