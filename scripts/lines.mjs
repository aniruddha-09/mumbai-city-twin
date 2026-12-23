// Lines and stations. Suburban coordinates follow OpenStreetMap and DataMeet; metro ones are approximate.
// Each stop is [hub, lon, lat]. Two lines that use the same hub name share an interchange.
const S = {
  Churchgate: [72.8273, 18.9353], "Marine Lines": [72.8238, 18.9447], "Charni Road": [72.8188, 18.9518], "Grant Road": [72.8157, 18.9633],
  "Mumbai Central": [72.8194, 18.9707], Mahalaxmi: [72.8239, 18.9821], "Lower Parel": [72.8296, 18.9949], Prabhadevi: [72.8354, 19.0069],
  Dadar: [72.8433, 19.0185], "Matunga Road": [72.8471, 19.0286], Mahim: [72.8469, 19.0405], Bandra: [72.8405, 19.0545], "Khar Road": [72.8401, 19.0692],
  Santacruz: [72.8413, 19.082], "Vile Parle": [72.8436, 19.0993], Andheri: [72.8469, 19.1187], Jogeshwari: [72.8491, 19.1366], "Ram Mandir": [72.85, 19.151],
  Goregaon: [72.8494, 19.1644], Malad: [72.8492, 19.1871], Kandivali: [72.8521, 19.2046], Borivali: [72.8564, 19.2287], Dahisar: [72.8596, 19.2502],
  "Mira Road": [72.8561, 19.2803], Bhayandar: [72.8525, 19.3111], Naigaon: [72.8461, 19.3521], "Vasai Road": [72.832, 19.3827], "Nalla Sopara": [72.8189, 19.4181], Virar: [72.8118, 19.455],
  CSMT: [72.8358, 18.9445], Masjid: [72.8386, 18.9524], "Sandhurst Road": [72.8397, 18.9623], Byculla: [72.8332, 18.9769], Chinchpokli: [72.8327, 18.9868],
  "Currey Road": [72.8327, 18.9937], Parel: [72.8375, 19.009], Matunga: [72.8498, 19.0273], Sion: [72.8643, 19.0477], Kurla: [72.8794, 19.0652],
  Vidyavihar: [72.8972, 19.0793], Ghatkopar: [72.9086, 19.086], Vikhroli: [72.9283, 19.112], "Kanjur Marg": [72.928, 19.1282], Bhandup: [72.9372, 19.142],
  Nahur: [72.9467, 19.1546], Mulund: [72.9569, 19.1724], Thane: [72.9754, 19.1858],
  "Dockyard Road": [72.8446, 18.9665], "Reay Road": [72.844, 18.9774], "Cotton Green": [72.8433, 18.9866], Sewri: [72.8547, 18.999],
  "Vadala Road": [72.8588, 19.0163], "GTB Nagar": [72.8644, 19.0379], Chunabhatti: [72.8692, 19.0518], "Tilak Nagar": [72.8898, 19.066],
  Chembur: [72.9006, 19.0625], Govandi: [72.9155, 19.055], Mankhurd: [72.9317, 19.0482], Vashi: [72.9988, 19.0631], "King's Circle": [72.8575, 19.032],
};
const pick = (names) => names.split(", ").map((n) => { if (!S[n]) throw new Error(n); return [n, ...S[n]]; });

