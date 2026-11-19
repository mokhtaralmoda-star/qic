/** Public LifeClassicForm constants; this is local field validation, not underwriting. */
export const LIFE_CLASSIC_MIN_AGE = 18;
export const LIFE_CLASSIC_MAX_INSURED_AGE = 69;
export const LIFE_CLASSIC_DEFAULT_YEAR = 1991;

function midnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function subtractYearsClamped(date: Date, years: number): Date {
  const year = date.getFullYear() - years;
  const day = Math.min(
    date.getDate(),
    new Date(year, date.getMonth() + 1, 0).getDate()
  );
  return new Date(year, date.getMonth(), day);
}

/** Calendar max follows the source setFullYear; min uses date-fns subYears + one day. */
export function lifeClassicBirthBounds(today = new Date()): {
  min: Date;
  max: Date;
} {
  const min = subtractYearsClamped(today, LIFE_CLASSIC_MAX_INSURED_AGE + 1);
  min.setDate(min.getDate() + 1);
  const max = midnight(today);
  max.setFullYear(max.getFullYear() - LIFE_CLASSIC_MIN_AGE);
  return { min, max };
}

export function parseLifeClassicBirth(value: string): Date | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match.map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

export function formatLifeClassicBirth(date: Date): string {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

export function maskLifeClassicBirth(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return (
    digits.slice(0, 2) +
    (digits.length > 2 ? "/" + digits.slice(2, 4) : "") +
    (digits.length > 4 ? "/" + digits.slice(4) : "")
  );
}

export type LifeClassicBirthError = "required" | "adult" | "under70" | null;
export function lifeClassicBirthError(
  value: string,
  today = new Date()
): LifeClassicBirthError {
  const birth = parseLifeClassicBirth(value);
  if (!birth) return "required";
  const adultMax = subtractYearsClamped(today, LIFE_CLASSIC_MIN_AGE);
  if (birth.getTime() > adultMax.getTime()) return "adult";
  if (birth.getTime() < lifeClassicBirthBounds(today).min.getTime())
    return "under70";
  return null;
}
