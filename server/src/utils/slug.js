// "Web & App Development" becomes "web-app-development".
// Only a-z, 0-9 and "-" stay, so a name in another script gets the fallback.
export function slugify(name, fallback) {
  const slug = name
    .normalize('NFKD') // splits é into e and its accent, and the accent is removed below
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || fallback;
}

// The first free one of: design, design-2, design-3 and so on.
export function freeSlug(slug, taken) {
  const used = new Set(taken);
  if (!used.has(slug)) return slug;
  let number = 2;
  while (used.has(`${slug}-${number}`)) number += 1;
  return `${slug}-${number}`;
}
