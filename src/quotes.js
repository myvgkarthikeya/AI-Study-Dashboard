/**
 * Quotes Module - A curated collection of motivational and study quotes
 */

const QUOTES = [
  {
    text: "The beautiful thing about learning is that no one can take it away from you.",
    author: "B.B. King"
  },
  {
    text: "Live as if you were to die tomorrow. Learn as if you were to live forever.",
    author: "Mahatma Gandhi"
  },
  {
    text: "Focused, hard work is the real key to success. Keep your eyes on the goal.",
    author: "John Carmack"
  },
  {
    text: "It always seems impossible until it's done.",
    author: "Nelson Mandela"
  },
  {
    text: "An investment in knowledge pays the best interest.",
    author: "Benjamin Franklin"
  },
  {
    text: "Concentrate all your thoughts upon the work at hand. The sun's rays do not burn until brought to a focus.",
    author: "Alexander Graham Bell"
  },
  {
    text: "I find that the harder I work, the more luck I seem to have.",
    author: "Thomas Jefferson"
  },
  {
    text: "Today a reader, tomorrow a leader.",
    author: "Margaret Fuller"
  },
  {
    text: "There are no secrets to success. It is the result of preparation, hard work, and learning from failure.",
    author: "Colin Powell"
  },
  {
    text: "The only place where success comes before work is in the dictionary.",
    author: "Vidal Sassoon"
  },
  {
    text: "Success is the sum of small efforts, repeated day in and day out.",
    author: "Robert Collier"
  },
  {
    text: "Your talent determines what you can do. Your motivation determines how much you are willing to do.",
    author: "Lou Holtz"
  },
  {
    text: "Knowledge is power. Information is liberating. Education is the premise of progress.",
    author: "Kofi Annan"
  },
  {
    text: "Ninety-nine percent of the failures come from people who have the habit of making excuses.",
    author: "George Washington Carver"
  },
  {
    text: "Make each day your masterpiece.",
    author: "John Wooden"
  }
];

/**
 * Get a random quote from the curated list
 * @returns {Object} { text, author }
 */
export function getRandomQuote() {
  const index = Math.floor(Math.random() * QUOTES.length);
  return QUOTES[index];
}
