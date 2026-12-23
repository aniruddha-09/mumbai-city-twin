import type { Chat } from "./my-life";

/** The college: what is in every room, who sits in class, and what there is to do. Everything here can be edited without knowing the code. */
export type RoomKind = "class" | "physics" | "chemistry" | "council" | "library" | "canteen" | "office" | "computers";
export type Room = { name: string; kind: RoomKind };
export type Storey = { name: string; short: string; /** Four rooms along the front from left to right, then four along the back. The first and last of each row are corners. */ rooms: Room[] };
const room = (name: string, kind: RoomKind = "class"): Room => ({ name, kind });

export const NAME = { short: "VCET", long: "Vidyavardhini's College of Engineering and Technology", town: "Vasai Road", founder: "Bhausaheb Vartak" };
export const STOREYS: Storey[] = [
  { name: "Ground floor", short: "G", rooms: [room("Library", "library"), room("Class 001"), room("Class 002"), room("Principal", "office"), room("Admissions", "office"), room("Class 003"), room("Class 004"), room("Class 005")] },
  { name: "First floor", short: "1", rooms: [room("Class 101"), room("Class 102"), room("Class 103"), room("Computer centre", "computers"), room("Staff room", "office"), room("Class 104"), room("Class 105"), room("Seminar hall", "library")] },
  { name: "Second floor", short: "2", rooms: [room("Physics lab", "physics"), room("BE Computer"), room("TE Computer"), room("Chemistry lab", "chemistry"), room("SE Computer"), room("Computer 204"), room("Computer 205"), room("HOD Computer", "office")] },
  { name: "Third floor", short: "3", rooms: [room("Student council", "council"), room("Class 301"), room("Class 302"), room("Canteen", "canteen"), room("Class 303"), room("Class 304"), room("Class 305"), room("Exam cell", "office")] },
];
/** The room where the final year sits, as floor and room number. */
export const MY_CLASS = { floor: 2, room: 1 };

/** Everyone in class, seat by seat from the front. The empty name is the player. */
export const SEATS = ["Rishiraj", "", "Keshav", "Ashish", "Santosh", "Sahil", "Tirth", "Parth", "Shreeyansh", "Nikhil", "Rushil", "Yash", "Vedant"];
export const LOOKS: Record<string, [shirt: string, trousers: string]> = {
  Keshav: ["#c8372d", "#2c4f7c"], Ashish: ["#5b8c3a", "#2f3540"], Santosh: ["#e39a1f", "#34383d"], Sahil: ["#6a4fa3", "#2c4f7c"], Tirth: ["#1f8a8a", "#2f3540"], Parth: ["#d9d4c7", "#5a4a3a"], Shreeyansh: ["#24456e", "#8b8578"],
  Nikhil: ["#a8466b", "#2f3540"], Rushil: ["#4c5a66", "#2c4f7c"], Yash: ["#ef7d3b", "#2f3540"], Professor: ["#8fb1cc", "#3b3f46"],
};

export const ROLL_CALL: Chat = { who: "Professor", text: "Final year, attendance. Last roll number?", replies: ["Present!", "Present, and Nikhil too"], then: ["Good. On time for once.", "Nikhil is sitting right behind you."] };
/** After class: who waits in which room, and what they say. */
export type Visit = { floor: number; room: number; friend: string; task: string; chats: Chat[] };
export const VISITS: Visit[] = [
  { floor: 2, room: 0, friend: "Keshav", task: "Meet Keshav in the physics lab", chats: [
    { who: "Keshav", text: "Look at this pendulum. I make the string longer. What happens?", replies: ["It swings slower", "It swings faster"], then: ["Right. The time grows with the root of the length.", "Watch it. Slower! The time grows with the length."] },
    { who: "Keshav", text: "And with a heavier ball?", replies: ["Same time", "It swings slower"], then: ["Same time. Write that in the journal before sir comes.", "No, the same time. The weight cancels out."] }] },
  { floor: 2, room: 3, friend: "Ashish", task: "Help Ashish in the chemistry lab", chats: [
    { who: "Ashish", text: "Titration. Acid in the flask, base from the burette. One drop of phenolphthalein. Which colour do we wait for?", replies: ["Light pink", "Blue"], then: ["Yes, and stop at the first light pink.", "Blue is litmus, bro. Light pink here."] },
    { who: "Ashish", text: "It is turning... now?", replies: ["Stop the drops!", "A little more"], then: ["Perfect. 9.8 ml, just like the book.", "Now it is dark pink. We say 9.8 ml anyway."] }] },
  { floor: 3, room: 0, friend: "Santosh", task: "Go to the student council", chats: [
    { who: "Santosh", text: "The council needs final years for the college fest. What will you do?", replies: ["Run the tech event", "Only eat at the stalls"], then: ["A hackathon! I am putting your name down.", "Honest. You are on the food team then."] },
    { who: "Santosh", text: "Last year of engineering. Any promise?", replies: ["No backlogs", "One Goa trip"], then: ["Everyone heard that!", "It has been on the plan since first year."] }] },
];
