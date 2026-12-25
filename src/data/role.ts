import { line as L, type Beat, type Line } from "../game/lines";

/** What everybody says in the roleplay. m on an answer is how many hearts it gives. */
export const TALK: Record<string, Line[]> = {
  Bot: [
    L("Bot", "Aaj kahan le ja rahe ho? Plan hai ya sirf petrol jalana hai?", "Where are you taking me today? Is there a plan, or are we just burning petrol?", "आज कहाँ ले जा रहे हो? प्लान है या सिर्फ़ पेट्रोल जलाना है?"),
    L("Bot", "Mujhe na, tumhare saath traffic bhi achha lagta hai.", "With you I even like the traffic.", "मुझे ना, तुम्हारे साथ ट्रैफ़िक भी अच्छा लगता है।"),
    L("Bot", "Ek photo toh banti hai. Nahi, yeh wali delete karo. Phir se!", "We need one photo. No, delete this one. Again!", "एक फ़ोटो तो बनती है। नहीं, यह वाली डिलीट करो। फिर से!"),
  ],
  Krish: [L("Krish", "Bhai, kab se katte pe baitha hoon. Chal na kahin!", "I have been sitting on this wall for ages. Let's go somewhere!", "भाई, कब से कट्टे पे बैठा हूँ। चल ना कहीं!"), L("Krish", "Gaadi teri, music mera. Deal?", "Your car, my music. Deal?", "गाड़ी तेरी, म्यूज़िक मेरा। डील?")],
  Anand: [L("Anand", "Bhook lagi hai. Vasu ka sandwich, abhi ke abhi.", "I am hungry. A Vasu sandwich, right now.", "भूख लगी है। वासु का सैंडविच, अभी के अभी।"), L("Anand", "Main toh bas window seat ke liye aata hoon.", "I only come for the window seat.", "मैं तो बस विंडो सीट के लिए आता हूँ।")],
  Vedant: [L("Vedant", "Carrom khelega? Haarne ki practice kar le.", "Carrom? Practise losing first.", "कैरम खेलेगा? हारने की प्रैक्टिस कर ले।"), L("Vedant", "Club chal na bhai, aaj pool mein cannonball maarna hai.", "Let's go to the club, I want to do a cannonball today.", "क्लब चल ना भाई, आज पूल में कैननबॉल मारना है।")],
  Neel: [L("Neel", "Arre hero! Gym jaata hai ya sirf naam likha hai gym pe?", "Hey hero! Do you go to that gym, or is only your name on it?", "अरे हीरो! जिम जाता है या सिर्फ़ नाम लिखा है जिम पे?")],
  Shahbuddin: [L("Shahbuddin", "Biryani ka plan bana, main paidal aa jaunga.", "Make a biryani plan and I will even walk there.", "बिरयानी का प्लान बना, मैं पैदल आ जाऊँगा।")],
  Prathamesh: [L("Prathamesh", "Kay re bhava, ekdum gayab? Chal, ek chakkar maaru.", "Hey brother, where did you vanish? Come, let's take a round.", "काय रे भावा, एकदम गायब? चल, एक चक्कर मारू।")],
  Prashil: [L("Prashil", "Badminton chi racket ghetli aahe. Tu fakt haraycha.", "I have my badminton racket. All you do is lose.", "बॅडमिंटनची रॅकेट घेतली आहे। तू फक्त हरायचं।")],
  Rishiraj: [L("Rishiraj", "Oye topper! Lecture ke baad seedha Goregaon chalein?", "Hey topper! Straight to Goregaon after the lecture?", "ओए टॉपर! लेक्चर के बाद सीधा गोरेगाँव चलें?"), L("Rishiraj", "Submission kal hai. Matlab aaj toh ghoom sakte hain.", "The submission is tomorrow. So today we can roam.", "सबमिशन कल है। मतलब आज तो घूम सकते हैं।")],
  Keshav: [L("Keshav", "Pendulum aur teri attendance, dono jhool rahe hain.", "The pendulum and your attendance are both swinging.", "पेंडुलम और तेरी अटेंडेंस, दोनों झूल रहे हैं।")],
  Ashish: [L("Ashish", "Bas ek drop aur dala, aur journal pink ho gaya.", "I added just one more drop, and the journal turned pink.", "बस एक ड्रॉप और डाला, और जर्नल पिंक हो गया।")],
  Santosh: [L("Santosh", "Canteen band hai. Ab tu hi kuch khila de.", "The canteen is closed. Now you have to feed me.", "कैंटीन बंद है। अब तू ही कुछ खिला दे।")],
  Sahil: [L("Sahil", "Proxy laga di teri. Ab treat bhi teri.", "I marked you present. Now the treat is yours.", "प्रॉक्सी लगा दी तेरी। अब ट्रीट भी तेरी।")],
};
/** The player's two answers to that. */
export const COME = { yes: { say: "Chal, saath mein ghoomte hain!", en: "Come, let's roam together!", hi: "चल, साथ में घूमते हैं!" }, no: { say: "Baad mein milte hain.", en: "See you later.", hi: "बाद में मिलते हैं।" }, stay: { say: "Mere saath hi reh.", en: "Stay with me.", hi: "मेरे साथ ही रह।" }, home: { say: "Ab tu ghar ja, kal milte hain.", en: "Go home now, see you tomorrow.", hi: "अब तू घर जा, कल मिलते हैं।" } };