export const LINES = [
  { id: "western", name: "Western line", colour: "#c8233a", kind: "local", kmh: 42, headway: [2.6, 5], stops: pick("Churchgate, Marine Lines, Charni Road, Grant Road, Mumbai Central, Mahalaxmi, Lower Parel, Prabhadevi, Dadar, Matunga Road, Mahim, Bandra, Khar Road, Santacruz, Vile Parle, Andheri, Jogeshwari, Ram Mandir, Goregaon, Malad, Kandivali, Borivali, Dahisar, Mira Road, Bhayandar, Naigaon, Vasai Road, Nalla Sopara, Virar") },
  { id: "central", name: "Central line", colour: "#1d5fbf", kind: "local", kmh: 42, headway: [2.6, 5], stops: pick("CSMT, Masjid, Sandhurst Road, Byculla, Chinchpokli, Currey Road, Parel, Dadar, Matunga, Sion, Kurla, Vidyavihar, Ghatkopar, Vikhroli, Kanjur Marg, Bhandup, Nahur, Mulund, Thane") },
  { id: "harbour", name: "Harbour line", colour: "#1c8a55", kind: "local", kmh: 38, headway: [4, 8], stops: pick("CSMT, Masjid, Sandhurst Road, Dockyard Road, Reay Road, Cotton Green, Sewri, Vadala Road, GTB Nagar, Chunabhatti, Kurla, Tilak Nagar, Chembur, Govandi, Mankhurd, Vashi") },
  { id: "harbour-west", name: "Harbour line (Goregaon)", colour: "#1c8a55", kind: "local", kmh: 38, headway: [9, 15], stops: pick("CSMT, Masjid, Sandhurst Road, Dockyard Road, Reay Road, Cotton Green, Sewri, Vadala Road, King's Circle, Mahim, Bandra, Khar Road, Santacruz, Vile Parle, Andheri, Jogeshwari, Ram Mandir, Goregaon") },
  { id: "metro-1", name: "Metro 1", colour: "#2a9fd8", kind: "metro", kmh: 33, headway: [4, 8], stops: [
    ["Versova", 72.8206, 19.1307], ["Andheri West", 72.8306, 19.1286], ["Azad Nagar", 72.8381, 19.1262], ["Andheri", 72.848, 19.1206], ["Gundavali", 72.8553, 19.1165],
    ["Chakala", 72.8681, 19.1121], ["Airport Road", 72.8745, 19.1101], ["Marol Naka", 72.8795, 19.1081], ["Saki Naka", 72.8883, 19.1034], ["Asalpha", 72.8958, 19.0958], ["Jagruti Nagar", 72.9022, 19.0925], ["Ghatkopar", 72.9083, 19.0868]] },
  { id: "metro-2a", name: "Metro 2A", colour: "#e0a800", kind: "metro", kmh: 33, headway: [6, 10], stops: [
    ["Andheri West", 72.8318, 19.1291], ["Lower Oshiwara", 72.8321, 19.1414], ["Oshiwara", 72.8343, 19.15], ["Bangur Nagar", 72.8366, 19.1606], ["Pahadi Goregaon", 72.8378, 19.1714], ["Lower Malad", 72.8367, 19.1812],
    ["Malad West", 72.836, 19.1884], ["Valnai", 72.8381, 19.1966], ["Dahanukarwadi", 72.8421, 19.207], ["Kandivali West", 72.8444, 19.2148], ["Shimpoli", 72.8462, 19.2226], ["Borivali West", 72.8486, 19.2313],
    ["Eksar", 72.852, 19.2397], ["Mandapeshwar", 72.8545, 19.2465], ["Kandarpada", 72.8545, 19.2555], ["Anand Nagar", 72.8632, 19.2575], ["Dahisar East", 72.867, 19.2502]] },
  { id: "metro-7", name: "Metro 7", colour: "#c94f2b", kind: "metro", kmh: 33, headway: [6, 10], stops: [
    ["Dahisar East", 72.867, 19.2502], ["Ovaripada", 72.8663, 19.2436], ["Rashtriya Udyan", 72.8635, 19.232], ["Devipada", 72.8628, 19.2237], ["Magathane", 72.8635, 19.2155], ["Poisar", 72.8615, 19.206], ["Akurli", 72.86, 19.1985],
    ["Kurar", 72.8585, 19.1875], ["Dindoshi", 72.8585, 19.1787], ["Aarey", 72.8573, 19.169], ["Goregaon East", 72.8567, 19.153], ["Jogeshwari East", 72.856, 19.141], ["Mogra", 72.8556, 19.129], ["Gundavali", 72.8556, 19.118]] },
  { id: "metro-3", name: "Metro 3 (Aqua)", colour: "#13a6a0", kind: "metro", kmh: 35, headway: [5, 9], underground: true, stops: [
    ["Aarey JVLR", 72.8838, 19.1293], ["SEEPZ", 72.8755, 19.1255], ["MIDC", 72.8718, 19.118], ["Marol Naka", 72.8795, 19.1081], ["Airport T2", 72.8745, 19.0985], ["Sahar Road", 72.8655, 19.0985], ["Airport T1", 72.8545, 19.0925],
    ["Santacruz Metro", 72.856, 19.0815], ["Vidyanagari", 72.8625, 19.0725], ["BKC", 72.861, 19.0625], ["Dharavi", 72.848, 19.044], ["Shitaladevi", 72.842, 19.035], ["Dadar", 72.841, 19.022], ["Siddhivinayak", 72.83, 19.017],
    ["Worli", 72.818, 19.011], ["Acharya Atre Chowk", 72.818, 18.998], ["Science Museum", 72.819, 18.99], ["Mahalaxmi", 72.823, 18.983], ["Mumbai Central", 72.8205, 18.97], ["Grant Road", 72.817, 18.963], ["Girgaon", 72.8205, 18.954],
    ["Kalbadevi", 72.8275, 18.948], ["CSMT", 72.8345, 18.9405], ["Hutatma Chowk", 72.832, 18.933], ["Churchgate", 72.827, 18.9345], ["Vidhan Bhavan", 72.825, 18.9275], ["Cuffe Parade", 72.82, 18.913]] },
];
