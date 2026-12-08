import { readdirSync } from "node:fs";
import { expect, it } from "vitest";

it("keeps every app image in the repository, not on Lovable storage", () => {
  expect(readdirSync("src/assets").filter((name) => name.endsWith(".asset.json"))).toEqual([]);
});
