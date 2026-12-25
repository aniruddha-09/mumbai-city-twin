/** The songs of the car radio. Words, tunes and music are written for this game, in the style of film songs. scripts/songs.py makes them. */
export type Song = { name: string; from: string; url: string };
const song = (file: string, name: string, from: string): Song => ({ name, from, url: `songs/${file}.mp3` });
export const SONGS: Song[] = [
  song("gaadi-meri", "Gaadi Meri Udti Jaaye", "Dhol and a fast road"), song("tere-sang", "Tere Sang Chala", "A love song"), song("goregaon", "Goregaon Ki Galiyon Mein", "For the whole gang"), song("baarish", "Baarish Wali Raat", "For the rain"), song("dil-ne-kaha", "Dil Ne Kaha Haan", "Disco, by the sea"),
];
