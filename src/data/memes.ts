import { line as L, type Line } from "../game/lines";

/** What a meme is about. */
export type Mood = "bump" | "fast" | "offroad" | "drive" | "train" | "missed" | "stuck" | "crowd" | "hit" | "tired" | "idle" | "food" | "dog" | "win" | "lose" | "fight" | "fail";
/** Who is on the picture. All of them are drawn for this game. */
export type Face = "cat" | "pigeon" | "buffalo" | "dog" | "crow" | "vada" | "chai" | "auto";
/** The sound that goes with it. All of them are made in the browser. */
export type Sting = "boom" | "sad" | "scratch" | "fanfare" | "crickets" | "bell" | "rise" | "boing";
export type Meme = { mood: Mood; face: Face; top: string; bottom: string; sting: Sting; line: Line };
const M = (mood: Mood, face: Face, sting: Sting, top: string, bottom: string, en: string, hi: string): Meme => ({ mood, face, sting, top, bottom, line: L("Meme", `${top} ${bottom}`, en, hi) });

/** Jokes that pop up in the games, each with a sound and a voice. The words are written for this game. */
export const MEMES: Meme[] = [
  M("bump", "buffalo", "boom", "BUMPER GAYA", "IZZAT BHI GAYI", "The bumper is gone, and so is the respect.", "बंपर गया, इज़्ज़त भी गई।"),
  M("bump", "cat", "scratch", "BRAKE KIDHAR HAI?", "SHAYAD GHAR PE", "Where is the brake? Maybe at home.", "ब्रेक किधर है? शायद घर पे।"),
  M("bump", "auto", "boing", "MAINE NAHI THOKA", "DEEWAR BEECH MEIN AAYI", "I did not hit it, the wall came in between.", "मैंने नहीं ठोका, दीवार बीच में आई।"),
  M("fast", "pigeon", "rise", "ITNA FAST?", "PETROL FREE HAI KYA?", "So fast? Is petrol free?", "इतना फ़ास्ट? पेट्रोल फ़्री है क्या?"),
  M("fast", "cat", "rise", "HAWA MEIN BAAL", "ZAMEEN PE CHALAAN", "Hair in the wind, fine on the ground.", "हवा में बाल, ज़मीन पे चालान।"),
  M("offroad", "buffalo", "boing", "YEH ROAD NAHI", "MERA GHAR HAI", "This is not a road, it is my home.", "यह रोड नहीं, मेरा घर है।"),
  M("offroad", "crow", "scratch", "GOOGLE BOLA LEFT", "BHAI NE KHET LIYA", "The map said left, and he took the field.", "मैप बोला लेफ़्ट, भाई ने खेत लिया।"),
  M("drive", "cat", "fanfare", "AAJ APUN", "KHUD KA DRIVER HAI", "Today I am my own driver.", "आज अपुन, ख़ुद का ड्राइवर है।"),
  M("drive", "pigeon", "fanfare", "SEAT BELT LAGA", "MUMMY DEKH RAHI HAI", "Put on the seat belt, Mummy is watching.", "सीट बेल्ट लगा, मम्मी देख रही है।"),
  M("train", "crow", "boom", "PATRI PE KAUN CHALTA HAI?", "TU CHALTA HAI", "Who walks on the tracks? You do.", "पटरी पे कौन चलता है? तू चलता है!"),
  M("missed", "pigeon", "sad", "STATION AAYA", "STATION GAYA", "The station came, the station went.", "स्टेशन आया, स्टेशन गया।"),
  M("missed", "vada", "sad", "UTARNA THA DADAR", "AB VIRAR DEKH LE", "You wanted Dadar, now go and see Virar.", "उतरना था दादर, अब विरार देख ले।"),
  M("stuck", "buffalo", "crickets", "TRAIN RUKI HAI", "ZINDAGI JAISI", "The train has stopped, just like life.", "ट्रेन रुकी है, ज़िंदगी जैसी।"),
  M("crowd", "vada", "boing", "SEAT MILI?", "SAPNE MEIN MILI", "Did you get a seat? In my dreams.", "सीट मिली? सपने में मिली।"),
  M("crowd", "cat", "boing", "EK PAIR ANDAR", "EK PAIR BHAGWAN KE BHAROSE", "One foot inside, the other in God's hands.", "एक पैर अंदर, एक पैर भगवान भरोसे।"),
  M("hit", "auto", "scratch", "HORN DIYA THA", "INVITATION NAHI", "That was a horn, not an invitation.", "हॉर्न दिया था, इन्विटेशन नहीं।"),
  M("hit", "buffalo", "boom", "ROAD PE MAIN CHALOON", "TU NAHI", "I walk on the road, not you.", "रोड पे मैं चलूँ, तू नहीं।"),
  M("tired", "dog", "sad", "BATTERY 2 PERCENT", "CHARGER: VADA PAV", "Battery at two percent. Charger: vada pav.", "बैटरी दो पर्सेंट। चार्जर, वड़ा पाव।"),
  M("idle", "pigeon", "crickets", "SOCH RAHA HAI", "YA HANG HO GAYA?", "Is he thinking, or did he freeze?", "सोच रहा है, या हैंग हो गया?"),
  M("idle", "chai", "crickets", "KHADA KYUN HAI?", "CHAI AAYEGI KYA?", "Why are you standing here? Is chai coming?", "खड़ा क्यों है? चाय आएगी क्या?"),
  M("food", "vada", "fanfare", "DIET KAL SE", "PAKKA. PROMISE.", "The diet starts tomorrow. Promise.", "डाइट कल से। पक्का। प्रॉमिस।"),
  M("dog", "dog", "fanfare", "MAALIK AAYA!", "BISCUIT LAAYA?", "Master is home! Did you bring biscuits?", "मालिक आया! बिस्किट लाया?"),
  M("dog", "dog", "boing", "PAANCH MINUTE GAYA THA", "MUJHE LAGA PAANCH SAAL", "You were gone five minutes. It felt like five years.", "पाँच मिनट गया था, मुझे लगा पाँच साल।"),
  M("win", "cat", "fanfare", "HO GAYA!", "AB PARTY KAUN DEGA?", "Done! Now who gives the party?", "हो गया! अब पार्टी कौन देगा?"),
  M("win", "auto", "fanfare", "TIME PE PAHUNCHA", "BOSS KO SHAK HO GAYA", "He came on time, and now the boss is suspicious.", "टाइम पे पहुँचा, बॉस को शक हो गया।"),
  M("lose", "buffalo", "sad", "PLAN MAST THA", "BAS HUA NAHI", "The plan was great, it just did not happen.", "प्लान मस्त था, बस हुआ नहीं।"),
  M("lose", "chai", "sad", "KOI BAAT NAHI", "CHAI PEE, PHIR SE", "Never mind. Drink chai, and again.", "कोई बात नहीं। चाय पी, फिर से।"),
  M("fight", "crow", "boom", "MAAR KHAYI?", "NAHI, PRASAD THA", "Were you beaten? No, it was a blessing.", "मार खाई? नहीं, प्रसाद था।"),
  M("fail", "crow", "boom", "SAHI PAKDE HAIN", "PAR GALAT GHAR", "Well caught, but in the wrong house.", "सही पकड़े हैं, पर ग़लत घर।"),
  M("fail", "pigeon", "scratch", "GALAT PATA", "SAHI ATTITUDE", "Wrong address, right attitude.", "ग़लत पता, सही एटीट्यूड।"),
];
/** The big boards over the roads. */
export const POSTERS: { face: Face; top: string; bottom: string }[] = [
  { face: "auto", top: "SPEED KAM KAR BHAI", bottom: "CHAI THANDI NAHI HO RAHI" }, { face: "buffalo", top: "GADDHA NAHI HAI", bottom: "SWIMMING POOL HAI" }, { face: "cat", top: "5 MIN MEIN PAHUNCHA", bottom: "(ABHI NAHA RAHA HAI)" }, { face: "pigeon", top: "BALCONY TERI", bottom: "FLAT MERA" },
  { face: "vada", top: "SALAD KYA HOTA HAI?", bottom: "VADA PAV KHA" }, { face: "crow", top: "PARKING MILI?", bottom: "HAAN, SAPNE MEIN" }, { face: "dog", top: "HORN MAT BAJA", bottom: "MAIN SO RAHA HOON" }, { face: "chai", top: "MONDAY KA ILAAJ", bottom: "EK CUTTING" },
  { face: "cat", top: "LAMBU GINI KA AVERAGE", bottom: "PAPA SE MAT POOCHNA" }, { face: "pigeon", top: "SIGNAL GREEN HUA", bottom: "PEECHE WALE NE BATAYA" }, { face: "buffalo", top: "BMC WALE BHAIYA", bottom: "YEH ROAD KAB BANEGA?" }, { face: "auto", top: "METER SE CHALEGA?", bottom: "MOOD SE CHALEGA" },
];