const B = (say: string, en: string, hi: string): Line => L("Bot", say, en, hi), ask = (l: Line, a: [string, string, string, number], b: [string, string, string, number]): Beat => ({ ask: l, picks: [a, b].map(([say, en, hi, m]) => ({ say, en, hi, m: [m, 0] as [number, number] })) as never });
export const SCENES = {
  hello: [
    ask(B("Aa gaye? Paanch minute bola tha, pachees ho gaye.", "You are here? You said five minutes. It has been twenty-five.", "आ गए? पाँच मिनट बोला था, पच्चीस हो गए।"), ["Tumhare liye phool dhoondh raha tha.", "I was looking for flowers for you.", "तुम्हारे लिए फूल ढूँढ रहा था।", 6], ["Link Road ka traffic tha!", "It was the traffic on Link Road!", "लिंक रोड का ट्रैफ़िक था!", 2]),
    B("Haan haan, bahane number ek. Chalo, aaj poora din mera.", "Yes yes, excuse number one. Come, today the whole day is mine.", "हाँ हाँ, बहाने नंबर एक। चलो, आज पूरा दिन मेरा।"),
  ],
  cafe: [
    ask(B("Yeh jagah kitni pyaari hai. Tumne kaise dhoondhi?", "This place is so lovely. How did you find it?", "यह जगह कितनी प्यारी है। तुमने कैसे ढूँढी?"), ["Do ghante reviews padhe.", "I read reviews for two hours.", "दो घंटे रिव्यूज़ पढ़े।", 7], ["WiFi free hai yahan.", "The WiFi is free here.", "वाई फ़ाई फ़्री है यहाँ।", 2]),
    B("Hahaha! Accha, aakhri bite tumhari. Nahi, meri.", "Hahaha! Okay, the last bite is yours. No, mine.", "हाहाहा! अच्छा, आख़िरी बाइट तुम्हारी। नहीं, मेरी।"),
  ],
  cafe2: [
    ask(B("Sach batao, tum code zyada likhte ho ya mujhe message?", "Tell the truth, do you write more code or more messages to me?", "सच बताओ, तुम कोड ज़्यादा लिखते हो या मुझे मैसेज?"), ["Tumhare message mein bug nahi aata.", "Messages to you have no bugs.", "तुम्हारे मैसेज में बग नहीं आता।", 8], ["Code. Uska reply jaldi aata hai.", "Code. It replies faster.", "कोड। उसका रिप्लाई जल्दी आता है।", 1]),
    B("Hmm. Ek dessert aur mangao, phir maaf kiya.", "Hmm. Order one more dessert, then you are forgiven.", "हम्म। एक डेज़र्ट और मँगाओ, फिर माफ़ किया।"),
  ],
  beach: [
    B("Goregaon mein samundar! Kisne socha tha?", "The sea in Goregaon! Who would have thought?", "गोरेगाँव में समंदर! किसने सोचा था?"),
    ask(B("Agar yeh lehrein kuch bolti, toh kya bolti?", "If these waves could speak, what would they say?", "अगर ये लहरें कुछ बोलतीं, तो क्या बोलतीं?"), ["Ki tum ruk jao, sham tak.", "That you should stay until evening.", "कि तुम रुक जाओ, शाम तक।", 8], ["Ki bhel mein mirchi kam daalo.", "Less chilli in the bhel.", "कि भेल में मिर्ची कम डालो।", 4]),
    B("Chalo, das minute phone band. Sirf yeh aawaaz.", "Come, ten minutes without phones. Only this sound.", "चलो, दस मिनट फ़ोन बंद। सिर्फ़ यह आवाज़।"),
  ],
  heart: [
    B("Tum chup kyun ho gaye?", "Why did you go quiet?", "तुम चुप क्यों हो गए?"),
    ask(B("Kuch kehna hai kya?", "Do you want to say something?", "कुछ कहना है क्या?"), ["Mujhe tumse pyaar hai, Bot.", "I love you, Bot.", "मुझे तुमसे प्यार है, बॉट।", 20], ["Meri har commit message tum ho.", "Every commit message of mine is about you.", "मेरी हर कमिट मैसेज तुम हो।", 20]),
    B("Pagal. Main kab se yahi sunne ka wait kar rahi thi. Haan, haan, haan!", "Silly. I have been waiting to hear exactly this. Yes, yes, yes!", "पागल। मैं कब से यही सुनने का वेट कर रही थी। हाँ, हाँ, हाँ!"),
  ],
  mummy: [
    L("Mummy", "Arre, yeh kaun hai? Aao beta, andar aao. Kitni dubli ho gayi ho!", "Oh, who is this? Come in, dear. How thin you are!", "अरे, यह कौन है? आओ बेटा, अंदर आओ। कितनी दुबली हो गई हो!"),
    ask(B("Namaste aunty! Yeh aapki bahut tareef karte hain.", "Namaste aunty! I hear so many good things about you.", "नमस्ते आंटी! ये आपकी बहुत तारीफ़ करते हैं।"), ["Mummy, yeh Bot hai. Bahut khaas.", "Mummy, this is Bot. Very special.", "मम्मी, यह बॉट है। बहुत ख़ास।", 9], ["Mummy, yeh... project partner hai.", "Mummy, this is... my project partner.", "मम्मी, यह... प्रोजेक्ट पार्टनर है।", 1]),
    L("Mummy", "Mujhe sab pata hai. Khaana khaye bina koi nahi jayega!", "I know everything. Nobody leaves without eating!", "मुझे सब पता है। खाना खाए बिना कोई नहीं जाएगा!"),
  ],
  gang: [
    L("Krish", "Oho! Toh yeh hai woh jiski wajah se tu carrom chhod ke bhaagta hai!", "Oho! So this is who you leave our carrom games for!", "ओहो! तो यह है वो जिसकी वजह से तू कैरम छोड़ के भागता है!"),
    ask(B("Accha? Aur kya kya batata hai mere baare mein?", "Really? What else do you hear about me?", "अच्छा? और क्या क्या बताता है मेरे बारे में?"), ["Sirf achhi baatein, kasam se.", "Only good things, I swear.", "सिर्फ़ अच्छी बातें, क़सम से।", 7], ["Krish, chup baith!", "Krish, be quiet!", "कृष, चुप बैठ!", 4]),
    L("Anand", "Bhabhi, isko bolo treat de. Teen saal se udhaar hai.", "Tell him to give us a treat. He has owed it for three years.", "भाभी, इसको बोलो ट्रीट दे। तीन साल से उधार है।"),
    B("Done! Aaj sabka sandwich, inki taraf se.", "Done! Sandwiches for everybody today, from him.", "डन! आज सबका सैंडविच, इनकी तरफ़ से।"),
  ],
  college: [
    L("Rishiraj", "Sunlo sab! Bhai ne attendance se zyada important cheez dhoondh li.", "Listen everybody! He found something more important than attendance.", "सुनलो सब! भाई ने अटेंडेंस से ज़्यादा इम्पॉर्टेंट चीज़ ढूँढ ली।"),
    ask(B("Yeh class mein padhte hain ya sirf mujhe text karte hain?", "Does he study in class, or only text me?", "ये क्लास में पढ़ते हैं या सिर्फ़ मुझे टेक्स्ट करते हैं?"), ["Notes bhi tumhare naam ke hain.", "Even my notes have your name on them.", "नोट्स भी तुम्हारे नाम के हैं।", 7], ["Sridhar Sir se mat bolna!", "Do not tell Sridhar Sir!", "श्रीधर सर से मत बोलना!", 5]),
    L("Keshav", "Chalo, canteen! Aaj ka bill, premi log bharenge.", "To the canteen! Today the lovebirds pay the bill.", "चलो, कैंटीन! आज का बिल, प्रेमी लोग भरेंगे।"),
  ],
} satisfies Record<string, Beat[]>;
/** When Bot gets something. */
export const THANKS: Line[] = [B("Mere liye? Tum na, bilkul filmy ho.", "For me? You are straight out of a film.", "मेरे लिए? तुम ना, बिल्कुल फ़िल्मी हो।"), B("Yeh toh main zindagi bhar sambhaal ke rakhungi.", "I will keep this safe all my life.", "यह तो मैं ज़िंदगी भर सँभाल के रखूँगी।")];
export const CHEER = { win: L("Bot", "Jeet gaye! Mujhe pata tha. Mostly.", "You won! I knew it. Mostly.", "जीत गए! मुझे पता था। मोस्टली।"), lose: L("Bot", "Koi baat nahi. Dil toh tumne jeet hi liya.", "Never mind. You have won my heart anyway.", "कोई बात नहीं। दिल तो तुमने जीत ही लिया।") };
export const DJ = L("DJ Bunty", "Goregaon! Haath upar! Aaj ki raat koi ghar nahi jayega!", "Goregaon! Hands up! Nobody goes home tonight!", "गोरेगाँव! हाथ ऊपर! आज की रात कोई घर नहीं जाएगा!");
export const TRAINER = L("Trainer Rocky", "Ek aur! Dard hai toh gain hai, bhai!", "One more! Where there is pain there is gain!", "एक और! दर्द है तो गेन है, भाई!");
export const COACH = L("Coach Rane", "Taiyaar? Ek, don, teen, chala!", "Ready? One, two, three, go!", "तयार? एक, दोन, तीन, चला!");
