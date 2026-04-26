export const CALIL_LIBRARY_ENDPOINT = "https://api.calil.jp/library";
export const CALIL_CHECK_ENDPOINT = "https://api.calil.jp/check";

export type LibraryCategory =
  | "SMALL"
  | "MEDIUM"
  | "LARGE"
  | "UNIV"
  | "SPECIAL"
  | "BM";

export type Library = {
  systemid: string;
  systemname: string;
  libkey: string;
  libid: string;
  short: string;
  formal: string;
  url_pc: string;
  address: string;
  pref: string;
  city: string;
  post: string;
  tel: string;
  geocode: string;
  category: LibraryCategory | string;
  image: string;
  distance?: number;
};

export type CheckStatus = "OK" | "Cache" | "Running" | "Error";

export type SystemCheckResult = {
  status: CheckStatus;
  reserveurl?: string;
  libkey?: Record<string, string>;
};

export type CheckResponse = {
  session: string;
  continue: 0 | 1;
  books: Record<string, Record<string, SystemCheckResult>>;
};

export const CATEGORY_LABEL: Record<string, string> = {
  SMALL: "図書室・公民館",
  MEDIUM: "地域図書館",
  LARGE: "広域図書館",
  UNIV: "大学図書館",
  SPECIAL: "専門図書館",
  BM: "移動図書館",
};

export function normalizeIsbn(input: string): string {
  return input.replace(/[-\s]/g, "").trim();
}

export function isValidIsbn(input: string): boolean {
  const v = normalizeIsbn(input);
  return /^\d{10}$|^\d{13}$/.test(v);
}

export function getAppKey(): string {
  const key = process.env.CALIL_APP_KEY;
  if (!key) {
    throw new Error("CALIL_APP_KEY is not set in environment variables.");
  }
  return key;
}
