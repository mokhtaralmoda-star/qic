import { parseVisitorNormalDate } from "./visitor-normal-form";

/** Native InputDateQC manual format, without sending or persisting the date. */
export function parseVisitorHolderDate(value: string): Date | null {
  const normalized = value
    .trim()
    .replace(/[٠-٩]/g, char => String(char.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, char => String(char.charCodeAt(0) - 0x6f0));
  const match = normalized.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (!match) return parseVisitorNormalDate(normalized);
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

export function formatVisitorHolderDate(value: Date): string {
  return `${String(value.getDate()).padStart(2, "0")}/${String(value.getMonth() + 1).padStart(2, "0")}/${value.getFullYear()}`;
}

/** BirthDateField's published calendar-props startDate when the field is empty. */
export const visitorHolderDefaultBirthDate = () => new Date(1991, 0, 1);
