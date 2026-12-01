import { GenericMessageEvent, KnownBlock } from "@slack/bolt";
import { formatDistanceToNowStrict } from "date-fns";
import * as R from "remeda";
import { nb } from "date-fns/locale";

import { createPermalink } from "../../utils/slack-utils";
import { slackTsToDate } from "../../utils/date-utils";
import * as db from "../../db/queries";

type DateMessageTuple = readonly [Date, GenericMessageEvent];

export async function getTopBlocks(
  channelId: string,
  count: number = 10,
): Promise<KnownBlock[]> {
  const messages: DateMessageTuple[] = (await db.getAllLeets(channelId))
    .map((it): DateMessageTuple => [slackTsToDate(it.ts), it.message])
    .filter(
      ([date]) =>
        date.getHours() === 13 &&
        date.getMinutes() === 37 &&
        date.getSeconds() === 0,
    );

  const topN: DateMessageTuple[] = sortByMsThenNs(messages, count);

  return buildBlocks(channelId, `Top ${count} leetoos`, topN);
}

export async function getPrematures(
  channelId: string,
  direction: "asc" | "desc" = "asc",
  count: number = 10,
): Promise<KnownBlock[]> {
  const messages: DateMessageTuple[] = R.pipe(
    await db.getAllLeets(channelId),
    R.map((it): DateMessageTuple => [slackTsToDate(it.ts), it.message]),
    R.filter(
      ([date]) =>
        date.getHours() === 13 &&
        date.getMinutes() === 36 &&
        date.getSeconds() === 59,
    ),
    R.sortBy([([date]) => date.getMilliseconds(), direction]),
    R.take(count),
  );

  return buildBlocks(
    channelId,
    `Top 10 prematures (${
      direction === "desc" ? "nærmest 1337" : "lengst unna 1337"
    })`,
    messages,
    "premature",
  );
}

export async function getLatestLeets(
  channelId: string,
  count: number = 10,
): Promise<KnownBlock[]> {
  const messages: DateMessageTuple[] = R.pipe(
    await db.getAllLeets(channelId),
    R.map((it): DateMessageTuple => [slackTsToDate(it.ts), it.message]),
    R.filter(
      ([date]) => date.getHours() === 13 && date.getMinutes() === 37,
    ),
  );

  return buildBlocks(
    channelId,
    `Top ${count} late (nærmest 1338)`,
    sortLatestFirst(messages, count),
    "latest",
  );
}

/**
 * Sorts leets within the 13:37 minute, latest first, using the full
 * sub-second precision of the slack ts (last 6 digits).
 */
export function sortLatestFirst(messages: DateMessageTuple[], count: number) {
  return R.pipe(
    messages,
    R.sortBy(
      [([date]) => date.getSeconds(), "desc"],
      [([, message]) => message.ts.slice(-6), "desc"],
    ),
    R.take(count),
  );
}

export function formatLeetMinuteTime(
  date: Date,
  message: GenericMessageEvent,
): string {
  return `13:37:${date.getSeconds().toFixed(0).padStart(2, "0")}.${message.ts.slice(-6)}`;
}

type LineVariant = "leetos" | "premature" | "latest";

function buildBlocks(
  channelId: string,
  title: string,
  messages: DateMessageTuple[],
  variant: LineVariant = "leetos",
): KnownBlock[] {
  return [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: title,
        emoji: true,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text:
          messages
            .map(formatDateMessageTupleToLine(channelId, variant))
            .join("\n") || "Ingen leets i denne kanalen. :sadparrot:",
      },
    },
  ];
}

function formatDateMessageTupleToLine(
  channelId: string,
  variant: LineVariant,
) {
  return ([date, message]: DateMessageTuple, index: number): string => {
    const lastPart = `av <@${message.user}>: "${
      message.text
    }" ${formatDistanceToNowStrict(date, {
      locale: nb,
      addSuffix: true,
    })} (<${createPermalink(channelId, message.ts)}|link>)`;

    if (variant === "premature") {
      return `${index + 1}. -${1000 - date.getMilliseconds()}ms ${lastPart}`;
    }

    if (variant === "latest") {
      return `${index + 1}. ${formatLeetMinuteTime(date, message)} ${lastPart}`;
    }

    return `${index + 1}. ${date
      .getMilliseconds()
      .toFixed(0)
      .padStart(3, "0")}ms${addNanos(date, message)} ${lastPart}`;
  };
}

export function sortByMsThenNs(messages: DateMessageTuple[], count: number) {
  return R.pipe(
      messages,
      R.sortBy(
          [([date]) => date.getMilliseconds(), "asc"],
          [([, message]) => message.ts.slice(-3), "asc"],
      ),
      R.take(count),
  );
}

export function addNanos(date: Date, message: GenericMessageEvent): string {
  if (date.getMilliseconds() !== 0) {
    return " ";
  }

  return `(${message.ts.slice(-3)}ns)`;
}
