import { HOUSEHOLD } from "./bungalow";
import { LOOKS } from "./college";
import { FRIENDS, type Friend } from "./my-life";

/** The places of the roleplay. lon and lat are where the real one is, or where it would be. The nearest free piece of road gets it. */
export type Dish = { name: string; price: number };
export type Menu = { kitchen: string; dishes: Dish[] };
export type Kind = "colony" | "eat" | "cafe" | "shop" | "gym" | "club" | "hall" | "temple" | "studio" | "beach" | "park" | "home" | "house";
export type PlaceInfo = { id: string; name: string; /** On the board, if it is written in another way. */ sign?: string; note: string; kind: Kind; lon: number; lat: number; group: "Mine" | "Goregaon" | "Dates" | "Shops"; colour: string; ink?: string; menu?: Menu[] };
const m = (kitchen: string, ...dishes: [string, number][]): Menu => ({ kitchen, dishes: dishes.map(([name, price]) => ({ name, price })) });

const COFFEE = m("Coffee and tea", ["Cappuccino for two hearts", 240], ["Filter coffee", 90], ["Kulhad chai", 60], ["Hot chocolate", 180]), SWEET = m("To share", ["Chocolate lava cake", 220], ["Red velvet pastry", 190], ["Waffle with ice cream", 260]), BITES = m("Food", ["Cheese garlic bread", 180], ["White sauce pasta", 280], ["Paneer sandwich", 160], ["Margherita pizza", 320]);
const cafe = (id: string, name: string, lon: number, lat: number, colour: string, note: string): PlaceInfo => ({ id, name, lon, lat, colour, note, kind: "cafe", group: "Dates", menu: [COFFEE, BITES, SWEET] });

