import { line as L, type Line } from "../game/lines";
import type { Friend } from "./my-life";

/** Shouted when the player walks into the traffic. */
export const DRIVERS: Line[] = [
  L("Driver", "Oye! Dekh ke chal na, hero!", "Hey! Watch where you walk, hero!", "ओए! देख के चल ना, हीरो!"), L("Driver", "Arre baba, side! Side de!", "Oh man, move! Move aside!", "अरे बाबा, साइड! साइड दे!"), L("Rickshaw", "Kay re, disat nahi ka?", "What is this, can you not see?", "काय रे, दिसत नाही का?"),
  L("Driver", "Footpath kis liye hai, bhai?", "What is the footpath for, brother?", "फुटपाथ किस लिए है, भाई?"), L("Rickshaw", "Arre bhidu, gaadi hai yeh, jhoola nahi!", "Brother, this is a vehicle, not a swing!", "अरे भिडू, गाड़ी है यह, झूला नहीं!"),
];

/** Everybody in the two stories who is not a friend from the building. All of them are made up. */
export const PEOPLE: Friend[] = [
  { name: "Inspector Jadhav", shirt: "#b99a5b", trousers: "#a8894c" }, { name: "Hawaldar Patil", shirt: "#b99a5b", trousers: "#a8894c" },
  { name: "Raka", shirt: "#17181a", trousers: "#7d1420" }, { name: "Bunty", shirt: "#c4262e", trousers: "#2a2c33" }, { name: "Pakya", shirt: "#e0a21f", trousers: "#2a2c33" },
  { name: "Seth", shirt: "#f4efe2", trousers: "#f4efe2" }, { name: "Mangya", shirt: "#6b3fa0", trousers: "#34383d" }, { name: "Ramu kaka", shirt: "#dfe6ea", trousers: "#8a7a5c" },
  { name: "Jugaad", shirt: "#8a5a2c", trousers: "#17181a" }, { name: "Kalia", shirt: "#8a5a2c", trousers: "#2a2c33" }, { name: "Chhotu", shirt: "#a06a35", trousers: "#2a2c33" },
  { name: "Kadam kaka", shirt: "#f4f4f2", trousers: "#5a4a3a" }, { name: "Didi", shirt: "#d6479a", trousers: "#3a2f6e" }, { name: "Doctor", shirt: "#ffffff", trousers: "#5b7f9a" },
];
