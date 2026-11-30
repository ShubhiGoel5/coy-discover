// Fictional seed data. All names, bios and illustrations are made up.

// prettier-ignore
const names = [
  "Aanya", "Arjun", "Meera", "Kabir", "Ishita", "Rohan", "Diya", "Vihaan", "Anika", "Aditya",
  "Tara", "Neil", "Sana", "Reyansh", "Myra", "Dev", "Kiara", "Aryan", "Avni", "Ishan",
  "Riya", "Dhruv", "Naina", "Ved", "Zoya", "Aarav", "Mira", "Kunal", "Sia", "Yash",
];

const cities = ["Delhi", "Mumbai", "Bengaluru", "Pune", "Chandigarh", "Jaipur"];

const interestSets = [
  ["Coffee", "Books", "Music"],
  ["Photography", "Travel", "Cooking"],
  ["Cinema", "Running", "Art"],
  ["Dogs", "Hiking", "Podcasts"],
  ["Gaming", "Design", "Music"],
  ["Food", "Dance", "Reading"],
];

const bios = [
  "Always looking for a new café and a good conversation.",
  "Weekend explorer, weekday daydreamer.",
  "A little creativity makes every day better.",
  "Happiest outdoors or sharing a good story.",
  "Big fan of little adventures and spontaneous plans.",
  "Here for good food, genuine connections and terrible jokes.",
];

/** Public profile objects. These are the only fields ever sent to the browser. */
export const profiles = names.map((name, i) => ({
  id: i + 1,
  name,
  age: 21 + (i % 8),
  photo: `/profiles/${i + 1}.svg`,
  bio: bios[i % bios.length],
  city: cities[i % cities.length],
  interests: interestSets[i % interestSets.length],
}));

/**
 * Ids of profiles that have already liked the current user.
 * Server-only: never included in any API response.
 */
export const incomingLikes = [1, 4, 8, 13, 19, 26, 30];
