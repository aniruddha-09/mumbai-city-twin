import type { DayKind } from "../game/journey";
import type { Beat, Line } from "../game/lines";
import { GANGS } from "./gangs";

/** One person's own days: the places, the friends, and what they say. Everything that can be edited without knowing the code is here. */
export type Place = { name: string; lon: number; lat: number };
export type Friend = { name: string; shirt: string; trousers: string };
export type Dog = { name: string; coat: string; chest: string; pace: number };
export type Question = { ask: string; right: string; wrong: string; after: string };
export type Chat = { who: string; text: string; replies: [string, string]; then: [string, string] };
/** What happens at a place. There is an open piece of ground next to the road for it. */
export type Activity = /** People talk, and the player decides. */ { kind: "scene"; people: string[]; beats: Beat[] } | /** Behind somebody, unseen. The first line opens it. */ { kind: "tail"; who: string; lines: Line[] } | /** Away from somebody, on foot. */ { kind: "escape"; people: string[]; lines: Line[] } | { kind: "study"; friend: string } | { kind: "fetch"; throws: number } | { kind: "chai"; price: number } | { kind: "ganpati" } | { kind: "matter" } | { kind: "revenge" } | /** For an area, against a gang. */ { kind: "battle"; gang: string; against: string; /** Krish is held there. */ rescue?: boolean } | /** The last evening of the ten days. */ { kind: "visarjan"; /** Leaders who come to stop it. */ rivals: string[]; /** Leaders who come as friends. */ guests: string[]; dogs: boolean; flowers: boolean; dhol: boolean; crowd: { ours: number; students: number; office: number; guests: { id: string; count: number }[] } };
export type Stage = { to: string; /** Hour of the day. */ by: number; task?: string; scooty?: boolean; activity?: Activity };
export type Tale = { id: string; name: string; note: string; start: number; from: string; money: number; fight?: boolean; stages: Stage[]; done: string; third: string; /** Said at the end. */ after?: string; /** The kind of day in the ten days. */ sky?: DayKind; /** Who comes to a fight. Without it, everybody. */ team?: string[]; /** A chapter of a story in Hindi and Marathi. */ drama?: boolean; /** Who sits behind the player on the only scooty. */ pillion?: string; /** What the leader says instead, for a fight inside a story. */ words?: { hello: Line; picks: [[string, string, string], [string, string, string]]; beaten: Line; boast: Line; task: string }; /** They have started without you. */ late?: boolean; /** The area is taken back from somebody who is not its own leader. */ take?: boolean };

export const PLACES: Record<string, Place & { ground?: "college" | "garden" | "chai" | "hall" | "turf" | /** Sand, with the sea in the west. */ "beach" }> = {
  virar: { name: "Home, Virar", lon: 72.8062, lat: 19.4568 },
  college: { name: "VCET, Vasai", lon: 72.82663, lat: 19.38563, ground: "college" },
  goregaon: { name: "Siddhivinayak, BEST Nagar", lon: 72.83838, lat: 19.153825, ground: "hall" },
  imperial: { name: "Imperial Heights", lon: 72.83726, lat: 19.154703 },
  office: { name: "Lower Parel office", lon: 72.8268, lat: 18.9975 },
  sister: { name: "Sister's home, Ram Mandir", lon: 72.8462, lat: 19.1522, ground: "garden" },
  backroad: { name: "Malad back road", lon: 72.8345, lat: 19.179, ground: "chai" },
  flowers: { name: "Flower market, Dadar", lon: 72.8415, lat: 19.0193 },
  dhol: { name: "Lalbaug", lon: 72.8385, lat: 18.9905 },
  // Where the stories in Hindi and Marathi happen.
  police: { name: "Malad police station", lon: 72.8445, lat: 19.1872 },
  adda: { name: "Raka's adda, Malad", lon: 72.8365, lat: 19.1845 },
  market: { name: "Malad market", lon: 72.842, lat: 19.1862 },
  godown: { name: "Old godown, Malad", lon: 72.8335, lat: 19.1895 },
  flyover: { name: "Under the flyover, Goregaon", lon: 72.8455, lat: 19.166 },
  gali: { name: "Station lane, Goregaon", lon: 72.8445, lat: 19.1602 },
  medical: { name: "Medical store, S.V. Road", lon: 72.8425, lat: 19.158 },
  kurla: { name: "Behind Kurla market", lon: 72.8765, lat: 19.0672 },
  kurla2: { name: "Kurla main road", lon: 72.882, lat: 19.0715 },
  hospital: { name: "The hospital, Parel", lon: 72.8415, lat: 19.0025 },
  beach: { name: "Aksa beach", lon: 72.7959, lat: 19.19, ground: "beach" },
  // Where the gangs are fought.
  ...Object.fromEntries(GANGS.filter((g) => g.id !== "goregaon").map((g) => [`turf:${g.id}`, { name: g.ground, lon: g.lon, lat: g.lat, ground: "turf" as const }])),
};

