// Whether every word of the search is in the text, in any order.
export const hasWords = (text, search) =>
  search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.toLowerCase().includes(word));
