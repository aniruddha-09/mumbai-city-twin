import { line as L, type Line } from "../game/lines";
import type { Dog, Friend } from "./my-life";

/** The player's own house, across the road from Siddhivinayak. */
export const VILLA = { name: "Yadav Villa", mummy: "Mummy" };
export const PUPS: Dog[] = [{ name: "Laddu", coat: "#e0a558", chest: "#fff1d8", pace: 0.5 }, { name: "Jalebi", coat: "#f3ece0", chest: "#c98f4e", pace: 0.56 }];
export const HOUSEHOLD: Friend[] = [{ name: "Mummy", shirt: "#b0306a", trousers: "#b0306a" }, { name: "Guard Sawant", shirt: "#27416b", trousers: "#1b2433" }, { name: "Guard More", shirt: "#27416b", trousers: "#1b2433" }];
export const SALUTES: Line[] = [
  L("Guard Sawant", "Salaam saab! Gate khula hai, gaadi chamak rahi hai.", "Salute, sir! The gate is open and the car is shining.", "सलाम साब! गेट खुला है, गाड़ी चमक रही है।"),
  L("Guard More", "Saab aale, saab aale! Sagla theek aahe.", "Sir is here, sir is here! All is well.", "साब आले, साब आले! सगळं ठीक आहे।"),
  L("Guard Sawant", "Saab, ek kabutar aaya tha. Maine ID maang li.", "Sir, a pigeon came. I asked it for its ID.", "साब, एक कबूतर आया था। मैंने आई डी मांग ली।"),
  L("Guard More", "Kaal ratri manjar aali hoti, saab. Entry register madhye sahi keli.", "A cat came last night, sir. It signed the entry register.", "काल रात्री मांजर आली होती, साब। एंट्री रजिस्टर मध्ये सही केली।"),
];
/** What Mummy says, one after the other, whenever she is asked. */
export const MUMMY: Line[] = [
  L("Mummy", "Aa gaya mera beta! Pehle khaana kha, phir gaadi chala.", "My child is home! Eat first, then drive.", "आ गया मेरा बेटा! पहले खाना खा, फिर गाड़ी चला।"),
  L("Mummy", "Itni gaadiyan hain, par doodh lene paidal jaata hai koi?", "So many cars, and still nobody goes to buy milk?", "इतनी गाड़ियाँ हैं, पर दूध लेने कोई नहीं जाता।"),
  L("Mummy", "Sharma ji ka beta cycle se jaata hai. Fit bhi hai.", "Sharma ji's son goes by cycle. He is also fit.", "शर्मा जी का बेटा साइकिल से जाता है। फिट भी है।"),
  L("Mummy", "Phone rakh, aankhein kharab ho jayengi. Aur fan band kar.", "Put the phone away, it ruins your eyes. And switch off the fan.", "फ़ोन रख, आँखें ख़राब हो जाएँगी। और पंखा बंद कर।"),
  L("Mummy", "Aaram kar rahi hoon beta. Chai rakhi hai, garam kar le.", "I am resting, dear. There is chai, warm it up.", "आराम कर रही हूँ बेटा। चाय रखी है, गरम कर ले।"),
];
/** The little story of the first visit. */
export const ERRAND = {
  ask: L("Mummy", "Beta, station se garam jalebi la de. Koi bhi gaadi le ja, par dheere!", "Dear, bring me hot jalebi from the station. Take any vehicle, but slowly!", "बेटा, स्टेशन से गरम जलेबी ला दे। कोई भी गाड़ी ले जा, पर धीरे!"),
  thanks: L("Mummy", "Garam hai! Mera beta sabse achha. Yeh le paanch sau, petrol daal.", "They are hot! My child is the best. Here is five hundred, buy petrol.", "गरम है! मेरा बेटा सबसे अच्छा। यह ले पाँच सौ, पेट्रोल डाल।"),
  price: 60, gift: 500,
};
/** Where the free ride goes afterwards. */
export const TOUR: { name: string; lon: number; lat: number }[] = [
  { name: "Aksa beach", lon: 72.7985, lat: 19.186 }, { name: "Bandra, by the sea", lon: 72.8205, lat: 19.0545 }, { name: "Shivaji Park", lon: 72.8385, lat: 19.0285 }, { name: "Marine Drive", lon: 72.8236, lat: 18.9438 }, { name: "Gateway of India", lon: 72.8335, lat: 18.9225 },
];
