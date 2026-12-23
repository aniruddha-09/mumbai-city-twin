/** One person's own days: the places, the friends, and what they say. Everything that can be edited without knowing the code is here. */
export type Place = { name: string; lon: number; lat: number };
export type Friend = { name: string; shirt: string; trousers: string };
export type Dog = { name: string; coat: string; chest: string; pace: number };
export type Question = { ask: string; right: string; wrong: string; after: string };
export type Chat = { who: string; text: string; replies: [string, string]; then: [string, string] };
/** What happens at a place. There is an open piece of ground next to the road for it. */
export type Activity = { kind: "study"; friend: string } | { kind: "fetch"; throws: number } | { kind: "chai"; price: number };
export type Stage = { to: string; /** Hour of the day. */ by: number; task?: string; scooty?: boolean; activity?: Activity };
export type Tale = { id: string; name: string; note: string; start: number; from: string; money: number; fight?: boolean; stages: Stage[]; done: string; third: string };

export const PLACES: Record<string, Place & { ground?: "college" | "garden" | "chai" }> = {
  virar: { name: "Home, Virar", lon: 72.8062, lat: 19.4568 },
  college: { name: "VCET, Vasai", lon: 72.82663, lat: 19.38563, ground: "college" },
  goregaon: { name: "Oshiwara BEST Colony", lon: 72.83897, lat: 19.15381 },
  office: { name: "Lower Parel office", lon: 72.8268, lat: 18.9975 },
  sister: { name: "Sister's home, Ram Mandir", lon: 72.8462, lat: 19.1522, ground: "garden" },
  backroad: { name: "Malad back road", lon: 72.8345, lat: 19.179, ground: "chai" },
};

export const FRIENDS: Friend[] = [
  { name: "Rishiraj", shirt: "#2e6fbb", trousers: "#2f3540" },
  { name: "Krish", shirt: "#e4572e", trousers: "#2c4f7c" },
  { name: "Anand", shirt: "#3a9d6e", trousers: "#34383d" },
  { name: "Vedant", shirt: "#f4f4f2", trousers: "#5a4a3a" },
];
export const DOGS: Dog[] = [
  { name: "Nora", coat: "#c98f4e", chest: "#f0dfc2", pace: 0.62 },
  { name: "Simba", coat: "#7a5232", chest: "#d9a566", pace: 0.56 },
];

export const TALES: Tale[] = [
  { id: "college", name: "College day", note: "Virar to VCET by train, lift to your class, then the labs and the council.", start: 8, from: "virar", money: 100, done: "Final year, sorted.", third: "get at least 4 answers right",
    stages: [{ to: "college", by: 9.25, activity: { kind: "study", friend: "Rishiraj" } }] },
  { id: "office", name: "Office day", note: "Goregaon to Lower Parel. There is a fight on the road.", start: 8.5, from: "goregaon", money: 200, fight: true, done: "In your chair before the boss.", third: "have at least ₹120 left",
    stages: [{ to: "office", by: 9.75 }] },
  { id: "dogs", name: "Nora and Simba", note: "After work, to your sister's home at Ram Mandir. Two dogs are waiting.", start: 18, from: "office", money: 100, done: "Two tired, happy dogs.", third: "catch Simba every time",
    stages: [{ to: "sister", by: 19.25, activity: { kind: "fetch", throws: 5 } }] },
  { id: "backroad", name: "Malad back road", note: "Two scooties, with Krish, Anand and Vedant. You drive.", start: 20, from: "goregaon", money: 200, done: "Same plan tomorrow?", third: "bump into nothing on the way",
    stages: [{ to: "backroad", by: 20.75, scooty: true, activity: { kind: "chai", price: 60 } }, { to: "goregaon", by: 22, scooty: true, task: "Ride home" }] },
];

export const QUESTIONS: Question[] = [
  { ask: "Binary search on n sorted items. How long does it take?", right: "O(log n)", wrong: "O(n)", after: "It halves the list every time." },
  { ask: "Which one works last in, first out?", right: "Stack", wrong: "Queue", after: "Like the plates in the canteen." },
  { ask: "Which one sets up a connection before it sends data?", right: "TCP", wrong: "UDP", after: "The three-way handshake." },
  { ask: "What can a primary key never be?", right: "NULL", wrong: "A number", after: "Every row needs its own key." },
  { ask: "Two threads each wait for the other's lock. What is it called?", right: "Deadlock", wrong: "Paging", after: "Neither can ever go on." },
  { ask: "Quicksort has the worst pivots. How bad does it get?", right: "O(n²)", wrong: "O(n log n)", after: "That is why the pivot is picked at random." },
  { ask: "Which search finds the shortest way when all steps are equal?", right: "Breadth first", wrong: "Depth first", after: "It goes level by level." },
];
export const CHATS: Chat[] = [
  { who: "Krish", text: "Finally! Who is paying for the chai?", replies: ["I will", "Anand will"], then: ["Legend.", "Anand is already looking the other way."] },
  { who: "Anand", text: "Best road in Malad at this time. No traffic, only breeze.", replies: ["Every night, same spot", "Next time, Marine Drive"], then: ["Every single night.", "On the scooty? Pack a cushion."] },
  { who: "Vedant", text: "Quick, one plan for Sunday. Go.", replies: ["Cricket", "Sleep"], then: ["I am batting first.", "Honest answer. Respect."] },
];
/** What the friend on the back seat says. */
export const BACKSEAT = { start: "Hold on. Chalo!", bump: ["Slow down, bro!", "Watch the road!", "My knee!"], off: "This is not a road!" };
