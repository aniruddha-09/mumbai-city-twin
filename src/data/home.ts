import type { Chat } from "./my-life";

/** The road in BEST Nagar, Goregaon West, as it comes in from Link Road: Imperial Heights, then Ankur, then the player's own building. lon and lat are a point on the side of the road where they stand. */
export const STREET = { lon: 72.837675, lat: 19.154085 };
export const BUILDINGS = { imperial: { name: "Imperial Heights", floors: 44 }, ankur: { name: "Ankur", floors: 12 }, own: { name: "Siddhivinayak", floors: 7 } };

/** People of the building who are at the festival. The friends come from my-life.ts. */
export const NEIGHBOURS: { name: string; shirt: string; trousers: string; line: string }[] = [
  { name: "Shinde uncle", shirt: "#f4efe2", trousers: "#e8e0cc", line: "Same murti maker from Pen, every year. Look at the eyes." },
  { name: "Naik aunty", shirt: "#c2457a", trousers: "#c2457a", line: "Twenty one modaks. I counted. Twice." },
  { name: "Mehta uncle", shirt: "#f2b134", trousers: "#f4efe2", line: "Did you pay the contribution? I am only asking." },
  { name: "Pooja didi", shirt: "#7a3fa0", trousers: "#7a3fa0", line: "I made the rangoli. If anyone steps on it, I will know." },
  { name: "Joshi kaka", shirt: "#e4572e", trousers: "#f4efe2", line: "In our time the aarti was two hours. Without a mike." },
  { name: "Chintu", shirt: "#3aa6a0", trousers: "#37507a", line: "Is it prasad time? Now? What about now?" },
  { name: "Rane aunty", shirt: "#2f8f46", trousers: "#2f8f46", line: "You came straight from office? Eat something first." },
  { name: "Tillu", shirt: "#d9534f", trousers: "#20242b", line: "I am playing the dhol today. Cover your ears." },
];
/** What there is to do before the aarti. */
export const JOBS = {
  hello: { who: "Krish", text: "Finally! The aarti is in five minutes and nothing is ready.", replies: ["The local was packed", "What is left?"], then: ["We know that face. Take the modaks to Bappa.", "Modaks and lamps. Modaks first, before Chintu finds them."] } as Chat,
  modak: "Vedant: Slowly! If one falls, Naik aunty will faint.", lamps: "Anand: Light the two lamps, I will call everyone.", ready: "Krish: Everyone is here. Start the aarti!",
  prasad: { who: "Naik aunty", text: "Prasad! How many modaks?", replies: ["Two, please", "Only one"], then: ["Two? Take three.", "One? Are you unwell? Take three."] } as Chat,
  dance: { who: "Vedant", text: "Tillu has started the dhol. Come on!", replies: ["Dance!", "My legs, bro. The train!"], then: ["Follow you, we copy!", "No excuses today. You start, we copy!"] } as Chat,
  end: { who: "Anand", text: "Ganpati Bappa...", replies: ["MORYA!", "Mangal Murti..."], then: ["MORYA! Same time tomorrow, no excuses.", "MORYA! Half the building heard that."] } as Chat,
};
/** Said in the coach. */
export const TRAIN_TALK = ["Go inside, go inside! It is empty in the middle!", "Move a little, brother.", "Whose bag is this?", "Don't stand at the door!", "Is anybody getting down next?", "This was the empty one."];
