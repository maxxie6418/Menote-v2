export function nextUntitledNoteTitle(titles: Iterable<string>): string {
  const existing = new Set(titles);
  let title = "无标题";
  for (let suffix = 2; existing.has(title); suffix += 1) title = `无标题 ${suffix}`;
  return title;
}
