export function compactOCRText(
  text: string
): string {

  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/gu, "");

}

export function calculateEditDistance(
  first: string,
  second: string
): number {

  const a = Array.from(first);
  const b = Array.from(second);

  let previous = Array.from(
    { length: b.length + 1 },
    (_, index) => index
  );

  for (let i = 1; i <= a.length; i++) {

    const current: number[] = [i];

    for (let j = 1; j <= b.length; j++) {

      const cost =
        a[i - 1] === b[j - 1] ? 0 : 1;

      current[j] = Math.min(

        current[j - 1]! + 1,

        previous[j]! + 1,

        previous[j - 1]! + cost

      );

    }

    previous = current;

  }

  return previous[b.length]!;

}

export function calculateOCRTextSimilarity(
  first: string,
  second: string
): number {

  const a = compactOCRText(first);
  const b = compactOCRText(second);

  if (!a || !b) {
    return 0;
  }

  if (a === b) {
    return 1;
  }

  const maximumLength = Math.max(
    Array.from(a).length,
    Array.from(b).length
  );

  return Math.max(

    0,

    1 - calculateEditDistance(a, b) /
        maximumLength

  );

}

export function areSimilarOCRTexts(
  first: string,
  second: string
): boolean {

  const a = compactOCRText(first);
  const b = compactOCRText(second);

  if (!a || !b) {
    return false;
  }

  if (a === b) {
    return true;
  }

  // Never fuzzy-match differing numeric identifiers.

  if (/\p{N}/u.test(a) ||
      /\p{N}/u.test(b)) {

    return false;

  }

  // Avoid fuzzy matching email addresses,
  // identifiers and punctuation-heavy content.

  if (!/^[a-z]+$/u.test(a) ||
      !/^[a-z]+$/u.test(b)) {

    return false;

  }

  const minimumLength = Math.min(
    a.length,
    b.length
  );

  const maximumLength = Math.max(
    a.length,
    b.length
  );

  // Short text is too ambiguous.

  if (minimumLength < 16) {
    return false;
  }

  if (maximumLength > 512) {
    return false;
  }

  if (minimumLength / maximumLength < 0.90) {
    return false;
  }

  return calculateOCRTextSimilarity(
    a,
    b
  ) >= 0.92;

}
