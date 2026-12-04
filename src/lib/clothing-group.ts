/** Size and season describe clothing, never the general children's belongings group. */
export function isClothingGroup(group?: { name: string } | null): boolean {
  return !!group && /(^|[^\p{L}])одежд[\p{L}]*/iu.test(group.name);
}