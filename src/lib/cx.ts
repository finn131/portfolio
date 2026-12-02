// Minimal class join. Avoids pulling a dependency for one operation.
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
