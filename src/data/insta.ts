/** The Insta of the game. Everybody is made up, except the stars, and those only have pages run by fans: no star says a word here. */
export type Scene = "beach" | "gym" | "train" | "chai" | "club" | "villa" | "college" | "food" | "rain" | "pool" | "road" | "night" | "pets" | "cricket" | "heart" | "home" | "wedding";
export type Said = [who: string, text: string];
export type Post = { id: string; who: string; scene: Scene; /** Who else is in the picture. */ and: string[]; text: string; en: string; likes: number; said: Said[] };
export type Fan = { id: string; star: string; page: string; about: string; art: string; posts: { text: string; en: string; likes: number; said: Said[] }[] };

export const ME = "Ani";
/** Name on the page, and what it says about them. */
export const PAGES: Record<string, [handle: string, about: string]> = {
  Ani: ["ani.goregaon", "Goregaon ka king. Villa, Bullet, aur Bot."],
  Bot: ["bot.ki.duniya", "Phool, filter coffee aur thoda gussa"], Mummy: ["ani.chi.aai", "Good morning messages daily at 6"], "Guard Sawant": ["sawant.gate1", "Entry register is my Insta"], "Guard More": ["more.nightduty", "Neend ka dushman"],
  Krish: ["krish.katta", "Kab nikalna hai?"], Anand: ["anand.khaata.hai", "Pehle khaana, phir baat"], Vedant: ["vedant.carrom", "Queen meri hai"], Neel: ["neel.lifts", "Leg day kal hai"], Shahbuddin: ["shahbuddin.biryani", "Aloo wali biryani zindabad"], Prathamesh: ["prathamesh.bhava", "Ek chakkar maaru?"], Prashil: ["prashil.smash", "Badminton is love"],
  Rishiraj: ["rishiraj.topper", "Notes ke liye DM"], Keshav: ["keshav.physics", "Attendance 41 percent"], Ashish: ["ashish.labcoat", "Everything turns pink"], Santosh: ["santosh.canteen", "Extra chutney"], Sahil: ["sahil.proxy", "Present sir!"],
  "DJ Bunty": ["djbunty.official", "No wedding songs"], "Trainer Rocky": ["rocky.protein", "Ek aur! Ek aur!"], "Coach Rane": ["coach.rane", "Phone bahar rakho"],
  Joel: ["joel.club", "My second home"], Tara: ["tara.dances", "Beat drop queen"], Imran: ["imran.nimbusoda", "One lime soda please"], Sneha: ["sneha.playlist", "Next song mine"], Farhan: ["farhan.twoleftfeet", "Still dancing"], Riya: ["riya.tillmorning", "Sleep is a myth"], Omkar: ["omkar.swims", "Paani garam aahe?"], Pooja: ["pooja.poolside", "Sirf pair dubaungi"], Dhruv: ["dhruv.fast", "Race?"], Kavya: ["kavya.spf50", "Sunscreen lagaya?"],
  "Nora and Simba": ["nora.and.simba", "Two good dogs. Typed with paws."],
};

