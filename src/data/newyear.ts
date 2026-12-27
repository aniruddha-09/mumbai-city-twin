/** The photos that appear at midnight, from public/newyear. These are drawings until the real ones are there: change the file names and the words here. */
export const PHOTOS: { file: string; text: string }[] = [
  { file: "1.svg", text: "Cutting chai" }, { file: "2.svg", text: "By the sea" }, { file: "3.svg", text: "In the rain" }, { file: "4.svg", text: "Last local" }, { file: "5.svg", text: "Selfie time" },
  { file: "6.svg", text: "Cake first" }, { file: "7.svg", text: "Long ride" }, { file: "8.svg", text: "Movie night" }, { file: "9.svg", text: "Under the stars" }, { file: "10.svg", text: "Us" },
];
export const photoUrl = (file: string) => `${import.meta.env.BASE_URL}newyear/${file}`;
