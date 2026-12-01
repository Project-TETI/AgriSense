export function isMockMode(
  defaultWhenUnset = false,
  value: string | undefined = process.env.NEXT_PUBLIC_USE_MOCK,
): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return defaultWhenUnset;
}