const P = (who: string, scene: Scene, and: string[], text: string, en: string, likes: number, ...said: Said[]): Post => ({ id: `${who}:${text.length}:${scene}`, who, scene, and, text, en, likes, said });
export const POSTS: Post[] = [
  P("Bot", "beach", [], "Samundar, hawa, aur ek insaan jo hamesha late aata hai.", "The sea, the wind, and one person who is always late.", 312, ["Krish", "Ani, tera hi zikr hai"], ["Tara", "Itni pyaari photo!"]),
  P("Bot", "food", [], "Diet kal se. Aaj Vasu ka sandwich.", "The diet starts tomorrow. Today is for a Vasu sandwich.", 268, ["Anand", "Yeh hui na baat"], ["Kavya", "Same yaar"]),
  P("Bot", "rain", [], "Baarish ho aur chai na ho, aisa toh gunaah hai.", "Rain without chai is a crime.", 341, ["Sneha", "Playlist bhejti hoon"]),
  P("Mummy", "home", [], "Aaj puran poli banayi. Beta ne ek khaayi, uske doston ne gyaarah.", "I made puran poli today. My son ate one. His friends ate eleven.", 97, ["Anand", "Aunty, gyaarah nahi, nau"], ["Krish", "Baaki do bhi Anand ne"]),
  P("Mummy", "pets", [], "Good morning. Suraj ki tarah chamko, aur nashta karke niklo.", "Good morning. Shine like the sun, and eat before you leave.", 64, ["Guard Sawant", "Good morning madam"]),
  P("Guard Sawant", "villa", ["Guard More"], "Gate band, chashma on. Bina entry ke hawa bhi andar nahi aati.", "Gate shut, glasses on. Without an entry even the wind stays out.", 51, ["Guard More", "Chashma maza aahe"]),
  P("Guard More", "night", [], "Raatri don vaajta. Me, ek machhar, ani shantata.", "Two at night. Me, one mosquito, and silence.", 43, ["Guard Sawant", "Register bhar aadhi"]),
  P("Krish", "chai", ["Anand", "Vedant"], "Bola tha paanch minute. Chaar ghante ho gaye katte pe.", "We said five minutes. It has been four hours on this wall.", 188, ["Vedant", "Aur bill kisne diya?"], ["Anand", "Topic mat badal"]),
  P("Krish", "road", [], "Petrol mehnga hai, dosti free hai. Isliye tumhari gaadi.", "Petrol is costly and friendship is free. So we take your car.", 203, ["Prathamesh", "Sahi pakde"]),
  P("Krish", "beach", ["Neel", "Prashil"], "Goa ka plan phir cancel. Goregaon ka Goa zindabad.", "The Goa plan is cancelled again. Long live the Goa of Goregaon.", 247, ["Neel", "Itni baar cancel hua ki ticket wala bhi pehchaanta hai"]),
  P("Anand", "food", [], "Diet chart banaya tha. Usi mein vada pav lapet ke kha liya.", "I made a diet chart. Then I wrapped a vada pav in it and ate it.", 291, ["Trainer Rocky", "Block kar raha hoon"], ["Santosh", "Chutney kaisi thi?"]),
  P("Anand", "train", [], "Window seat mili. Ab Churchgate ho ya chaand, main nahi uthunga.", "I got a window seat. Churchgate or the moon, I am not getting up.", 176, ["Krish", "Bhai tera station gaya"]),
  P("Vedant", "club", ["Anand"], "Queen, cover, aur Anand ka confidence. Teeno pocket mein.", "The queen, the cover and the confidence of Anand. All three in the pocket.", 164, ["Anand", "Board tedha tha"], ["Prashil", "Har baar tedha hota hai"]),
  P("Vedant", "night", [], "Raat ko carrom khelne se padosi bhi khel mein aa jaate hain. Gaali leke.", "If you play carrom at night, the neighbours join in. With swear words.", 139, ["Neel", "Third floor wale uncle?"]),
  P("Neel", "gym", [], "Leg day? Main toh shoulder day pe bhi baithe baithe karta hoon.", "Leg day? I even do shoulder day sitting down.", 322, ["Trainer Rocky", "Isliye pair aise hain"], ["Krish", "Agarbatti pe hathi"]),
  P("Neel", "beach", [], "Shirt utaarne wala tha. Phir Shahbuddin aa gaya biryani leke.", "I was about to take my shirt off. Then Shahbuddin came with biryani.", 205, ["Shahbuddin", "Mumbai ko bacha liya"]),
  P("Shahbuddin", "food", ["Neel", "Krish"], "Biryani mein aloo hona chahiye. Behas band.", "Biryani needs a potato. End of discussion.", 267, ["Prashil", "Behas toh ab shuru"], ["Anand", "Aloo ho ya na ho, plate do"]),
  P("Shahbuddin", "road", [], "Paidal nikla tha. Biryani ki khushboo ne auto kara di.", "I left on foot. Then I smelled the biryani and took an auto.", 121, ["Krish", "Meter se gaya?"]),
  P("Prathamesh", "road", ["Prashil"], "Ek chakkar maaru bola. Aata Vasai la aahe.", "I said just one round. Now we are in Vasai.", 198, ["Prashil", "Mala ghari sod"], ["Krish", "Classic bhava"]),
  P("Prathamesh", "rain", [], "Mumbai cha paaus. Boot navin hote.", "The rain of Mumbai. My shoes were new.", 154, ["Omkar", "Swimming la ye"]),
  P("Prashil", "club", ["Vedant"], "21-4. Vedant bolto light kharab hoti.", "21 to 4. Vedant says the light was bad.", 172, ["Vedant", "Light kharab hoti"], ["Neel", "Hahaha"]),
  P("Rishiraj", "college", ["Keshav"], "Notes maang rahe ho. Notes chhodo, pehle subject ka naam batao.", "You want my notes. Forget the notes, first tell me the name of the subject.", 233, ["Keshav", "NLP"], ["Sahil", "Usko lagta hai No Lecture Please"]),
  P("Keshav", "college", [], "Attendance 41 percent. Sir bole itna toh mera discount bhi nahi hota.", "41 percent attendance. Sir said not even his discounts are that high.", 256, ["Sahil", "Main tha na"], ["Rishiraj", "Tu pakda gaya tha"]),
  P("Ashish", "college", [], "Practical mein sab pink ho gaya. Journal, haath, aur Santosh.", "Everything turned pink in the practical. The journal, my hands, and Santosh.", 187, ["Santosh", "Shirt ka paisa de"]),
  P("Santosh", "food", ["Ashish", "Sahil"], "Canteen ka samosa garam ho toh pyaar pe bharosa hota hai.", "When the canteen samosa is hot, I believe in love again.", 214, ["Ashish", "Kab hota hai garam?"]),
  P("Sahil", "train", [], "Chaar logon ki proxy laga ke nikla. Meri kisi ne nahi lagayi.", "I marked four friends present and left. Nobody marked me.", 278, ["Keshav", "Bhool gaya bhai"], ["Rishiraj", "Karma"]),
  P("DJ Bunty", "club", ["Tara"], "Kisi ne phir Lungi Dance bola. Main kuch nahi bola. Baja diya.", "Somebody asked for Lungi Dance again. I said nothing. I played it.", 402, ["Farhan", "Woh main tha"], ["Riya", "Best night!"]),
  P("Trainer Rocky", "gym", [], "Bahane nahi, baazu dikhao.", "Show me biceps, not excuses.", 365, ["Neel", "Sir kal se"], ["Anand", "Main bhi kal se"]),
  P("Coach Rane", "pool", ["Omkar"], "Pool mein selfie leta hua pakda gaya. Phone ab tairna seekh raha hai.", "Caught taking a selfie in the pool. The phone is now learning to swim.", 190, ["Omkar", "Sir phone de do"]),
  P("Joel", "club", ["Imran"], "Bola tha ek drink. Nimbu soda ke saat ho gaye.", "We said one drink. It became seven lime sodas.", 143, ["Imran", "Pet mein baraat hai"]),
  P("Tara", "club", ["Riya", "Sneha"], "DJ ne speaker band kiya. Humne taali pe naacha.", "The DJ switched off. We danced to clapping.", 389, ["DJ Bunty", "Bijli gayi thi"]),
  P("Imran", "beach", [], "Sunset dekhne aaya tha. Bhelpuri dikh gayi.", "I came to see the sunset. Then I saw the bhelpuri.", 166, ["Anand", "Location bhej"]),
  P("Sneha", "road", ["Kavya"], "Traffic mein teen gaane, do jhagde, ek proposal dekha.", "Three songs, two fights and one proposal, all in one traffic jam.", 281, ["Kavya", "Woh haan bol di kya?"]),
  P("Farhan", "club", [], "Do left pair, zero sharam.", "Two left feet, zero shame.", 254, ["Tara", "Mera pair toot gaya tha"]),
  P("Riya", "night", ["Tara"], "Subah ke chaar. Queen's Necklace aur garam bun maska.", "Four in the morning. The Queen's Necklace and a hot bun maska.", 372, ["Joel", "Mujhe kyun nahi bulaya"]),
  P("Omkar", "pool", [], "Paani garam nahta. Mi pan garam nahi.", "The water was not warm. Neither am I now.", 119, ["Coach Rane", "Ajun don lap"]),
  P("Pooja", "pool", ["Kavya"], "Sirf pair dubaungi bola tha. Dhruv ne poora duba diya.", "I said only my feet. Dhruv put all of me in.", 243, ["Dhruv", "Slip ho gaya tha"]),
  P("Dhruv", "pool", [], "Race jeeta. Akela tha, par jeeta.", "I won the race. I was alone, but I won.", 158, ["Omkar", "Agli baar mi"]),
  P("Kavya", "beach", ["Pooja"], "SPF 50 lagaya. Suraj ne bola challenge accepted.", "SPF 50. The sun said, challenge accepted.", 295, ["Pooja", "Tomato lag rahi hai"]),
  P("Nora and Simba", "pets", [], "Postman aaya. Humne ghar bachaya. Biscuit?", "The postman came. We saved the house. Biscuit?", 612, ["Mummy", "Mere bachche!"], ["Guard More", "Mala pan chaavla hota"]),
  P("Nora and Simba", "villa", ["Guard Sawant"], "Sofa kisne phaada, kisi ko nahi pata. Pankh Simba ke muh mein hain.", "Nobody knows who tore the sofa. The stuffing is in the mouth of Simba.", 578, ["Bot", "Awww"], ["Krish", "Saboot aankhon ke saamne"]),
];

