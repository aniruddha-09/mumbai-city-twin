import { line as L, YOU, type Beat, type Line, type Pick } from "../game/lines";

export const RING = "Diamond ring";
type Said = [say: string, en: string, hi: string];
const pick = ([say, en, hi]: Said): Pick => ({ say, en, hi }), ask = (l: Line, a: Said, b: Said): Beat => ({ ask: l, picks: [pick(a), pick(b)] }), B = (...s: Said) => L("Bot", ...s), P = (...s: Said) => L("Pandit ji", ...s);

/** Everything that is said from the ring to the wedding. */
export const VOWS = {
  mummy: [
    L(YOU, "Mummy, ek cheez dikhani hai. Kisi ko batana mat.", "Mummy, I have to show you something. Do not tell anybody.", "मम्मी, एक चीज़ दिखानी है। किसी को बताना मत।"),
    ask(L("Mummy", "Angoothi! Hey Bhagwan, aakhir mera beta bada ho gaya!", "A ring! Oh God, my child has finally grown up!", "अंगूठी! हे भगवान, आख़िर मेरा बेटा बड़ा हो गया!"), ["Mummy, dheere! Bot sun legi.", "Mummy, quiet! Bot will hear.", "मम्मी, धीरे! बॉट सुन लेगी।"], ["Aap ro kyun rahi ho?", "Why are you crying?", "आप रो क्यों रही हो?"]),
    L("Mummy", "Main ro nahi rahi, pyaaz kaata tha. Ja, aur haan sunke hi aana!", "I am not crying, I was cutting onions. Go, and come back with a yes!", "मैं रो नहीं रही, प्याज़ काटा था। जा, और हाँ सुनके ही आना!"),
  ],
  krish: [
    L(YOU, "Krish, Bot ko propose karna hai. Teri gang chahiye.", "Krish, I am going to propose to Bot. I need the gang.", "कृष, बॉट को प्रपोज़ करना है। तेरी गैंग चाहिए।"),
    ask(L("Krish", "KYA? Bhai, main toh naachunga! Plan bata.", "WHAT? Brother, I am going to dance! Tell me the plan.", "क्या? भाई, मैं तो नाचूँगा! प्लान बता।"), ["Cafe ke peeche chhupna. Bilkul chup.", "Hide behind the cafe. Totally quiet.", "कैफ़े के पीछे छुपना। बिल्कुल चुप।"], ["Pataakhe tera kaam.", "The fireworks are your job.", "पटाखे तेरा काम।"]),
    L("Krish", "Done! Anand ko snacks dena padega, warna woh chup nahi rahega.", "Done! We must feed Anand, or he will never keep quiet.", "डन! आनंद को स्नैक्स देना पड़ेगा, वरना वो चुप नहीं रहेगा।"),
  ],
  close: [
    ask(B("Yeh jeb mein kya chhupa rahe ho? Dikhao.", "What are you hiding in your pocket? Show me.", "यह जेब में क्या छुपा रहे हो? दिखाओ।"), ["Kuch nahi! Bill hai, light ka.", "Nothing! It is the electricity bill.", "कुछ नहीं! बिल है, लाइट का।"], ["Vasu ka sandwich. Aadha khaya hua.", "A sandwich from Vasu. Half eaten.", "वासु का सैंडविच। आधा खाया हुआ।"]),
    B("Hmm. Tum jhooth bolte waqt kaan khujaate ho.", "Hmm. You scratch your ear when you lie.", "हम्म। तुम झूठ बोलते वक़्त कान खुजाते हो।"),
  ],
  ask: [
    B("Tum neeche kyun baith gaye? Kuch gir gaya kya?", "Why are you on the ground? Did you drop something?", "तुम नीचे क्यों बैठ गए? कुछ गिर गया क्या?"),
    L(YOU, "Haan. Dil. Bahut pehle, tumhare saamne.", "Yes. My heart. Long ago, in front of you.", "हाँ। दिल। बहुत पहले, तुम्हारे सामने।"),
    B("Ruko. Yeh angoothi hai? Yeh sach mein ho raha hai?", "Wait. Is that a ring? Is this really happening?", "रुको। यह अंगूठी है? यह सच में हो रहा है?"),
    ask(B("Bolo na. Poora bolo.", "Say it. Say all of it.", "बोलो ना। पूरा बोलो।"), ["Bot, mujhse shaadi karogi?", "Bot, will you marry me?", "बॉट, मुझसे शादी करोगी?"], ["Zindagi bhar mera traffic banogi?", "Will you be my traffic for the rest of my life?", "ज़िंदगी भर मेरा ट्रैफ़िक बनोगी?"]),
    B("Haan! Haan, haan, hazaar baar haan!", "Yes! Yes, yes, a thousand times yes!", "हाँ! हाँ, हाँ, हज़ार बार हाँ!"),
  ],
  yes: [
    L("Krish", "Usne haan bol diya! Bajao re, bajao!", "The answer is yes! Play the drums, play!", "उसने हाँ बोल दिया! बजाओ रे, बजाओ!"),
    L("Mummy", "Bahu mil gayi! Ab main officially ro rahi hoon.", "I have a daughter-in-law! Now I am officially crying.", "बहू मिल गई! अब मैं ऑफ़िशियली रो रही हूँ।"),
    ask(B("Yeh sab cafe ke peeche chhupe the? Kab se?", "They were all hiding behind the cafe? Since when?", "ये सब कैफ़े के पीछे छुपे थे? कब से?"), ["Do ghante se. Anand ne sab kha liya.", "For two hours. Anand ate everything.", "दो घंटे से। आनंद ने सब खा लिया।"], ["Tumhari haan ke liye poori raat rukte.", "For your yes they would have waited all night.", "तुम्हारी हाँ के लिए पूरी रात रुकते।"]),
  ],
  ride: [
    L("Mummy", "Mera raja! Nazar na lage. Bullet dheere chalana, pagdi ud jayegi.", "My king! Ride the Bullet slowly, or the turban will fly away.", "मेरा राजा! नज़र ना लगे। बुलेट धीरे चलाना, पगड़ी उड़ जाएगी।"),
    L("Krish", "Ghodi nahi mili bhai, toh Bullet le aaya. Chal, baraat nikaalte hain!", "I could not find a horse, so I brought the Bullet. Come on, the baraat is leaving!", "घोड़ी नहीं मिली भाई, तो बुलेट ले आया। चल, बारात निकालते हैं!"),
  ],
  phere: [
    P("Pehla phera. Dono saath khayenge, aur last slice pe koi jhagda nahi.", "First round. You eat together, and nobody fights over the last slice.", "पहला फेरा। दोनों साथ खाएँगे, और लास्ट स्लाइस पे कोई झगड़ा नहीं।"),
    P("Doosra phera. Message ka reply, paanch minute ke andar.", "Second round. Every message gets an answer within five minutes.", "दूसरा फेरा। मैसेज का रिप्लाई, पाँच मिनट के अंदर।"),
    B("Teesra phera. Kharraate lene pe sofa milega.", "Third round. Whoever snores gets the sofa.", "तीसरा फेरा। खर्राटे लेने पे सोफ़ा मिलेगा।"),
    L(YOU, "Chautha phera. Tumhari har photo, sau baar khichunga.", "Fourth round. I will take every photo of you a hundred times.", "चौथा फेरा। तुम्हारी हर फ़ोटो, सौ बार खींचूँगा।"),
    P("Paanchva phera. Mummy hamesha sahi hoti hain.", "Fifth round. Mummy is always right.", "पाँचवाँ फेरा। मम्मी हमेशा सही होती हैं।"),
    B("Chhatha phera. Lambi drive, har Sunday, gaane meri pasand ke.", "Sixth round. A long drive every Sunday, and I choose the songs.", "छठा फेरा। लंबी ड्राइव, हर संडे, गाने मेरी पसंद के।"),
    P("Saatva phera. Saath hasna, saath ladna, par ghar saath jaana.", "Seventh round. Laugh together, fight together, but always go home together.", "सातवाँ फेरा। साथ हँसना, साथ लड़ना, पर घर साथ जाना।"),
    ask(L("Tara", "Jija ji, joote toh hamare paas hain! Nikaalo paanch sau ek!", "Your shoes are with us! That will be five hundred and one rupees!", "जीजा जी, जूते तो हमारे पास हैं! निकालो पाँच सौ एक!"), ["Yeh toh din dahaade loot hai!", "This is robbery in broad daylight!", "यह तो दिन दहाड़े लूट है!"], ["Lo, aur mithai bhi khao.", "Here, and take some sweets too.", "लो, और मिठाई भी खाओ।"]),
  ],
  family: [
    P("Ab aap dono pati patni hain. Badhaai ho!", "You are now married. Congratulations!", "अब आप दोनों पति पत्नी हैं। बधाई हो!"),
    L("Mummy", "Sab idhar dekho! Family photo. Krish, seedha khada reh!", "Everybody look here! Family photo. Krish, stand straight!", "सब इधर देखो! फ़ैमिली फ़ोटो। कृष, सीधा खड़ा रह!"),
    B("Suno. Ab ghar chalein? Apne ghar.", "Listen. Shall we go home now? Our home.", "सुनो। अब घर चलें? अपने घर।"),
  ],
} satisfies Record<string, Beat[]>;
