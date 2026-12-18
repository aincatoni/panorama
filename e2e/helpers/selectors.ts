export function byTestId(id: string): string {
  return `~${id}`;
}

export function byPredicate(predicate: string): string {
  return `-ios predicate string:${predicate}`;
}

export function byEventCardTitle(title: string): string {
  const escaped = title.replaceAll('"', '\\"');
  return byPredicate(`name BEGINSWITH "event-card-" AND label CONTAINS "${escaped}"`);
}
