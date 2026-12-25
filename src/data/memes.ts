import { line as L, type Line } from "../game/lines";

/** What a meme is about. */
export type Mood = "bump" | "fast" | "offroad" | "drive" | "train" | "missed" | "stuck" | "crowd" | "hit" | "tired" | "idle" | "food" | "dog" | "win" | "lose" | "fight" | "fail";
/** Who is on the picture. All of them are drawn for this game. */
export type Face = "cat" | "pigeon" | "buffalo" | "dog" | "crow" | "vada" | "chai" | "auto" | "guard" | "croissant" | "tomato";
/** The sound that goes with it. All of them are made in the browser. */
export type Sting = "boom" | "sad" | "scratch" | "fanfare" | "crickets" | "bell" | "rise" | "boing";
export type Meme = { mood: Mood; face: Face; top: string; bottom: string; sting: Sting; line: Line };
const M = (mood: Mood, face: Face, sting: Sting, top: string, bottom: string, en: string, hi: string): Meme => ({ mood, face, sting, top, bottom, line: L("Meme", `${top} ${bottom}`, en, hi) });

/** The memes everybody in India sent around from 2023 to 2026. Only the words are taken over: the pictures are drawn here, and the voice is the one of the game. */
export const MEMES: Meme[] = [
  M("bump", "buffalo", "sad", "MOYE", "MOYE", "Moye Moye, 2023: when it all goes wrong in slow motion.", "मोये मोये।"),
  M("bump", "crow", "boom", "GROUT", "BHAR DENGE", "Grout bhar denge, 2026: \"We will fill it with grout.\"", "ग्राउट भर देंगे।"),
  M("bump", "cat", "boom", "HEY PRABHU", "YEH KYA HUA?", "Hey Prabhu, 2023: \"Oh Lord, what has happened?\"", "हे प्रभु! यह क्या हुआ?"),
  M("fast", "cat", "rise", "JUST LOOKING", "LIKE A WOW", "Just looking like a wow, 2023.", "सो ब्यूटीफ़ुल, सो एलिगेंट, जस्ट लुकिंग लाइक अ वाओ!"),
  M("fast", "auto", "rise", "CHIN TAPAK", "DUM DUM", "Chin tapak dum dum, 2024.", "चिन टपाक डम डम!"),
  M("offroad", "buffalo", "boing", "HEY PRABHU", "YEH KYA HUA?", "Hey Prabhu, 2023: \"Oh Lord, what has happened?\"", "हे प्रभु! यह क्या हुआ?"),
  M("offroad", "pigeon", "scratch", "MOYE", "MOYE", "Moye Moye, 2023.", "मोये मोये।"),
  M("drive", "auto", "fanfare", "KRRISH KA GAANA", "SUNEGA?", "Krrish ka gaana sunega, 2026: \"Want to hear the Krrish song?\"", "कृष का गाना सुनेगा?"),
  M("drive", "cat", "fanfare", "SO BEAUTIFUL SO ELEGANT", "JUST LOOKING LIKE A WOW", "Just looking like a wow, 2023.", "सो ब्यूटीफ़ुल, सो एलिगेंट, जस्ट लुकिंग लाइक अ वाओ!"),
  M("train", "crow", "boom", "HEY PRABHU", "YEH KYA HUA?", "Hey Prabhu, 2023: \"Oh Lord, what has happened?\"", "हे प्रभु! यह क्या हुआ?"),
  M("missed", "pigeon", "sad", "MOYE", "MOYE", "Moye Moye, 2023. Your station is behind you.", "मोये मोये।"),
  M("stuck", "chai", "crickets", "6 7", "6 7", "6-7, 2025. Nobody knows what it means.", "सिक्स सेवन!"),
  M("crowd", "vada", "boing", "MERI BODY MEIN", "SENSATIONS", "Meri body mein sensations, 2025: \"Sensations in my body\".", "मेरी बॉडी में सेंसेशन्स हो रहे हैं।"),
  M("hit", "auto", "scratch", "CHIN TAPAK", "DUM DUM", "Chin tapak dum dum, 2024.", "चिन टपाक डम डम!"),
  M("hit", "buffalo", "boom", "MERI BODY MEIN", "SENSATIONS", "Meri body mein sensations, 2025.", "मेरी बॉडी में सेंसेशन्स हो रहे हैं।"),
  M("tired", "chai", "sad", "JUICE", "PILA DO", "Juice pila do, 2024: \"Give me some juice.\"", "जूस पिला दो।"),
  M("tired", "guard", "sad", "VISHAL MEGA MART", "SECURITY GUARD", "The dream job of 2025.", "विशाल मेगा मार्ट सिक्योरिटी गार्ड।"),
  M("idle", "dog", "crickets", "JUST A", "CHILL GUY", "Chill guy, 2024.", "जस्ट अ चिल गाय।"),
  M("idle", "guard", "crickets", "VISHAL MEGA MART", "SECURITY GUARD", "The dream job of 2025.", "विशाल मेगा मार्ट सिक्योरिटी गार्ड।"),
  M("food", "tomato", "fanfare", "AHA TAMATAR", "BADE MAZEDAAR", "Aha tamatar bade mazedaar, 2024: \"Oh, tomatoes, so tasty!\"", "आहा! टमाटर बड़े मज़ेदार!"),
  M("food", "croissant", "boing", "CROISSANT?", "PRASHANT!", "Prashant, 2025: how to say croissant.", "प्रशांत!"),
  M("dog", "dog", "fanfare", "WAAH SHAMPY", "WAAH", "Waah Shampy waah, 2025.", "वाह शैम्पी, वाह!"),
  M("win", "cat", "fanfare", "EE SALA", "CUP NAMDU", "Ee sala cup namdu, 2025: \"This year the cup is ours.\"", "ई साला कप नमदू!"),
  M("win", "dog", "fanfare", "WAAH SHAMPY", "WAAH", "Waah Shampy waah, 2025.", "वाह शैम्पी, वाह!"),
  M("lose", "buffalo", "sad", "MOYE", "MOYE", "Moye Moye, 2023.", "मोये मोये।"),
  M("lose", "crow", "boom", "HEY PRABHU", "YEH KYA HUA?", "Hey Prabhu, 2023: \"Oh Lord, what has happened?\"", "हे प्रभु! यह क्या हुआ?"),
  M("fight", "crow", "boom", "CHIN TAPAK", "DUM DUM", "Chin tapak dum dum, 2024.", "चिन टपाक डम डम!"),
  M("fail", "crow", "boom", "GROUT", "BHAR DENGE", "Grout bhar denge, 2026.", "ग्राउट भर देंगे।"),
  M("fail", "pigeon", "scratch", "6 7", "6 7", "6-7, 2025. Nobody knows what it means.", "सिक्स सेवन!"),
];
/** The big boards over the roads. */
export const POSTERS: { face: Face; top: string; bottom: string }[] = [
  { face: "cat", top: "SO BEAUTIFUL SO ELEGANT", bottom: "JUST LOOKING LIKE A WOW" }, { face: "tomato", top: "AHA TAMATAR", bottom: "BADE MAZEDAAR" }, { face: "guard", top: "VISHAL MEGA MART", bottom: "SECURITY GUARD" }, { face: "buffalo", top: "MOYE", bottom: "MOYE" },
  { face: "croissant", top: "CROISSANT?", bottom: "PRASHANT!" }, { face: "dog", top: "JUST A", bottom: "CHILL GUY" }, { face: "auto", top: "CHIN TAPAK", bottom: "DUM DUM" }, { face: "chai", top: "JUICE", bottom: "PILA DO" },
  { face: "vada", top: "MERI BODY MEIN", bottom: "SENSATIONS" }, { face: "crow", top: "HEY PRABHU", bottom: "YEH KYA HUA?" }, { face: "pigeon", top: "6 7", bottom: "6 7" }, { face: "auto", top: "KRRISH KA GAANA", bottom: "SUNEGA?" },
];
