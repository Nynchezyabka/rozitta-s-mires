import { expect, it } from "vitest";
import { houseKey } from "./device-link";
const key = "a".repeat(36);
it("подключение принимает только ключ дома или ссылку приглашения", () => {
 expect(houseKey(key)).toBe(key);
 expect(houseKey(`https://example.com/join/${key}`)).toBe(key);
 expect(houseKey(`https://example.com/box/${key}`)).toBe(null);
 expect(houseKey(`неправильный ${key}`)).toBe(null);
});
