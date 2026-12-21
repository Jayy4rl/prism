/**
 * Decoding for account `manage_data` values, which Horizon returns as base64.
 */

/** Control, format and unassigned characters, apart from tab and newlines. */
const UNPRINTABLE = /(?![\t\n\r])\p{C}/u;

/** The value as text when it is printable UTF-8, and as hex otherwise. */
export function decodeDataValue(base64: string): {
  value: string;
  encoding: "text" | "hex";
} {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!UNPRINTABLE.test(text)) return { value: text, encoding: "text" };
  } catch {
    // Not UTF-8, so it is shown as hex below.
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return { value: hex, encoding: "hex" };
}
