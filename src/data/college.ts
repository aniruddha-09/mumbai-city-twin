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
  Nikhil: ["#a8466b", "#2f3540"], Rushil: ["#4c5a66", "#2c4f7c"], Yash: ["#ef7d3b", "#2f3540"], "Sridhar Sir": ["#8fb1cc", "#3b3f46"],
};

export const ROLL_CALL: Chat = { who: "Sridhar Sir", text: "NLP lecture. Attendance first. Last roll number?", replies: ["Present!", "Present, and Nikhil too"], then: ["Good. On time for once.", "Nikhil is sitting right behind you."] };
/** After class: who waits in which room, and what they say. */
export type Visit = { floor: number; room: number; friend: string; task: string; chats: Chat[] };
export const VISITS: Visit[] = [
  { floor: 2, room: 0, friend: "Keshav", task: "Meet Keshav in the physics lab", chats: [
    { who: "Keshav", text: "Look at this pendulum. I make the string longer. What happens?", replies: ["It swings slower", "It swings faster"], then: ["Right. The time grows with the root of the length.", "Watch it. Slower! The time grows with the length."] },
    { who: "Keshav", text: "And with a heavier ball?", replies: ["Same time", "It swings slower"], then: ["Same time. Write that in the journal before the viva.", "No, the same time. The weight cancels out."] }] },
  { floor: 2, room: 3, friend: "Ashish", task: "Help Ashish in the chemistry lab", chats: [
    { who: "Ashish", text: "Titration. Acid in the flask, base from the burette. One drop of phenolphthalein. Which colour do we wait for?", replies: ["Light pink", "Blue"], then: ["Yes, and stop at the first light pink.", "Blue is litmus, bro. Light pink here."] },
    { who: "Ashish", text: "It is turning... now?", replies: ["Stop the drops!", "A little more"], then: ["Perfect. 9.8 ml, just like the book.", "Now it is dark pink. We say 9.8 ml anyway."] }] },
];
/** The teacher of the class, and what is written on the board. */
export const SIR = "Sridhar Sir", BOARD = { subject: "NLP", lines: ["Natural Language Processing", "tokens > embeddings > attention"] };
export const SCOLDING = ["What is going on here? Stop it, both of you!", "Final year, and fighting like first years? Go to class!", "One more time and your parents will be standing here."];

/** Everyone else in the college gets a random name out of these. */
export const FIRST = "Aarav Aditi Aditya Akash Akshay Amey Amruta Ananya Aniket Anjali Arjun Arya Atharva Bhavesh Chinmay Darshan Deepak Devika Dhruv Diya Gaurav Gauri Harsh Hrithik Isha Ishaan Janhvi Jay Kabir Karan Kartik Kavya Ketan Kiran Komal Kunal Lakshmi Madhura Mahesh Manasi Manav Meera Mihir Mrunal Nakul Neha Nidhi Nishant Omkar Pallavi Pooja Prachi Pranav Prathamesh Priya Rahul Riddhi Riya Rohan Rohit Rutuja Sagar Sakshi Samarth Sanika Sanket Shivam Shruti Shubham Siddhi Sneha Soham Sonal Sumit Swapnil Tanmay Tanvi Tejas Tushar Vaibhav Varun Vidhi Vikas Vinay Viraj Vishal Yukta Zoya".split(" ");
/** The names of girls among them, for how somebody is drawn. */
export const GIRLS = new Set("Aditi Amruta Ananya Anjali Devika Diya Gauri Isha Janhvi Kavya Komal Lakshmi Madhura Manasi Meera Mrunal Neha Nidhi Pallavi Pooja Prachi Priya Riddhi Riya Rutuja Sakshi Sanika Shruti Siddhi Sneha Sonal Tanvi Vidhi Yukta Zoya".split(" "));
export const LAST = "Patil Shinde Jadhav Pawar More Kadam Chavan Bhosale Gaikwad Naik Sawant Raut Mhatre Vaity Koli Tandel Gharat Joshi Kulkarni Deshpande Shah Mehta Patel Desai Yadav Singh Gupta Mishra Sharma Verma Khan Shaikh Pereira Dsouza Lopes Nair Iyer Shetty Pillai Reddy".split(" ");

/** Small talk with anyone in the college. */
export const TALKS: Omit<Chat, "who">[] = [
  { text: "Did you finish the assignment?", replies: ["Send me yours", "Which assignment?"], then: ["Change the variable names at least!", "Exactly. Same here."] },
  { text: "Is the lift working today?", replies: ["Yes, both", "Take the stairs"], then: ["Both? Must be an inspection.", "To the third floor? No chance."] },
  { text: "What is good in the canteen?", replies: ["Samosa pav", "Nothing after 2 o'clock"], then: ["With extra chutney. Obviously.", "Only the smell is left by then."] },
  { text: "My attendance is 74 percent. What now?", replies: ["Medical certificate", "Talk to sir"], then: ["My third fever this month.", "Sir has my number blocked."] },
  { text: "You are from final year, right? Any tip?", replies: ["Start projects early", "Sleep while you can"], then: ["Everyone says that. Nobody does it.", "Best advice I got in this college."] },
  { text: "Which train did you get this morning?", replies: ["The 8:10, by the door", "The slow one, with a seat"], then: ["A real Virar passenger. Respect.", "A seat? In this line? Teach me."] },
  { text: "Is there a lecture now?", replies: ["Yes, run!", "Mass bunk"], then: ["Not again!", "I like how you think."] },
  { text: "I have a viva in ten minutes.", replies: ["Say \"as per theory\"", "Smile and nod"], then: ["Works every time.", "I nodded my way through four semesters."] },
  { text: "Got any placement news?", replies: ["Aptitude test on Friday", "Still waiting"], then: ["Friday? Trains and boats problems again.", "Same. Chai?"] },
  { text: "Seen the cricket outside? They need one more player.", replies: ["I am going to play", "Too hot"], then: ["Hit one over the building!", "Fair. The shade under the tree is free."] },
];
/** When someone gets hit, and after it is over. */
export const ANGRY = ["What is your problem?", "You are finished now!", "Come outside! Oh, we are outside.", "Do you know who my brother is?"], SORE = ["Leave me alone.", "We are not talking.", "My jaw still hurts."];
export const RACE = { ask: "Everyone says you run for the Virar local every day. Race me! Past the porch, round the statue and back.", won: "Fine. You are faster. Tomorrow again!", lost: "Too slow! That train has left." };
