import { describe, expect, it } from "vitest";
import { extractHost } from "../lib/extract-host";

describe("extractHost", () => {
  it.each([
    ["example.com", "example.com"],
    ["  Example.COM  ", "example.com"],
    ["https://example.com", "example.com"],
    ["http://example.com/", "example.com"],
    ["https://www.example.com/shop/item?id=4&ref=x#reviews", "www.example.com"],
    ["example.com/pricing", "example.com"],
    ["example.com:8080/admin", "example.com"],
    ["https://user:pass@example.com/", "example.com"],
    ["//cdn.example.com/app.js", "cdn.example.com"],
    ["view-source:https://example.com/", "example.com"],
    ["info@example.co.uk", "example.co.uk"],
    ["mailto:hello@example.com", "example.com"],
    ['"https://example.com"', "example.com"],
    ["<https://example.com/page>", "example.com"],
    ["(example.com)", "example.com"],
    ["Check out example.com!", "example.com"],
    ["Our site is https://shop.example.org, thanks", "shop.example.org"],
    ["https://example.com.\n", "example.com"],
    ["https://bücher.de/", "xn--bcher-kva.de"],
    ["https://example.xn--p1ai/", "example.xn--p1ai"],
    ["", undefined],
    ["hello world", undefined],
    ["localhost", undefined],
    ["192.168.1.1", undefined],
    ["ftp://example.com", undefined],
  ])("%j → %j", (input, expected) => {
    expect(extractHost(input)).toBe(expected);
  });
});
