import { test, expect } from "bun:test";
import {
  addNanos,
  formatLeetMinuteTime,
  sortByMsThenNs,
  sortLatestFirst,
} from "./index";
import * as R from "remeda";

test("a 000ms should add nanos", () => {
  const nanoTs = "1731674220000169";

  expect(addNanos(new Date(+nanoTs / 1000), { ts: nanoTs } as any)).toEqual(
    "(169ns)",
  );
});

test("a 001ms should NOT add nanos", () => {
  const nanoTs = "1731674220001169";

  expect(addNanos(new Date(+nanoTs / 1000), { ts: nanoTs } as any)).toEqual(" ");
});

test("sortLatestFirst puts the leet closest to 13:38 first", () => {
  // 1731674220 is on a whole minute, so +59 is the last second of that minute
  const ts = [
    "1731674220000049",
    "1731674279999900",
    "1731674250500000",
    "1731674279999999",
  ];
  const messages = ts.map(
    (ts) => [new Date(+ts / 1000), { ts } as any] as const,
  );

  const sorted = sortLatestFirst(messages, 3);

  expect(sorted.map((it) => it[1].ts)).toEqual([
    "1731674279999999",
    "1731674279999900",
    "1731674250500000",
  ]);
});

test("formatLeetMinuteTime shows full sub-second precision", () => {
  const ts = "1731674279999999";

  expect(formatLeetMinuteTime(new Date(+ts / 1000), { ts } as any)).toEqual(
    "13:37:59.999999",
  );
});

test("sortByMsThenNs", () => {
  const ts = [
    "1731674220000169",
    "1731674220000049",
    "1677847020016259",
    "1731674220000369",
  ];
  const messages = ts.map(
    (ts) => [new Date(+ts / 1000), { ts } as any] as const,
  );

  const sorted = sortByMsThenNs(messages, 3);

  expect(sorted.map((it) => it[1].ts)).toEqual([
    "1731674220000049",
    "1731674220000169",
    "1731674220000369",
  ]);
});
