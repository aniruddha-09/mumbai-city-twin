/** The words of "Krish is missing". Everything here can be edited without knowing the code. */

/** Why Krish went out. The place is a new one every night. */
export const ERRANDS = ["modaks for the aarti", "marigold garlands", "a new string of lights", "camphor and incense", "coconuts for the prasad", "a drum for the procession", "paper plates for the prasad", "his mobile charger from a friend"];
/** What he wears tonight: a name and a colour. */
export const KURTAS: [string, string][] = [["orange", "#f07a1a"], ["yellow", "#f4c81e"], ["pink", "#ee5f9c"], ["light green", "#7fd05a"], ["sky blue", "#4fb7ea"], ["red", "#d9232b"], ["purple", "#8d4fd0"]];
export const COAT = { name: "grey raincoat", colour: "#8a9097" };

/** Why each leader would do it, by the id of the gang. */
export const MOTIVES: Record<string, string> = {
  malad: "Lost the back road to you.", andheri: "Wants to shoot a rescue scene. A real one.", borivali: "Says you scared the leopards.", virar: "You took a window seat in the 8:32. Nobody forgets that.", bandra: "Your photo with the Ganpati got more likes.", ghatkopar: "Krish cut the queue at the metro.",
  kurla: "Krish returned a repaired phone. It was a very good repair.", thane: "Krish said Thane is not Mumbai.", dadar: "You beat them by one run last Sunday.", worli: "Krish did not come to the Monday meeting.", south: "Wants the BEST Nagar pandal land. All of it.",
};

/** Who keeps a stall and sees everything. */
export const STALLS = ["The chaiwala", "The paan seller", "The vada pav seller", "The flower seller", "The juice seller", "The newspaper seller", "The cobbler", "The sandwich seller", "The auto stand uncle", "The watchman"];
export const NOBODY = ["No. Nobody like that came here.", "I was here all evening. I did not see him.", "In a {shirt} kurta? No, I would remember.", "Many people, but not him."];
export const LIES = ["I saw nothing. And I do not want any trouble.", "No, no. Nobody like that. Buy something or go.", "He was here, yes. Alone. Then he walked home, I think."];
export const CAUGHT = ["Okay, okay! They gave me 500 rupees to forget it.", "Please, I have a family. I will tell you everything.", "Who gave you that video? Fine. Fine!"];
/** Said by a real commuter who was there and saw nothing. */
export const UNSURE = ["I was looking at my phone.", "I only wanted to get home.", "So many people. I cannot say.", "I was asleep on my feet."];

/** What is heard behind Krish when he calls, by what is close to the hiding place. */
export const SOUNDS: Record<string, { hear: string; near: string }> = {
  train: { hear: "a train, very close", near: "railway line" }, sea: { hear: "water, like waves", near: "the water" }, plane: { hear: "a plane, very low", near: "airport" }, bells: { hear: "temple bells", near: "temple" }, siren: { hear: "ambulances", near: "hospital" },
  frogs: { hear: "frogs and crickets", near: "trees or a lake" }, buses: { hear: "bus engines, many of them", near: "bus depot" }, prayer: { hear: "a loudspeaker from a mosque", near: "mosque" }, church: { hear: "a church bell", near: "church" }, machines: { hear: "machines, like a factory", near: "factories" }, market: { hear: "crates being unloaded", near: "market" },
};
export const CALL = { open: "It's Krish! I have only a few seconds. They tied my hands. I can hear", quiet: "nothing. No trains, no sea, nothing", close: "They are com—" };

export const TALK = {
  start: "Krish went out for {errand} and did not come back. His phone is off.", home: "He left at {time}. Aunty says he gets it from one of three places: {places}.", wear: "He is wearing a {shirt} kurta and carrying a golden box.",
  wrong: ["Nobody is here. Only a cat.", "An old mattress and two rats. No Krish.", "The room is empty. The tea is still from last week."], warned: "Somebody saw us and warned them. They will leave {minutes} minutes earlier.",
  dogs: { yes: "Nora and Simba pull hard. He walked {way} from here, and it is {far}.", no: "Nora and Simba sniff around and sit down. He did not walk away from here." },
};
/** The fight at the hiding place. */
export const RESCUE = {
  replies: [["Where is Krish?", "Open that door"]] as [string, string][], then: ["You really found us? Boys!", "Come and open it. Boys!"], hello: "How did you find this place?", shout: "Krish: I am here! Behind the tyres!", task: "Get Krish back!", untie: "Untie Krish",
  free: { who: "Krish", text: "What took you so long? I missed the aarti!" }, home: { who: "Neel", text: "Everyone, home. First local, window seat for Krish." },
};
