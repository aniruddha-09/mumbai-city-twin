import type { Tale } from "./my-life";

/** The words of the ten days before visarjan. Everything here can be edited without knowing the code. */
export const DAYS_LEFT = 10;
export const WEEK = ["Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/** Who you spend time with, and what they do for you. */
export const CIRCLES = {
  building: { name: "Krish, Anand, Vedant", good: "They come to every fight", bad: "They stay at home" },
  boys: { name: "Neel and the boys", good: "They come to every fight", bad: "Only Neel still comes" },
  rishiraj: { name: "Rishiraj", good: "Comes from Vasai to help you", bad: "Is busy with the exam" },
  dogs: { name: "Nora and Simba", good: "They help to find people", bad: "They are angry with you" },
  office: { name: "The office", good: "Boss leaves you alone", bad: "Boss is coming for you" },
} as const;
export type Circle = keyof typeof CIRCLES;

export const SKY = {
  normal: { name: "Clear sky", note: "A normal day." },
  rain: { name: "Heavy rain", note: "Hindmata, Milan Subway and Andheri Subway are under water. Autos crawl." },
  bad: { name: "Train trouble", note: "Some trains break down on the way." },
} as const;

export const OPENING = [
  { who: "Neel", text: "Ganpati is here! Ten days, then we take Bappa to the sea at Aksa. Everybody has to come." },
  { who: "Parth", text: "Some boys at the Malad back road are troubling me. Can you come tonight?" },
];
/** Said when you have not seen somebody for too long. The last one is for when nothing is left. */
export const MISSED: Record<Circle, [string, string]> = {
  building: ["Anand: You have no time for chai any more?", "Vedant: Forget it. Call us when you remember our names."],
  boys: ["Parth: Bro, are you alive?", "Prashil: Fight your fights alone then."],
  rishiraj: ["Rishiraj: You missed the lecture again. The exam is close.", "Rishiraj: I found another study partner."],
  dogs: ["Your sister: Nora sits at the door every evening.", "Your sister: Simba bit your old shoe. I let him."],
  office: ["Boss: Where is the report?", "Boss: You do not come to the office? Then the office comes to you."],
};
/** What to do with a leader who has lost. */
export const MERCY = {
  ask: "{leader} is sitting on the ground. What now?",
  invite: { text: "Come to our visarjan", note: "₹{price} for the food. They will walk with you on the last day." },
  shame: { text: "Say sorry, in front of everyone", note: "The boys love it. {leader} will not forget it." },
  invited: "{leader}: You beat us, and then you feed us? Fine. We will bring the drums.", shamed: "{leader}: Laugh today. The visarjan is not over yet.",
};
export const TAKEN = { who: "Neel", text: "Krish went out two hours ago and his phone is off. {leader} was seen near the building." };
export const SAVED = "Krish: Best friends in the world. I am never going out alone again.";
export const LOST = "Krish: They left me in Pune. I am on a bus. I need two days of sleep.";

const trip = (id: string, name: string, note: string, to: string, done: string, after: string): Omit<Tale, "start" | "from"> => ({ id, name, note, money: 0, done, after, third: "arrive with some energy left", stages: [{ to, by: 0 }] });
/** Things to get for the last day. */
export const SHOPPING = {
  flowers: { price: 80, tale: trip("flowers", "Flowers from Dadar", "The biggest flower market in Mumbai. Petals for the whole way to the sea.", "flowers", "Six bags of flowers!", "Marigold and roses for the last day. The whole train smelled of them.") },
  dhol: { price: 150, tale: trip("dhol", "Dhol from Lalbaug", "The best drummers live there. Pay them today, and they come on the last day.", "dhol", "The dhol is booked!", "Twelve drummers will come to Aksa. They already gave you a headache.") },
};

/** The last evening, on the beach. */
export const FINALE = {
  hello: { who: "Neel", text: "Ten days. Look at how many people came.", replies: ["All for Bappa", "Where is the chai?"] as [string, string], then: ["All for Bappa. Wait, who is that over there?", "After. Wait, who is that over there?"] as [string, string] },
  calm: { who: "Neel", text: "Nobody came to stop us. Not one stick today. Come, take Bappa to the water." },
  threat: "This visarjan stops here!", shouts: ["Neel: Keep them away from Bappa!", "Anand: Not today!", "Shahbuddin: Behind the truck!", "Prathamesh: Protect the drums!", "Parth: For ten days of modaks!"],
  beaten: "Okay! Okay. Can we... can we also come to the water?", yes: { who: "Neel", text: "Everybody can come. It is Bappa's day." }, boast: "Pack up your drums. No sea for you today.",
  chants: ["Ganpati Bappa...", "Mangal Murti...", "Pudhchya varshi..."], answers: ["MORYA!", "MORYA!", "LAVKAR YA!"], home: { who: "Neel", text: "Come early next year, Bappa." },
  task: "Take Bappa to the sea", guard: "Keep them away from Bappa!",
};
/** How the ten days can end. The first one that fits is taken. */
export const ENDINGS = {
  sea: { title: "The sea had to wait", text: "They stopped you on the sand. Late in the night, when all of them had gone, eight fishermen helped you carry Bappa into the water. Nobody took a photo." },
  all: { title: "All of Mumbai walked", text: "Every gang, one truck, no sticks. People still ask who organised it. Nobody believes that it started with one building in Goregaon." },
  peace: { title: "Not one stick", text: "Ten days in Mumbai, and on the last evening nobody was angry with you. Even the police only danced." },
  king: { title: "King of Mumbai", text: "Nearly all of the city is yours, and the yellow flag is on one ground after the other. They were afraid of you, and they came anyway." },
  friends: { title: "They came to help", text: "The people you once fought stood next to you on the beach. The others looked at your side, and then at their own, and ran." },
  alone: { title: "A small visarjan", text: "Only a few of you were there. But they were the ones who always come, and Bappa reached the sea." },
  bappa: { title: "Bappa reached the sea", text: "A little sand in every shoe, a few new scars, and a very good evening. Same time next year." },
} as const;
export type EndingId = keyof typeof ENDINGS;