export const FRIENDS: Friend[] = [
  { name: "Rishiraj", shirt: "#2e6fbb", trousers: "#2f3540" },
  { name: "Krish", shirt: "#e4572e", trousers: "#2c4f7c" },
  { name: "Anand", shirt: "#3a9d6e", trousers: "#34383d" },
  { name: "Vedant", shirt: "#f4f4f2", trousers: "#5a4a3a" },
  { name: "Neel", shirt: "#3f7fd0", trousers: "#2f3540" },
  { name: "Shahbuddin", shirt: "#f2b134", trousers: "#2c4f7c" },
  { name: "Parth", shirt: "#e98aa0", trousers: "#34383d" },
  { name: "Prathamesh", shirt: "#7cc36a", trousers: "#5a4a3a" },
  { name: "Prashil", shirt: "#c45ad0", trousers: "#2c4f7c" },
];
export const DOGS: Dog[] = [
  { name: "Nora", coat: "#c98f4e", chest: "#f0dfc2", pace: 0.62 },
  { name: "Simba", coat: "#7a5232", chest: "#d9a566", pace: 0.56 },
];

export const TALES: Tale[] = [
  { id: "college", name: "College day", note: "Virar to VCET by train, class with Sridhar Sir, then the labs, cricket and a race.", start: 8, from: "virar", money: 100, done: "Final year, sorted.", third: "get at least 4 answers right",
    stages: [{ to: "college", by: 9.25, activity: { kind: "study", friend: "Rishiraj" } }] },
  { id: "office", name: "Office day", note: "Goregaon to Lower Parel. There is a fight on the road.", start: 8.5, from: "goregaon", money: 200, fight: true, done: "In your chair before the boss.", third: "have at least ₹120 left",
    stages: [{ to: "office", by: 9.75 }] },
  { id: "dogs", name: "Nora and Simba", note: "After work, to your sister's home at Ram Mandir. Two dogs are waiting.", start: 18, from: "office", money: 100, done: "Two tired, happy dogs.", third: "catch Simba every time",
    stages: [{ to: "sister", by: 19.25, activity: { kind: "fetch", throws: 5 } }] },
  { id: "ganpati", name: "Ganpati at home", note: "The packed 6:30 local from Lower Parel, then down BEST Nagar road to the hall of Siddhivinayak.", start: 18.5, from: "office", money: 200, done: "Ganpati Bappa Morya!", third: "clap on the beat 10 times in the aarti",
    stages: [{ to: "imperial", by: 20 }, { to: "goregaon", by: 20.25, task: "Down the road, past Ankur", activity: { kind: "ganpati" } }] },
  { id: "backroad", name: "Malad back road", note: "Two scooties, with Krish, Anand and Vedant. You drive.", start: 20, from: "goregaon", money: 200, done: "Same plan tomorrow?", third: "bump into nothing on the way",
    stages: [{ to: "backroad", by: 20.75, scooty: true, activity: { kind: "chai", price: 60 } }, { to: "goregaon", by: 22, scooty: true, task: "Ride home" }] },
  { id: "matter", name: "The matter", note: "A fight at the back road with sticks and fruit. Then the police chase you to Siddhivinayak.", start: 21, from: "goregaon", money: 200, done: "We won!", third: "never go down in the fight",
    stages: [{ to: "backroad", by: 21.75, scooty: true, task: "Ride to the back road", activity: { kind: "matter" } }, { to: "goregaon", by: 23.5, scooty: true }] },
  { id: "revenge", name: "Revenge night", note: "Raka comes to Siddhivinayak. Water balloons from the terrace, then hold the gate.", start: 21.5, from: "goregaon", money: 200, done: "Siddhivinayak is safe!", third: "keep half of the gate",
    stages: [{ to: "goregaon", by: 24, activity: { kind: "revenge" } }] },
];

