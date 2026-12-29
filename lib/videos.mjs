export const channel = "UCu-WIr6xBSBkq7fLPfDyFPQ";

// Four rows stand as tall as the eight in Writing. Titles are short enough for one line, so they differ from YouTube's.
export const videos = [
  ["lIF5h-MVU9M", "Can One Agent Run a Company?", "3:09", "14 Dec 2026"],
  ["NpUP9dYmJqA", "xQc Made 2 Games With AI", "1:44", "17 Dec 2026"],
  ["mfo48DmaEj0", "OpenAI’s AIs Got Married", "5:37", "24 Dec 2026"],
  ["c8o2wAILnX0", "AI Was Supposed to Hit a Wall", "10:02", "6 Dec 2026"],
].map(([id, title, length, date]) => ({
  id,
  title,
  length,
  date,
  url: `https://www.youtube.com/watch?v=${id}`,
  thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
}));
