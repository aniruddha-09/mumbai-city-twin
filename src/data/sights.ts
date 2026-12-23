/** Famous places and colleges. Positions with a stop come from the bus stop at the gate; the others are placed by hand. */
export type SightKind = "sight" | "temple" | "stadium" | "beach" | "mall" | "college";
export type Sight = { name: string; kind: SightKind; lon: number; lat: number; note: string; crowd: number; /** 1 can be seen from high up, 3 only from close by. */ rank: 1 | 2 | 3; tour?: boolean };

const s = (name: string, kind: SightKind, lon: number, lat: number, rank: 1 | 2 | 3, crowd: number, note: string, tour = false): Sight => ({ name, kind, lon, lat, rank, crowd, note, tour });
export const SIGHTS: Sight[] = [
  s("Gateway of India", "sight", 72.8347, 18.922, 1, 300, "The stone arch on the harbour. Boats to Elephanta leave from here.", true),
  s("Wankhede Stadium", "stadium", 72.8258, 18.9389, 1, 700, "India won the 2011 World Cup final here.", true),
  s("Marine Drive", "sight", 72.8232, 18.9435, 1, 400, "The curved sea-front road, called the Queen's Necklace for its lights at night.", true),
  s("Haji Ali Dargah", "temple", 72.809, 18.9828, 1, 300, "A mosque and tomb in the sea, reached by a causeway.", true),
  s("Siddhivinayak Temple", "temple", 72.8303, 19.0169, 1, 500, "The Ganpati temple in Prabhadevi, busiest on Tuesdays.", true),
  s("Juhu Beach", "beach", 72.8265, 19.0968, 1, 500, "The long city beach known for pav bhaji and sunsets.", true),
  s("Global Vipassana Pagoda", "temple", 72.8059, 19.2283, 1, 0, "A golden meditation hall near Gorai, one of the largest domes built without pillars.", true),
  s("Girgaon Chowpatty", "beach", 72.8135, 18.9545, 2, 600, "The beach where the big Ganpati idols are immersed."),
  s("Shivaji Park", "sight", 72.8381, 19.0268, 2, 500, "The Dadar ground where many of Mumbai's cricketers learnt to play."),
  s("Lalbaug", "temple", 72.8377, 18.9905, 2, 600, "Home of Lalbaugcha Raja during Ganeshotsav."),
  s("Mahalaxmi Temple", "temple", 72.8076, 18.9762, 2, 250, "A temple by the sea, near Haji Ali."),
  s("Mount Mary Church", "temple", 72.8224, 19.0466, 2, 350, "The hilltop church in Bandra, busy during the September fair."),
  s("Bandra Fort", "sight", 72.8186, 19.0418, 2, 200, "Old fort walls at Land's End, looking at the Sea Link."),
  s("Shivaji Maharaj Museum", "sight", 72.8326, 18.9269, 2, 150, "The city's main museum, under a white dome in Kala Ghoda."),
  s("Crawford Market", "mall", 72.8345, 18.9476, 2, 300, "The old market hall for fruit, spices and almost everything else."),
  s("Nehru Planetarium", "sight", 72.8148, 18.9898, 2, 150, "The round building in Worli with shows about the stars."),
  s("Byculla Zoo", "sight", 72.8343, 18.9811, 2, 300, "Rani Baug, the city zoo and its garden. The penguins live here."),
  s("ISKCON Juhu", "temple", 72.827, 19.1126, 2, 250, "The marble Radha Krishna temple in Juhu."),
  s("Film City", "sight", 72.8868, 19.1628, 2, 150, "Studios and outdoor sets in the hills of Goregaon East."),
  s("DY Patil Stadium", "stadium", 73.0286, 19.043, 2, 700, "The cricket and football stadium in Navi Mumbai."),
  s("Jio World Centre", "mall", 72.8655, 19.0655, 2, 300, "Exhibition halls and theatres in BKC."),
  s("Phoenix Palladium", "mall", 72.8247, 18.9944, 2, 300, "The mall in the old mill lands of Lower Parel."),
  s("Inorbit Mall Malad", "mall", 72.8353, 19.1712, 3, 250, "The mall on Link Road between Malad and Goregaon."),
  s("R City Mall", "mall", 72.9166, 19.0996, 3, 250, "The big mall in Ghatkopar West."),

  s("IIT Bombay", "college", 72.9133, 19.1334, 1, 350, "Engineering and science, beside Powai Lake.", true),
  s("Mumbai University, Kalina", "college", 72.857, 19.0728, 2, 350, "The university's large campus near Santacruz."),
  s("Mumbai University, Fort", "college", 72.83, 18.9297, 2, 200, "The old campus with the Rajabai Clock Tower."),
  s("VJTI", "college", 72.8564, 19.021, 2, 250, "Engineering in Matunga."),
  s("St Xavier's College", "college", 72.8318, 18.9433, 2, 250, "Arts and science near CSMT."),
  s("Jai Hind College", "college", 72.8256, 18.9345, 3, 200, "Near Churchgate station."),
  s("KC College", "college", 72.828, 18.9277, 3, 200, "Near Churchgate station."),
  s("Government Law College", "college", 72.8242, 18.9356, 3, 150, "Law, near Churchgate station."),
  s("Elphinstone College", "college", 72.8308, 18.9283, 3, 150, "Arts, science and commerce in Kala Ghoda."),
  s("Wilson College", "college", 72.8101, 18.9565, 3, 200, "Facing Girgaon Chowpatty."),
  s("Sophia College", "college", 72.8075, 18.9695, 3, 150, "Near Breach Candy."),
  s("Grant Medical College", "college", 72.8335, 18.963, 3, 150, "Medicine, at the JJ Hospital."),
  s("Seth GS Medical College", "college", 72.842, 19.0025, 3, 150, "Medicine, at the KEM Hospital in Parel."),
  s("Kirti College", "college", 72.8338, 19.0218, 3, 200, "Near the sea in Dadar West."),
  s("Ruparel College", "college", 72.8417, 19.0268, 3, 200, "Next to Matunga Road station."),
  s("Ruia College", "college", 72.8506, 19.0215, 3, 250, "Arts and science in Matunga."),
  s("Khalsa College", "college", 72.857, 19.024, 3, 200, "Near King's Circle in Matunga."),
  s("National College", "college", 72.8354, 19.0631, 3, 200, "On Linking Road in Bandra."),
  s("Rizvi College", "college", 72.8225, 19.0681, 3, 200, "In Bandra West, towards Khar Danda."),
  s("SNDT Juhu", "college", 72.8296, 19.0855, 3, 200, "The women's university campus in Juhu."),
  s("Mithibai College", "college", 72.8368, 19.1033, 3, 250, "In Vile Parle West, next to NMIMS."),
  s("DJ Sanghvi College", "college", 72.8372, 19.1075, 3, 200, "Engineering in Vile Parle West."),
  s("Sathaye College", "college", 72.8487, 19.0977, 3, 200, "In Vile Parle East."),
  s("Bhavan's College", "college", 72.8385, 19.1247, 3, 250, "In Andheri West, on the same campus as SPIT."),
  s("Ismail Yusuf College", "college", 72.855, 19.1354, 3, 150, "On the hill in Jogeshwari East."),
  s("VCET", "college", 72.8266, 19.3856, 3, 200, "Engineering college in Vasai West, close to the station."),
  s("Patkar College", "college", 72.8456, 19.1686, 3, 200, "In Goregaon West, a short walk from the station."),
  s("Vivek College", "college", 72.8437, 19.1586, 3, 200, "In Goregaon West, at Siddharth Nagar."),
  s("Thakur College", "college", 72.8726, 19.2062, 3, 250, "In Thakur Village, Kandivali East."),
  s("Somaiya Vidyavihar", "college", 72.9031, 19.0748, 3, 300, "A large campus by Vidyavihar station."),
  s("TISS", "college", 72.9125, 19.0448, 3, 150, "Social sciences, in Deonar."),
  s("Kelkar College", "college", 72.9566, 19.1627, 3, 200, "In Mulund East."),
];
/** What the buttons for a crowd say. */
export const CROWD: Record<SightKind, { come: string; go: string; name: string }> = {
  college: { come: "College starts", go: "College gets over", name: "Students" }, stadium: { come: "Match starts", go: "Match ends", name: "Match" }, temple: { come: "Bring devotees", go: "Send them home", name: "Devotees" },
  beach: { come: "Bring a crowd", go: "Send them home", name: "Crowd" }, sight: { come: "Bring visitors", go: "Send them home", name: "Visitors" }, mall: { come: "Start a sale", go: "Close the doors", name: "Shoppers" },
};

