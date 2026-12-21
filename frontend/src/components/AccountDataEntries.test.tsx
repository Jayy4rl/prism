import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AccountDataEntries from "./AccountDataEntries";
import { decodeDataValue } from "@/lib/data-entry";

const TEXT = Buffer.from("hello world").toString("base64");
const BINARY = Buffer.from([0x00, 0xff, 0x10]).toString("base64");

describe("account data entries (#483)", () => {
  it("decodes printable values as text and others as hex", () => {
    expect(decodeDataValue(TEXT)).toEqual({ value: "hello world", encoding: "text" });
    expect(decodeDataValue(BINARY)).toEqual({ value: "00ff10", encoding: "hex" });
    // Valid UTF-8 that is not printable is still shown as hex.
    expect(decodeDataValue(Buffer.from([0x01]).toString("base64")).encoding).toBe("hex");
  });

  it("lists both a text and a binary entry", () => {
    const entries = [
      { name: "greeting", ...decodeDataValue(TEXT) },
      { name: "blob", ...decodeDataValue(BINARY) },
    ];
    const html = renderToStaticMarkup(createElement(AccountDataEntries, { entries }));
    expect(html).toContain("greeting");
    expect(html).toContain("hello world");
    expect(html).toContain("blob");
    expect(html).toContain("00ff10");
  });
});