export const QUESTIONS: Question[] = [
  { ask: "Splitting a sentence into words. What is it called?", right: "Tokenisation", wrong: "Translation", after: "It is always the first step." },
  { ask: "Turning \"running\" and \"ran\" into \"run\". What is it called?", right: "Lemmatisation", wrong: "Tokenisation", after: "It uses a dictionary, stemming only cuts." },
  { ask: "A word is in every document. What does TF-IDF give it?", right: "A low weight", wrong: "A high weight", after: "It tells you nothing about one document." },
  { ask: "What puts words with a close meaning close together?", right: "Embeddings", wrong: "Stop words", after: "King minus man plus woman, remember?" },
  { ask: "BERT reads a sentence from which side?", right: "Both sides", wrong: "Only the left", after: "That is the B, bidirectional." },
  { ask: "\"The\", \"is\" and \"of\". What do we call them?", right: "Stop words", wrong: "Root words", after: "Often thrown out before counting." },
  { ask: "What lets a transformer look at every word at once?", right: "Attention", wrong: "Recursion", after: "It is all you need." },
];
export const CHATS: Chat[] = [
  { who: "Krish", text: "Finally! Who is paying for the chai?", replies: ["I will", "Anand will"], then: ["Legend.", "Anand is already looking the other way."] },
  { who: "Anand", text: "Best road in Malad at this time. No traffic, only breeze.", replies: ["Every night, same spot", "Next time, Marine Drive"], then: ["Every single night.", "On the scooty? Pack a cushion."] },
  { who: "Vedant", text: "Quick, one plan for Sunday. Go.", replies: ["Cricket", "Sleep"], then: ["I am batting first.", "Honest answer. Respect."] },
];
/** What the friend on the back seat says. */
/** The same on the scooty of a story: the start, bumps, and leaving the road. */
export const PILLION = {
  start: ["Chal re! Pakad ke baitha hoon!", "Go! I am holding on tight!", "चल रे! पकड़ के बैठा हूँ!"],
  bump: [["Arre dheere! Kidney gir gayi meri!", "Slowly! My kidney fell out!", "अरे धीरे! किडनी गिर गई मेरी!"], ["Licence Monginis se liya kya?", "Did you get your licence from the cake shop?", "लाइसेंस मॉन्जिनिस से लिया क्या?"], ["Speed breaker tha ya aadmi tha?!", "Was that a speed breaker or a person?!", "स्पीड ब्रेकर था या आदमी था?!"]],
  off: ["Yeh road nahi hai, bhidu!", "This is not a road, brother!", "यह रोड नहीं है, भिडू!"],
} as { start: [string, string, string]; bump: [string, string, string][]; off: [string, string, string] };
export const BACKSEAT = { start: "Hold on. Chalo!", bump: ["Slow down, bro!", "Watch the road!", "My knee!"], off: "This is not a road!" };