/** What somebody posts after the player did something. The key is the entry in the diary. */
export const NEWS: Record<string, Post> = Object.fromEntries(([
  ["gym", P("Trainer Rocky", "gym", ["Ani"], "Naya ladka aaya, set poora kiya. Kal uth paayega ya nahi, dekhte hain.", "The new boy finished his set. Let us see if he can get up tomorrow.", 341, ["Neel", "Main toh dekh ke thak gaya"])],
  ["carrom", P("Vedant", "club", ["Ani"], "Aaj haar gaya. Main nahi, carrom board haara.", "We lost today. Not me, the carrom board.", 231, ["Anand", "Screenshot le liya"])],
  ["swim", P("Dhruv", "pool", ["Ani"], "Race mein doosra aaya. Do log the.", "I came second in the race. There were two of us.", 187, ["Omkar", "Podium toh mila"])],
  ["badminton", P("Prashil", "club", ["Ani"], "Racket chi string saiel hoti. Bas.", "The strings of my racket were loose. That is all.", 163, ["Vedant", "Light pan kharab hoti ka?"])],
  ["dance", P("DJ Bunty", "club", ["Ani"], "Floor pe aag kisne lagayi? Fire brigade nikal chuki hai.", "Who set the floor on fire? The fire brigade is on its way.", 456, ["Farhan", "Mere steps chura liye"])],
  ["mummy", P("Mummy", "home", ["Bot"], "Aaj ghar mein ek pyaari mehmaan aayi. Chai mein cheeni poochhi, Ani sharma gaya.", "A lovely guest came home today. I asked about sugar for her chai, and Ani blushed.", 144, ["Krish", "Aunty, detail mein batao"], ["Guard More", "Entry VIP madhye"])],
  ["gang", P("Krish", "chai", ["Bot", "Ani"], "Bhabhi se mile. Humne Ani ki saari purani kahaniyan suna di.", "We met Bot. We told her every old story about Ani.", 298, ["Anand", "School wali bhi"], ["Bot", "Sab note kar liya hai"])],
  ["photo", P("Bot", "heart", ["Ani"], "Usne bola natural pose do. Khud eyes band karke khada tha.", "He said, look natural. His own eyes were shut.", 520, ["Tara", "Cutest!"], ["Krish", "Frame karwa lo"])],
  ["beach", P("Bot", "beach", ["Ani"], "Kuch nahi bola. Bas lehrein suni. Best date.", "We said nothing. We listened to the waves. Best date.", 433, ["Sneha", "Main ro rahi hoon"])],
  ["slide", P("Pooja", "pool", ["Ani"], "Slide pe Ani itna chillaya ki lifeguard line mein lag gaya.", "Ani screamed so much on the slide that the lifeguard came running.", 274, ["Dhruv", "Audio hai mere paas"])],
  ["balloon", P("Kavya", "pool", ["Ani", "Dhruv"], "Balloon fight haar gaye. Sunscreen bhi dhul gaya.", "We lost the balloon fight. The sunscreen is gone too.", 238, ["Dhruv", "Rematch"])],
  ["rain", P("Tara", "rain", ["Ani"], "Rain dance mein Ani ke steps copy karne gaye the. Moch aa gayi.", "We tried to copy the steps of Ani in the rain dance. Now I have a sprain.", 307, ["Farhan", "Join my club"])],
  ["college", P("Rishiraj", "college", ["Bot", "Ani"], "Ani college aaya. Padhne nahi, Bot ko dikhane.", "Ani came to college. Not to study. To show Bot around.", 266, ["Keshav", "Attendance lagi kya?"])],
  ["family", P("Mummy", "food", ["Ani"], "Beta bahar le gaya. Bill usne diya. Photo laminate karwa rahi hoon.", "My son took me out, and he paid. I am laminating this photo.", 131, ["Guard Sawant", "Badhai ho madam"])],
  ["proposal", P("Bot", "heart", ["Ani"], "HAAN BOL DIYA.", "I SAID YES.", 1204, ["Mummy", "Mithai bat rahi hai"], ["Krish", "Bachelor party kab?"], ["Tara", "RING DIKHAO"])],
  ["wedding", P("Bot", "wedding", ["Ani"], "Ab officially: phone uthana padega.", "Now it is official: he has to answer my calls.", 2410, ["Mummy", "Mere dono bachche"], ["Krish", "Main zyada roya"], ["Anand", "Khaana kab khulega?"])],
] as [string, Post][]).map(([k, p]) => [k, { ...p, id: `news:${k}` }]));