export const PLACES_OF_MINE: PlaceInfo[] = [
  { id: "colony", name: "BEST Colony", sign: "BEST COLONY", note: "Goregaon West. Your gang sits on the katta", kind: "colony", lon: 72.8395, lat: 19.1562, group: "Goregaon", colour: "#c4181f" },
  { id: "vasu", name: "Vasu's Sandwich", sign: "VASU'S SANDWICH CORNER", note: "S.V. Road, Jawahar Nagar", kind: "eat", lon: 72.8466, lat: 19.1615, group: "Goregaon", colour: "#1f7a3d", menu: [m("Sandwich", ["Vegetable grill", 110], ["Masala toast", 90], ["Cheese chilli grill", 150], ["Bombay club", 170]), m("To drink", ["Cold coffee", 90], ["Fresh lime soda", 50])] },
  { id: "tatus", name: "Tatu's", sign: "TATU'S", note: "Goregaon West", kind: "eat", lon: 72.8432, lat: 19.1586, group: "Goregaon", colour: "#d9480f", menu: [m("Snacks", ["Vada pav", 25], ["Misal pav", 90], ["Pav bhaji", 140], ["Chinese bhel", 80]), m("To drink", ["Cutting chai", 15], ["Kokum sharbat", 40])] },
  { id: "saikripa", name: "Sai Kripa Restaurant", sign: "SAI KRIPA RESTAURANT", note: "New Link Road", kind: "eat", lon: 72.8353, lat: 19.1608, group: "Goregaon", colour: "#a3131c", menu: [m("South Indian", ["Masala dosa", 95], ["Idli vada sambar", 80], ["Onion uttapam", 100]), m("Punjabi", ["Paneer butter masala", 210], ["Dal khichdi", 160], ["Butter naan", 45]), m("Chinese", ["Veg fried rice", 170], ["Hakka noodles", 170])] },
  { id: "prabodhan", name: "Prabodhan Krida Bhavan", sign: "PRABODHAN GOREGAON", note: "The sports ground in Siddharth Nagar", kind: "hall", lon: 72.8412, lat: 19.1592, group: "Goregaon", colour: "#1b4f9c" },
  { id: "filmistan", name: "Filmistan Studio", sign: "FILMISTAN", note: "The old film studio on S.V. Road", kind: "studio", lon: 72.8455, lat: 19.1572, group: "Goregaon", colour: "#5a2d82" },
  { id: "bada", name: "Bada Boss House", sign: "BADA BOSS", note: "Film City. Eight housemates, and only you can go in", kind: "house", lon: 72.8785, lat: 19.163, group: "Goregaon", colour: "#1a1030", ink: "#ffd35a" },
  { id: "ayyappa", name: "Ayyappa Temple, Bangur Nagar", sign: "SHREE AYYAPPA TEMPLE", note: "Eighteen steps and quiet bells", kind: "temple", lon: 72.8342, lat: 19.1637, group: "Goregaon", colour: "#c98a1b" },
  { id: "gym", name: "Ani's Gym", sign: "ANI'S GYM", note: "Private. Bench press, treadmill and dumbbells", kind: "gym", lon: 72.8398, lat: 19.1537, group: "Mine", colour: "#111317", ink: "#ffc917" },
  { id: "club", name: "Ani's Club", sign: "ANI'S CLUB", note: "Pool, table tennis, badminton, carrom, food and a dance bar", kind: "club", lon: 72.8378, lat: 19.1512, group: "Mine", colour: "#0d2b45", ink: "#ffd976", menu: [
    m("North Indian", ["Butter chicken and naan", 340], ["Paneer tikka", 260], ["Dal makhani", 220]), m("Maharashtrian", ["Puran poli", 90], ["Kolhapuri thali", 280], ["Sabudana khichdi", 90]), m("South Indian", ["Ghee roast dosa", 130], ["Appam and stew", 190]), m("Chinese", ["Schezwan noodles", 210], ["Veg manchurian", 190]), m("Italian", ["Wood oven pizza", 380], ["Penne arrabbiata", 300]), m("Mexican", ["Loaded nachos", 240], ["Paneer tacos", 260]), m("Japanese", ["Veg sushi roll", 420], ["Miso ramen", 390]), m("Mocktails", ["Blue lagoon", 160], ["Virgin mojito", 150])] },
  { id: "beach", name: "Ani's Beach", sign: "ANI'S BEACH", note: "Private. A big heart of roses, dolphins, and a cafe on the sand", kind: "beach", lon: 72.8323, lat: 19.1655, group: "Mine", colour: "#17708f", menu: [m("From the sea", ["Prawns koliwada", 280], ["Surmai fry", 320], ["Bombay duck, crisp", 220]), m("On the sand", ["Bhel puri", 40], ["Roasted corn", 30], ["Cheese fries", 150], ["Paneer tikka", 240]), m("Chilled", ["Coconut water", 60], ["Watermelon juice", 90], ["Mango milkshake", 130], ["Two straws, one falooda", 180])] },
  { id: "park", name: "Ani's Waterpark", sign: "ANI'S WATERPARK", note: "Three big slides, five water games and a food court", kind: "park", lon: 72.8401, lat: 19.1495, group: "Mine", colour: "#0aa3c2", menu: [m("Hot", ["Maggi in the rain", 70], ["Pav bhaji", 140], ["Cheese corn", 90], ["Chole bhature", 150]), m("Quick", ["Veg frankie", 90], ["French fries", 100], ["Samosa, two", 40], ["Margherita pizza", 260]), m("Cold", ["Barf ka gola", 40], ["Mango lassi", 90], ["Kulfi", 60], ["Cold coffee", 90])] },
  { id: "flowers", name: "Phool Aur Bot", sign: "PHOOL AUR BOT", note: "Flower shop", kind: "shop", lon: 72.8436, lat: 19.1528, group: "Shops", colour: "#c2457a", menu: [m("Flowers", ["Red roses", 150], ["Mogra gajra", 40], ["Sunflowers", 180], ["Orchids", 400])] },
  { id: "gifts", name: "Dil Se Gifts", sign: "DIL SE GIFTS", note: "Gift shop", kind: "shop", lon: 72.8428, lat: 19.1555, group: "Shops", colour: "#7a3fa0", menu: [m("Gifts", ["Teddy bear", 350], ["Box of chocolates", 250], ["Couple bracelets", 499], ["Handmade card", 60], ["Perfume", 799], ["Diamond ring", 3000])] },
  { id: "bot", name: "Bot's home", sign: "BOT'S HOME", note: "Pick Bot up here", kind: "home", lon: 72.8412, lat: 19.1532, group: "Dates", colour: "#e0567a" },
  cafe("cafe1", "Chai & Chemistry", 72.8385, 19.1632, "#8a4b2a", "Goregaon West"), cafe("cafe2", "Moonlight Mug", 72.8354, 19.1575, "#27345e", "Link Road, Goregaon"), cafe("cafe3", "Rooftop Raat", 72.8445, 19.1835, "#4a2545", "Malad"), cafe("cafe4", "Sea You Soon", 72.8265, 19.107, "#17708f", "Juhu"), cafe("cafe5", "Cutting Love", 72.829, 19.06, "#b5312c", "Bandra"), cafe("cafe6", "The Monsoon Table", 72.8175, 19.01, "#2f6f5e", "Worli"), cafe("cafe7", "Two Straws", 72.8238, 18.9405, "#d98324", "Marine Drive"), cafe("cafe8", "Lakeside Latte", 72.905, 19.122, "#3b6ea5", "Powai"),
];
export const placeOf = (id: string) => PLACES_OF_MINE.find((p) => p.id === id)!;
/** Shops along the front of BEST Colony, from the left. */
export const COLONY_SHOPS: [name: string, paper: string, ink: string][] = [["RAMESH FAST FOOD", "#ffc917", "#17181a"], ["KIRANA & GENERAL", "#1f7a3d", "#ffffff"], ["MEDICAL", "#ffffff", "#c4181f"], ["DAIRY · DOODH DAHI", "#1b4f9c", "#ffffff"], ["ARVIND SAI RESTAURANT", "#a3131c", "#ffe9b8"], ["SALON", "#111317", "#ffffff"], ["STATIONERY & XEROX", "#17708f", "#ffffff"], ["LAUNDRY · ISTRI", "#7a3fa0", "#ffffff"]];
/** Food at the shop in the colony. */
export const COLONY_MENU: Menu[] = [m("Ramesh Fast Food", ["Vada pav", 20], ["Samosa pav", 25], ["Schezwan dosa", 90], ["Manchurian", 80])];