/** Where a model stands: beside the nearest road instead of on it, and facing it. */
export type Seat = Sight & { x: number; z: number; turn: number };
export function seatSights(city: { roads: ArrayLike<number>[]; roadNodes: ArrayLike<number> }, place: (lon: number, lat: number) => [number, number]): Seat[] {
  const n = city.roadNodes;
  return SIGHTS.map((s) => {
    let [x, z] = place(s.lon, s.lat); const room = s.kind === "stadium" ? 1.35 : s.kind === "college" ? 0.8 : 0.6; let turn = 0;
    // Two passes, because stepping away from one road can land on the next.
    for (let pass = 0; pass < 3; pass++) {
      let best = Infinity, px = 0, pz = 0, ux = 1, uz = 0;
      for (const r of city.roads) {
        const ax = n[r[0] * 2], az = n[r[0] * 2 + 1], dx = n[r[1] * 2] - ax, dz = n[r[1] * 2 + 1] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(x - cx, z - cz);
        if (d < best) { best = d; px = cx; pz = cz; ux = dx / Math.sqrt(l); uz = dz / Math.sqrt(l); }
      }
      const side = (x - px) * -uz + (z - pz) * ux >= 0 ? 1 : -1; turn = -Math.atan2(uz, ux) + (side > 0 ? Math.PI : 0);
      if (best >= room) break; x = px - uz * side * room; z = pz + ux * side * room;
    }
    return { ...s, x, z, turn };
  });
}