/** Pages of fans about real stars, with things everybody knows. */
export const FANS: Fan[] = [
  { id: "srk", star: "Shah Rukh Khan", page: "srk.fans.bandra", about: "Mannat ke bahar, har shaam", art: "gate", posts: [
    { text: "Mannat ke bahar khade hain. Gate se selfie bhi le li. Aur kya chahiye.", en: "Standing outside Mannat. We took a selfie with the gate. What else does one need?", likes: 48210, said: [["Riya", "Main bhi aa rahi hoon"], ["Krish", "Chashma laga ke jaana"]] },
    { text: "Maratha Mandir mein DDLJ. Poora hall dialogue saath mein bolta hai.", en: "DDLJ at Maratha Mandir. The whole hall says the lines together.", likes: 61344, said: [["Mummy", "Humne do baar dekhi thi"]] }] },
  { id: "virat", star: "Virat Kohli", page: "kohli18.fanpage", about: "Number 18 is a feeling", art: "jersey:18:#1f6fd0", posts: [
    { text: "Wankhede, pachaasva ODI hundred, aur poora stand khada. Awaaz aaj bhi kaan mein hai.", en: "Wankhede, ODI hundred number fifty, and the whole stand on its feet. I still hear it.", likes: 92107, said: [["Prathamesh", "Aamhi hoto tithe"], ["Vedant", "Goosebumps"]] },
    { text: "Cover drive ko museum mein rakhna chahiye.", en: "That cover drive belongs in a museum.", likes: 70455, said: [["Prashil", "Badminton mein bhi hota hai"]] }] },
  { id: "rohit", star: "Rohit Sharma", page: "hitman.borivali", about: "Borivali cha mulga", art: "jersey:45:#1f6fd0", posts: [
    { text: "264. Itna toh hamari poori team nahi banati.", en: "264. Our whole team does not make that many.", likes: 83390, said: [["Anand", "Humari team ka record 38 hai"], ["Krish", "Usme 20 extras"]] },
    { text: "Borivali ka ladka, World Cup, aur Marine Drive pe itni bheed ki samundar chhota lag raha tha.", en: "A Borivali boy, the World Cup, and a crowd on Marine Drive that made the sea look small.", likes: 97781, said: [["Prathamesh", "Gharaa javal cha manus"]] }] },
  { id: "sachin", star: "Sachin Tendulkar", page: "sachin.sachin.chants", about: "Do baar bolna zaroori hai", art: "jersey:10:#2f8fd8", posts: [
    { text: "Sau centuries. Hamare yahan sau rupaye nahi bachte.", en: "A hundred hundreds. We cannot even save a hundred rupees.", likes: 101200, said: [["Santosh", "Mahine ke end mein toh bilkul nahi"], ["Guard More", "Saaaachin Sachin"]] },
    { text: "Wankhede mein statue dekha. Haath apne aap jud gaye.", en: "Saw the statue at Wankhede. My hands folded on their own.", likes: 76008, said: [["Coach Rane", "Dev manus"]] }] },
  { id: "deepika", star: "Deepika Padukone", page: "deepika.fans.mumbai", about: "Shanti Priya forever", art: "cinema:OM SHANTI OM", posts: [
    { text: "Om Shanti Om phir se dekhi. Sar jhukake sirf unke dimple ko salaam.", en: "Watched Om Shanti Om again. A bow to that smile.", likes: 55120, said: [["Kavya", "Woh pink dress!"], ["Bot", "Meri favourite"]] }] },
  { id: "arijit", star: "Arijit Singh", page: "arijit.raat.playlist", about: "Dil toota ho ya nahi, volume full", art: "mic", posts: [
    { text: "Tum Hi Ho chala. Breakup hua nahi, phir bhi ro diye.", en: "Tum Hi Ho came on. No breakup, but we cried anyway.", likes: 88034, said: [["Neel", "Gym mein ro raha hoon"], ["Sneha", "Repeat pe hai"]] },
    { text: "Raat, baarish, aur Arijit. Teeno saath aaye toh ex ko mat likhna.", en: "Night, rain and Arijit. When all three come together, do not text your ex.", likes: 90551, said: [["Farhan", "Late ho gaya"]] }] },
  { id: "ranveer", star: "Ranveer Singh", page: "gullyboy.dharavi", about: "Apna time aayega", art: "wall", posts: [
    { text: "Gully Boy dekh ke rap shuru kiya. Padosi ne police bulayi.", en: "Saw Gully Boy and started to rap. The neighbour called the police.", likes: 47733, said: [["Sahil", "Apna time kab aayega?"], ["Rishiraj", "Exam ke baad"]] }] },
  { id: "alia", star: "Alia Bhatt", page: "gangubai.fanclub", about: "White saree, chashma, attitude", art: "cinema:GANGUBAI", posts: [
    { text: "Gangubai wala namaste try kiya. Mummy ne bola bartan maanj.", en: "Tried the Gangubai namaste at home. My mother told me to wash the dishes.", likes: 52890, said: [["Tara", "Mere saath bhi yahi hua"]] }] },
  { id: "amitabh", star: "Amitabh Bachchan", page: "bigb.jalsa.sunday", about: "Har Sunday, Juhu", art: "gate", posts: [
    { text: "Sunday, Juhu, Jalsa ke bahar. Haath hilte hi poori gully ek saath chillayi.", en: "Sunday, Juhu, outside Jalsa. One wave, and the whole lane screamed.", likes: 66512, said: [["Mummy", "Unke saath jawaan hue hain hum"], ["Guard Sawant", "Aawaaz ho toh aisi"]] }] },
];

