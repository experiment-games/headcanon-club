export interface PhraseEntry {
  /** Permanent. A server would receive the id and never the text, so don't rename or reuse it. */
  id: string;
  text: string;
  /** Extra words that should find this phrase. */
  search?: string;
}

export interface Topic {
  title: string;
  phrases: PhraseEntry[];
}

/** Everything a player can say. Read the chat safety rules in CONVENTIONS.md before adding to it. */
export const TOPICS: Record<string, Topic> = {
  hello: {
    title: 'Hello',
    phrases: [
      { id: 'hi', text: 'Hi!', search: 'hey hello hoi hallo yo hiya' },
      { id: 'hi_all', text: 'Hi everyone!', search: 'hey hello all guys people' },
      { id: 'hey', text: 'Hey there!', search: 'hi hello' },
      { id: 'morning', text: 'Good morning!' },
      { id: 'evening', text: 'Good evening!' },
      { id: 'welcome', text: 'Welcome!' },
      { id: 'welcome_back', text: 'Welcome back!' },
      { id: 'meet', text: 'Nice to meet you!' },
      { id: 'see_again', text: 'Good to see you again!' },
      { id: 'how_are', text: 'How are you?', search: 'sup whats up doing' },
      { id: 'how_day', text: "How's your day going?", search: 'was' },
      { id: 'im_great', text: "I'm doing great!", search: 'good fine well' },
      { id: 'tired', text: "I'm a bit tired today.", search: 'sleepy exhausted' },
      { id: 'new_here', text: "I'm new here!", search: 'first time' },
      { id: 'you_new', text: 'Are you new here?', search: 'first time' },
    ],
  },

  bye: {
    title: 'Goodbye',
    phrases: [
      { id: 'bye', text: 'Bye!', search: 'cya goodbye doei later' },
      { id: 'see_you', text: 'See you later!', search: 'bye cya' },
      { id: 'night', text: 'Good night!', search: 'sleep' },
      { id: 'brb', text: 'Be right back!', search: 'brb wait' },
      { id: 'back', text: "I'm back!", search: 'returned' },
      { id: 'go', text: 'I have to go now.', search: 'gtg leaving bye' },
      { id: 'had_fun', text: 'That was fun, thanks!' },
      { id: 'break', text: 'Time for a break.', search: 'pause rest tired' },
      { id: 'care', text: 'Take care!', search: 'bye' },
    ],
  },

  reply: {
    title: 'Reply',
    phrases: [
      { id: 'yes', text: 'Yes!', search: 'yeah yep yup ja ok sure' },
      { id: 'no', text: 'No.' },
      { id: 'no_thanks', text: 'No, thanks.' },
      { id: 'maybe', text: 'Maybe later.', search: 'perhaps' },
      { id: 'okay', text: 'Okay!', search: 'ok k alright fine' },
      { id: 'sure', text: 'Sure, why not?', search: 'yes' },
      { id: 'of_course', text: 'Of course!', search: 'yes definitely' },
      { id: 'dont_know', text: "I don't know.", search: 'unsure clue' },
      { id: 'not_sure', text: "I'm not sure.", search: 'unsure know' },
      { id: 'me_too', text: 'Me too!', search: 'same also' },
      { id: 'agree', text: 'I agree!', search: 'true right exactly' },
      { id: 'good_idea', text: 'Good idea!', search: 'smart plan' },
      { id: 'not_now', text: 'Not right now.', search: 'busy' },
      { id: 'think_so', text: 'I think so.' },
      { id: 'dont_think', text: "I don't think so.", search: 'doubt' },
      { id: 'really', text: 'Really?', search: 'seriously' },
      { id: 'confused', text: "I don't understand.", search: 'confused huh mean get' },
      { id: 'rephrase', text: 'Can you say that another way?', search: 'repeat huh what again' },
    ],
  },

  kind: {
    title: 'Be kind',
    phrases: [
      { id: 'thanks', text: 'Thank you!', search: 'bedankt' },
      { id: 'youre_welcome', text: "You're welcome!", search: 'yw' },
      { id: 'no_problem', text: 'No problem!', search: 'worries' },
      { id: 'sorry', text: 'Sorry!', search: 'oops my bad' },
      { id: 'its_okay', text: "That's okay!", search: 'ok fine' },
      { id: 'yes_please', text: 'Yes, please!' },
      { id: 'well_done', text: 'Well done!', search: 'good job congrats' },
      { id: 'team_job', text: 'Great job, everyone!', search: 'team' },
      { id: 'you_can', text: 'You can do it!', search: 'believe' },
      { id: 'good_luck', text: 'Good luck!' },
      { id: 'take_time', text: 'Take your time!', search: 'slow rush hurry' },
      { id: 'stop', text: 'Please stop that.', search: 'annoying quit dont' },
      { id: 'dislike', text: "I don't like that.", search: 'stop mean rude' },
      { id: 'be_kind', text: "Let's all be kind.", search: 'mean rude friendly' },
      { id: 'space', text: "I'd like some space, please.", search: 'go away' },
      { id: 'help_me', text: 'Can someone help me?', search: 'stuck need' },
      { id: 'can_help', text: 'Can I help?', search: 'you need' },
      { id: 'happy', text: "I'm happy!", search: 'glad yay' },
      { id: 'excited', text: "I'm so excited!", search: 'hyped' },
    ],
  },

  fun: {
    title: 'Silly',
    phrases: [
      { id: 'haha', text: 'Haha!', search: 'funny' },
      { id: 'so_funny', text: "That's so funny!", search: 'haha hilarious' },
      { id: 'wow', text: 'Wow!', search: 'whoa' },
      { id: 'oops', text: 'Oops!', search: 'whoops mistake' },
      { id: 'yay', text: 'Yay!', search: 'woo hooray' },
      { id: 'cool', text: "That's cool!" },
      { id: 'surprise', text: 'What a surprise!' },
      { id: 'three_fish', text: "I'm three fish in a coat.", search: 'joke silly' },
      { id: 'robot', text: 'Beep boop. I am a robot.', search: 'joke silly' },
      { id: 'sofa_did_it', text: 'The sofa started it.', search: 'couch blame joke silly' },
      { id: 'lamp_knows', text: 'That lamp knows something.', search: 'light joke silly' },
      { id: 'potato', text: 'I am a potato today.', search: 'joke silly' },
      { id: 'entrance', text: 'That was my most dramatic entrance.', search: 'joke silly' },
    ],
  },

  dance: {
    title: 'Music',
    phrases: [
      { id: 'want_dance', text: 'Want to dance?', search: 'dancing with me' },
      { id: 'dance_party', text: "Let's start a dance party!", search: 'dancing' },
      { id: 'love_song', text: 'I love this song!', search: 'music tune track banger' },
      { id: 'not_my_song', text: "This song isn't for me.", search: 'music nice' },
      { id: 'play_music', text: 'Can someone start the jukebox?', search: 'music song play put on' },
      { id: 'start_jukebox', text: "I'll start the jukebox!", search: 'music song play' },
      { id: 'one_more', text: 'One more song!', search: 'another again music' },
      { id: 'moves', text: 'Great dance moves!', search: 'dancing your' },
      { id: 'cant_dance', text: "I can't dance, but I'll try!", search: 'dancing' },
      { id: 'to_floor', text: 'To the dance floor!', search: 'go dancing' },
      { id: 'everybody', text: 'Everybody dance!', search: 'all everyone dancing' },
      { id: 'feet', text: 'My feet need a rest.', search: 'tired dancing break' },
      { id: 'copy', text: 'Copy my dance!', search: 'dancing moves' },
      { id: 'what_next', text: 'What should we play next?', search: 'music song' },
    ],
  },

  room: {
    title: 'The room',
    phrases: [
      { id: 'love_room', text: 'I love this room!', search: 'place lobby house' },
      { id: 'your_room', text: 'I love your room!', search: 'place house' },
      { id: 'who_built', text: 'Who built this?', search: 'made room' },
      { id: 'i_built', text: 'I built this myself!', search: 'made room' },
      { id: 'look', text: 'Look at this!', search: 'see check' },
      { id: 'plants', text: 'The plants look great!', search: 'monstera' },
      { id: 'cosy', text: "It's so cosy in here.", search: 'comfy cozy warm room' },
      { id: 'comfy_sofa', text: 'This sofa is so comfy.', search: 'couch seat' },
      { id: 'rug', text: 'I love that rug!', search: 'carpet' },
      { id: 'light', text: 'The light looks lovely right now.', search: 'sunset sun' },
      { id: 'lamp', text: 'Can someone turn on a lamp?', search: 'light dark' },
      { id: 'dark', text: "It's getting dark.", search: 'night' },
      { id: 'fish_hello', text: 'The fish say hello.', search: 'tank hi' },
      { id: 'look_fish', text: 'Look at the fish!', search: 'tank see' },
      { id: 'move', text: 'Should we move the furniture?', search: 'sofa chair change' },
      { id: 'put_here', text: "Let's put it here!", search: 'place' },
      { id: 'more_plants', text: 'We need more plants.' },
      { id: 'redecorate', text: "Let's redecorate!", search: 'build decorate paint wall floor room' },
      { id: 'colours', text: 'I like the colours!', search: 'colors' },
      { id: 'try_build', text: 'Try build mode!', search: 'furniture place' },
      { id: 'seat_free', text: 'Is this seat free?', search: 'can sit here chair taken' },
      { id: 'have_seat', text: 'Have a seat!', search: 'sit chair down' },
    ],
  },

  play: {
    title: 'Play',
    phrases: [
      { id: 'want_play', text: 'Want to play something?', search: 'game with me' },
      { id: 'lets_play', text: "Let's play!", search: 'game start' },
      { id: 'hide_seek', text: "Let's play hide and seek!", search: 'game' },
      { id: 'hide', text: "I'll hide!" },
      { id: 'count', text: "I'll count!", search: 'seek' },
      { id: 'found', text: 'Found you!', search: 'caught' },
      { id: 'arcade_free', text: 'Is the arcade free?', search: 'game machine' },
      { id: 'try_arcade', text: 'I want to try the arcade!', search: 'game machine play' },
      { id: 'my_turn', text: 'My turn!', search: 'me' },
      { id: 'your_turn', text: 'Your turn!', search: 'you' },
      { id: 'you_ready', text: 'Are you ready?' },
      { id: 'im_ready', text: "I'm ready!" },
      { id: 'wait', text: 'Wait for me!', search: 'slow' },
      { id: 'ready_go', text: 'Ready, set, go!', search: 'start race' },
      { id: 'again', text: "Let's play again!", search: 'another game' },
      { id: 'good_game', text: 'Good game!', search: 'well played' },
      { id: 'i_won', text: 'I won!', search: 'win' },
      { id: 'you_won', text: 'You won!', search: 'win' },
      { id: 'close_one', text: 'That was close!', search: 'nearly almost' },
      { id: 'build_together', text: "Let's build something together!", search: 'make' },
      { id: 'teams', text: "Let's make teams!" },
      { id: 'guess', text: 'Guess what I am!', search: 'game' },
    ],
  },

  cafe: {
    title: 'Café',
    phrases: [
      { id: 'lemonade', text: 'A lemonade, please!', search: 'drink order' },
      { id: 'cocoa', text: 'A hot chocolate, please!', search: 'cocoa drink order' },
      { id: 'tea', text: 'A cup of tea, please!', search: 'drink order' },
      { id: 'cake', text: 'A slice of cake, please!', search: 'food order eat' },
      { id: 'sandwich', text: 'A sandwich, please!', search: 'food order eat' },
      { id: 'cafe_open', text: 'Is the café open?', search: 'bar' },
      { id: 'recommend', text: 'What do you recommend?', search: 'menu order' },
      { id: 'looks_tasty', text: 'That looks tasty!', search: 'delicious yummy yum food' },
      { id: 'delicious', text: 'That was delicious!', search: 'tasty yummy yum food' },
      { id: 'thirsty', text: "I'm thirsty.", search: 'drink' },
      { id: 'hungry', text: "I'm hungry.", search: 'food eat' },
      { id: 'busy', text: "It's busy in here today!", search: 'crowded' },
      { id: 'love_cafe', text: 'What a lovely café!', search: 'coffee bar' },
      { id: 'thanks_bram', text: 'Thank you, Bram!' },
      { id: 'coming_up', text: 'Coming right up!', search: 'order serve' },
      { id: 'enjoy', text: 'Enjoy!' },
      { id: 'get_you', text: 'What can I get you?', search: 'order serve' },
      { id: 'sold_out', text: "Sorry, we're out of that.", search: 'sold' },
    ],
  },

  style: {
    title: 'Style',
    phrases: [
      { id: 'outfit', text: 'Cool outfit!', search: 'clothes look shirt top your' },
      { id: 'hair', text: 'Great hair!', search: 'hairstyle your' },
      { id: 'hat', text: 'I like your hat!', search: 'beanie' },
      { id: 'my_look', text: 'What do you think of my new look?', search: 'outfit clothes' },
      { id: 'new_look', text: 'Time for a new look!', search: 'outfit clothes wardrobe' },
      { id: 'name', text: 'Great name!', search: 'your' },
      { id: 'match', text: 'We match!', search: 'same outfit twins' },
      { id: 'that_colour', text: 'That colour is great!', search: 'color' },
    ],
  },

  dusty: {
    title: 'Dusty',
    phrases: [
      { id: 'dusty_hi', text: 'Hello, Dusty!', search: 'hi hey robot vacuum' },
      { id: 'dusty_go', text: 'Go, Dusty, go!', search: 'robot vacuum' },
      { id: 'dusty_job', text: 'Dusty is doing a great job.', search: 'robot vacuum clean good' },
      { id: 'dusty_spot', text: 'Dusty missed a spot!', search: 'robot vacuum clean dirt' },
    ],
  },
};