/** Bot, and the friends who can come along. from is where they hang out. */
export const BOT: Friend = { name: "Bot", shirt: "#e0567a", trousers: "#27345e" };
export const GANG = ["Krish", "Anand", "Vedant", "Neel", "Shahbuddin", "Prathamesh", "Prashil"], COLLEGE = ["Rishiraj", "Keshav", "Ashish", "Santosh", "Sahil"];
/** People who work in these places. They stay where they are. */
export const STAFF: Friend[] = [{ name: "DJ Bunty", shirt: "#ff2e88", trousers: "#111317" }, { name: "Trainer Rocky", shirt: "#d9480f", trousers: "#111317" }, { name: "Coach Rane", shirt: "#ffffff", trousers: "#1b4f9c" }];
/** Guests of the club: six on the dance floor, then four at the pool. */
export const GUESTS: Friend[] = [["Joel", "#17708f"], ["Tara", "#c2457a"], ["Imran", "#1f7a3d"], ["Sneha", "#d98324"], ["Farhan", "#5a2d82"], ["Riya", "#a3131c"], ["Omkar", "#2f6f5e"], ["Pooja", "#e9e4da"], ["Dhruv", "#1b4f9c"], ["Kavya", "#f2b134"]].map(([name, shirt]) => ({ name, shirt, trousers: "#27323a" }));
const LONG_HAIR = ["Bot", "Mummy", "Tara", "Sneha", "Riya", "Pooja", "Kavya"];
/** What somebody wears. */
/** The player on the Bullet, on the big day. */
export const GROOM = "Groom";
export function clothes(name: string) { if (name[0] === "#") return { shirt: name.slice(0, 7), trousers: "#2c4f7c", woman: name.length > 7 }; if (name === GROOM) return { shirt: "#f3ead2", trousers: "#f3ead2", woman: false }; const f = [BOT, ...FRIENDS, ...STAFF, ...GUESTS, ...HOUSEHOLD].find((p) => p.name === name), l = LOOKS[name]; return { shirt: f?.shirt ?? l?.[0] ?? "#ffffff", trousers: f?.trousers ?? l?.[1] ?? "#2f3540", woman: LONG_HAIR.includes(name) }; }
/** Hearts for each present. */
export const PRESENTS: Record<string, number> = { "Red roses": 9, "Mogra gajra": 8, Sunflowers: 7, Orchids: 10, "Teddy bear": 9, "Box of chocolates": 8, "Couple bracelets": 12, "Handmade card": 11, Perfume: 10 };
/** What one wants to have done. */
export const DIARY: [id: string, text: string][] = [["bot", "Pick up Bot from home"], ["flowers", "Give Bot flowers"], ["gift", "Give Bot a present"], ["cafe", "A date in a cafe"], ["beach", "Sit by the sea with Bot"], ["mummy", "Bring Bot home to Mummy"], ["gang", "Bot meets the Goregaon gang"], ["college", "Bot meets the college friends"], ["swim", "Win a swimming race"], ["tennis", "Win at table tennis"], ["badminton", "Win at badminton"], ["carrom", "Win at carrom"], ["dance", "Set the dance floor on fire"], ["gym", "Finish a set at Ani's Gym"], ["photo", "A photo at the big red heart"], ["family", "Take Mummy out for the day"], ["slide", "Come down a big slide at Ani's Waterpark"], ["waves", "Jump every wave you can"], ["tubes", "Win the tube race"], ["balloon", "Win a water balloon fight"], ["volley", "Win at water volleyball"], ["rain", "Dance in the rain"], ["heart", "Tell Bot what you feel"], ["proposal", "Ask Bot the big question"], ["baraat", "Dance in your own baraat"], ["wedding", "Marry Bot at Ani's Beach"]];