/** What friends write under the player's photos. The first word says when: a place, a ride, night, Bot, alone, selfie, or any. */
export const REMARKS: [when: string, who: string, text: string][] = [
  ["beach", "Imran", "Bhelpuri khaayi ya sirf photo khinchi?"], ["beach", "Kavya", "Sunscreen??"], ["beach", "Neel", "Samundar ke saamne bhi pet andar nahi gaya"],
  ["heart", "Tara", "Omg the heart!"], ["heart", "Krish", "Bhai pighal gaya hai"],
  ["gym", "Trainer Rocky", "Photo ke liye nahi, set ke liye aaya kar"], ["gym", "Neel", "Dumbbell pakda hai ya dumbbell ne tujhe?"], ["gym", "Anand", "Isse achha toh main soya tha"],
  ["club", "DJ Bunty", "Agla gaana tere naam"], ["club", "Farhan", "Do left pair club mein swagat hai"], ["club", "Vedant", "Carrom se bhaag raha hai kya?"],
  ["park", "Dhruv", "Slide pe cheekh abhi tak goonj rahi hai"], ["park", "Pooja", "Paani thanda tha na?"], ["park", "Omkar", "Paani garam hota ka?"],
  ["cafe", "Anand", "Mera bhi order kar deta"], ["cafe", "Sneha", "Coffee kaisi thi?"], ["food", "Anand", "Aadha mere liye pack kar"], ["food", "Shahbuddin", "Biryani hoti toh like karta"], ["food", "Santosh", "Chutney kam lag rahi hai"],
  ["shop", "Krish", "Phool liye? Kya gunaah kiya hai?"], ["temple", "Mummy", "Sukhi raho beta"], ["temple", "Guard Sawant", "Prasad laana saab"],
  ["villa", "Guard More", "Saab, gate disat nahi photo madhye"], ["villa", "Nora and Simba", "Hum kahan hain photo mein? Biscuit?"], ["villa", "Mummy", "Kamra saaf kiya kya?"],
  ["college", "Keshav", "Tu college aaya? Photoshop hai"], ["college", "Rishiraj", "Lecture mein kyun nahi dikha?"], ["college", "Sahil", "Proxy ke 50 rupaye"],
  ["colony", "Prathamesh", "Bhava ekta gela? Bolav na"], ["colony", "Prashil", "Apna katta!"],
  ["train", "Anand", "Window seat mili?"], ["train", "Sahil", "Ticket li hai na?"],
  ["car", "Krish", "Gaadi teri, music mera"], ["car", "Vedant", "EMI bhi post kar"], ["bike", "Prathamesh", "Ek chakkar de na bhava"], ["bike", "Mummy", "HELMET. Capital mein likha hai"],
  ["night", "Mummy", "Itni raat ko bahar? Phone utha"], ["night", "Riya", "Raat abhi baaki hai"], ["night", "Guard More", "Saab, gate khula thevto"],
  ["rain", "Prathamesh", "Boot bhijle ka?"],
  ["Bot", "Bot", "Meri wali side achhi aayi hai, isliye maaf kiya"], ["Bot", "Krish", "Jodi number one"], ["Bot", "Mummy", "Nazar na lage"], ["Bot", "Sneha", "Caption mein pyaar kam hai"],
  ["girls", "Bot", "Yeh kaun hai? Normal pooch rahi hoon."], ["girls", "Krish", "Bhai post delete kar, abhi bhi time hai"],
  ["alone", "Bot", "Akele akele? Theek hai. Yaad rakhungi."], ["alone", "Krish", "Bulaya kyun nahi be?"], ["alone", "Anand", "Akela aaya, akela khaaya"],
  ["gang", "Anand", "Main sabse achha lag raha hoon"], ["gang", "Vedant", "Crop kar deta mujhe, aankh band hai"], ["gang", "Neel", "Biceps kaat diye photo mein"],
  ["selfie", "Krish", "Naak itni paas kyun hai?"], ["selfie", "Bot", "Hero lag rahe ho. Thoda sa."], ["selfie", "Vedant", "Filter ko bhi filter chahiye"], ["selfie", "Tara", "Light achhi hai"],
  ["any", "Krish", "Nice pic dear"], ["any", "Anand", "Party kab de raha hai?"], ["any", "Vedant", "Photo 6 out of 10, bhai 4 out of 10"], ["any", "Neel", "Angle galat hai"], ["any", "Prashil", "Bhari aahe"], ["any", "Shahbuddin", "Mashallah, ab biryani khila"], ["any", "Rishiraj", "Submission kal hai, yaad dila doon"], ["any", "Keshav", "Mere notes lauta de"], ["any", "Mummy", "Khaana khaya beta?"], ["any", "Joel", "Mast hai bhai"], ["any", "Bot", "Dekh liya. Like bhi kar diya."], ["any", "Guard Sawant", "Ekdum jhakaas saab"],
];
/** Fan pages turn up under photos too, at the right places. */
export const PASSING: [when: string, fan: string, text: string][] = [["Juhu", "amitabh", "Juhu aaye ho toh Sunday ko Jalsa zaroor aana!"], ["Bandra", "srk", "Bandra mein ho? Mannat do minute door hai!"], ["Wankhede", "virat", "Wankhede! Number 18 forever!"], ["Borivali", "rohit", "Borivali represent!"], ["Dharavi", "ranveer", "Apna time aayega!"]];

