// src/modules/admin/settings/helpers/settingDiff.helper.ts

export const SETTING_DIFF_FROM_SENTINEL = "__SETTING_CHANGE_FROM__";
export const SETTING_DIFF_TO_SENTINEL = "__SETTING_CHANGE_TO__";

export interface ISettingDiffSegment {
  type: "text" | "from" | "to";
  value: string;
}

export function splitSettingChangeTemplate(
  template: string,
  fromValue: string,
  toValue: string,
): ISettingDiffSegment[] {
  const segments: ISettingDiffSegment[] = [];
  let cursor = 0;

  while (cursor < template.length) {
    const nextFrom = template.indexOf(SETTING_DIFF_FROM_SENTINEL, cursor);
    const nextTo = template.indexOf(SETTING_DIFF_TO_SENTINEL, cursor);

    if (nextFrom === -1 && nextTo === -1) {
      segments.push({ type: "text", value: template.slice(cursor) });
      break;
    }

    const pickFrom =
      nextFrom !== -1 && (nextTo === -1 || nextFrom < nextTo);
    const tokenIndex = pickFrom ? nextFrom : nextTo;
    const tokenLength = pickFrom
      ? SETTING_DIFF_FROM_SENTINEL.length
      : SETTING_DIFF_TO_SENTINEL.length;

    if (tokenIndex > cursor) {
      segments.push({
        type: "text",
        value: template.slice(cursor, tokenIndex),
      });
    }

    segments.push({
      type: pickFrom ? "from" : "to",
      value: pickFrom ? fromValue : toValue,
    });

    cursor = tokenIndex + tokenLength;
  }

  return segments;
}
