import type { Chat, Friend } from "./my-life";

/** Friends who are already at the back road when the matter starts. The others come on the scooties. */
export const THERE = ["Neel", "Shahbuddin", "Parth", "Prathamesh", "Prashil"];
/** The other group. Made up. */
export const RIVALS: Friend[] = ["Bunty", "Pintu", "Monty", "Guddu", "Jaggu", "Lucky", "Bablu", "Raka", "Golu"].map((name, i) => ({ name, shirt: ["#c4262e", "#a81e2a", "#d63b34"][i % 3], trousers: ["#4a4d55", "#2a2c33"][i % 2] }));
export const INSPECTOR: Friend = { name: "Inspector", shirt: "#b99a5b", trousers: "#a8894c" };
export const LINES = {
  hello: { who: "Krish", text: "Neel called. Some boys are troubling Parth at the back road. Everyone is going. Drive!" },
  start: [
    { who: "Raka", text: "Oh, so you called your whole building?", replies: ["Only half came", "Say sorry to Parth"], then: ["Half? Doesn't matter. We are nine.", "Sorry? Us? Never heard that word."] },
    { who: "Shahbuddin", text: "They took Parth's seat, his chai and his phone. Now what?", replies: ["Pick up the sticks!", "Ask them one last time"], then: ["That is what I was waiting for!", "I asked three times. Sticks!"] },
  ] as Chat[],
  shouts: ["Prashil: Take fruit from the cart!", "Neel: Behind you!", "Prathamesh: Not the watermelon, it is expensive!", "Vendor: Who is paying for my bananas?", "Anand: This one is mine!", "Vedant: My new shirt!", "Parth: Give my phone back!"],
  siren: "Neel: POLICE! Run to the scooty! Everyone to Siddhivinayak!", up: "Krish: Get up, get up!", ride: "Krish: Go go go! Hold Fast!", close: ["Krish: They are right behind us!", "Krish: Faster, bro!", "Krish: Don't look back!"], away: "Krish: We are losing them!",
  home: { who: "Neel", text: "They went straight! Nobody saw us. We won!" }, last: { who: "Parth", text: "And I got my phone back. Chai is on me." }, hide: { who: "Krish", text: "Inside, inside! Act normal." },
  caught: { who: "Inspector", text: "Very good. Sticks, bananas, and no helmet. Come, we will call your parents." },
};