/** Captions one can take, for the same words as above. */
export const CAPTIONS: [when: string, text: string][] = [["house", "Main game khelne nahi, dil jeetne aaya hoon"], ["house", "Ladai maine nahi lagayi. Bas bataya tha"], ["house", "Sab dekh rahe hain, isliye baal banaye"], ["beach", "Vitamin sea, bina pani puri ke nahi"], ["heart", "Dil bada, wallet chhota"], ["gym", "Ek rep, das selfie"], ["club", "Main aur meri do left legs"], ["park", "Bheega hua hoon, haara hua nahi"], ["cafe", "Coffee 40 ki, photo 400 ki"], ["food", "Calories count nahi karte, plates karte hain"], ["shop", "Phool liye hain, galti baad mein batata hoon"], ["temple", "Bappa sab dekh raha hai"], ["villa", "Ghar jaisa kuch nahi. Khaas kar jab villa ho"], ["college", "Attendance ke liye proof"], ["colony", "Katta mandatory, kaam optional"], ["train", "Local mein jagah mil gayi. Lottery bhi le leta hoon"], ["car", "Gaadi apni, petrol udhaar"], ["bike", "Helmet hai, isliye hairstyle gayi"], ["night", "Neend ne block kar diya hai"], ["rain", "Mumbai ki baarish, meri kahani"], ["Bot", "Meri zindagi ka best notification"], ["gang", "Akal kam, dosti zyada"], ["girls", "Group project hai, sach mein"], ["alone", "Main, khud, aur traffic"], ["selfie", "Camera ne sach bol diya"], ["any", "Aaj ka din, sirf mera"], ["any", "Caption baad mein, pehle like karo"], ["any", "Goregaon se pyaar ke saath"]];

/** What comes back when the player writes under a post. */
export const ANSWERS: Record<string, string[]> = {
  Bot: ["Itna comment karne ka time hai, call karne ka nahi?", "Awww. Screenshot le liya.", "Acha ji? Shaam ko milo, phir batati hoon.", "Hmm. Theek hai. Maaf kiya."],
  Mummy: ["Phone rakho aur khaana khao.", "Yeh comment kaise delete karte hain beta?", "Khush raho."],
  "Nora and Simba": ["Woof.", "Biscuit?", "Woof woof. Walk?"],
  fan: ["Follow karo bhai, daily post aata hai!", "Asli fan mil gaya!", "Legend ke liye itna toh banta hai!"],
  any: ["Bhai tu pehle treat de.", "Hahaha pagal hai tu.", "Public mein bezzati mat kar.", "Chal katte pe mil, wahin baat karte hain.", "Tera comment pin kar raha hoon.", "Bas kar, log dekh rahe hain."],
};
