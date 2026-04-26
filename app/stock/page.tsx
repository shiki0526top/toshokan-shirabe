"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  isValidIsbn,
  normalizeIsbn,
  type CheckResponse,
  type SystemCheckResult,
} from "@/lib/calil";

const POLL_INTERVAL_MS = 2500;
const POLL_MAX_COUNT = 30;

const STATUS_LABEL: Record<string, string> = {
  OK: "完了",
  Cache: "キャッシュ",
  Running: "処理中",
  Error: "エラー",
};

const RENT_STATUS_COLOR = (text: string): string => {
  if (text.includes("貸出可") || text.includes("蔵書あり"))
    return "bg-emerald-100 text-emerald-800";
  if (text.includes("貸出中") || text.includes("予約中"))
    return "bg-amber-100 text-amber-800";
  if (text.includes("蔵書なし") || text.includes("休館"))
    return "bg-gray-200 text-gray-700";
  return "bg-blue-100 text-blue-800";
};

type RunState = "idle" | "polling" | "done" | "error" | "timeout";

function StockInner() {
  const searchParams = useSearchParams();
  const systemid = searchParams.get("systemid") ?? "";
  const systemIds = useMemo(
    () =>
      systemid
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [systemid]
  );

  const [isbn, setIsbn] = useState("9784834000825");
  const [state, setState] = useState<RunState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<string | null>(null);
  const [books, setBooks] = useState<CheckResponse["books"] | null>(null);
  const [pollCount, setPollCount] = useState(0);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (systemIds.length === 0) {
      setError("検索対象の図書館システムが指定されていません。");
      return;
    }
    if (!isValidIsbn(isbn)) {
      setError("ISBN は 10 桁または 13 桁の数字で入力してください。");
      return;
    }
    setState("polling");
    setBooks(null);
    setSession(null);
    setPollCount(0);
    try {
      const params = new URLSearchParams({
        isbn: normalizeIsbn(isbn),
        systemid: systemIds.join(","),
      });
      const res = await fetch(`/api/check?${params.toString()}`);
      const data: CheckResponse | { error: string } = await res.json();
      if (!res.ok || "error" in data) {
        setError(
          ("error" in data && data.error) || "蔵書情報の取得に失敗しました。"
        );
        setState("error");
        return;
      }
      setBooks(data.books);
      setSession(data.session);
      if (data.continue === 0) {
        setState("done");
      } else {
        startPolling(data.session);
      }
    } catch {
      setError("通信エラーが発生しました。");
      setState("error");
    }
  }

  function startPolling(currentSession: string) {
    let count = 0;
    intervalRef.current = setInterval(async () => {
      count += 1;
      setPollCount(count);
      if (count > POLL_MAX_COUNT) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setState("timeout");
        return;
      }
      try {
        const res = await fetch(
          `/api/check?session=${encodeURIComponent(currentSession)}`
        );
        const data: CheckResponse | { error: string } = await res.json();
        if (!res.ok || "error" in data) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setError(
            ("error" in data && data.error) || "ポーリング中にエラーが発生しました。"
          );
          setState("error");
          return;
        }
        setBooks(data.books);
        if (data.continue === 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setState("done");
        }
      } catch {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setError("ポーリング中に通信エラーが発生しました。");
        setState("error");
      }
    }, POLL_INTERVAL_MS);
  }

  const isbn10ForLink = useMemo(() => {
    const v = normalizeIsbn(isbn);
    return v.length === 10 ? v : null;
  }, [isbn]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <header className="mb-6">
        <Link
          href="/"
          className="text-sm text-indigo-600 hover:underline"
        >
          ← 図書館検索に戻る
        </Link>
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
          蔵書検索
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          選択した図書館システム（{systemIds.length} 件）に対して ISBN で蔵書状況を問い合わせます。
        </p>
        {systemIds.length > 0 && (
          <p className="mt-1 text-xs text-gray-500 break-all">
            対象 systemid: {systemIds.join(", ")}
          </p>
        )}
      </header>

      <form
        onSubmit={handleSearch}
        className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
      >
        <label className="flex flex-col text-sm font-medium text-gray-700">
          ISBN（10 桁 or 13 桁）
          <input
            className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            type="text"
            placeholder="例：9784834000825"
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
          />
        </label>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="submit"
            disabled={state === "polling" || systemIds.length === 0}
            className="rounded-md bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50"
          >
            {state === "polling" ? "問い合わせ中…" : "蔵書を確認"}
          </button>
          {state === "polling" && (
            <p className="text-xs text-gray-500">
              ポーリング {pollCount} / {POLL_MAX_COUNT}（2.5秒間隔）
            </p>
          )}
          {state === "timeout" && (
            <p className="text-xs text-amber-700">
              タイムアウトしました。一部の館はまだ処理中の可能性があります。
            </p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </form>

      {books && (
        <section className="mt-8 space-y-6">
          {Object.entries(books).map(([isbnKey, sysMap]) => (
            <div key={isbnKey}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold">ISBN: {isbnKey}</h2>
                {isbn10ForLink && (
                  <a
                    href={`https://calil.jp/book/${isbn10ForLink}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-indigo-600 hover:underline"
                  >
                    カーリルで詳細を見る →
                  </a>
                )}
              </div>
              <ul className="space-y-3">
                {Object.entries(sysMap).map(([sysId, result]) => (
                  <SystemResultCard
                    key={sysId}
                    systemid={sysId}
                    result={result}
                  />
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

function SystemResultCard({
  systemid,
  result,
}: {
  systemid: string;
  result: SystemCheckResult;
}) {
  return (
    <li className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-gray-700">{systemid}</p>
          <p className="text-xs text-gray-500">
            ステータス: {STATUS_LABEL[result.status] ?? result.status}
          </p>
        </div>
        {result.reserveurl && (
          <a
            href={result.reserveurl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
          >
            予約ページを開く →
          </a>
        )}
      </div>
      {result.libkey && Object.keys(result.libkey).length > 0 ? (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {Object.entries(result.libkey).map(([name, status]) => (
            <li
              key={name}
              className="flex items-center justify-between rounded-md border border-gray-100 bg-gray-50 px-3 py-2"
            >
              <span className="text-sm text-gray-800">{name}</span>
              <span
                className={`ml-3 rounded-full px-2 py-0.5 text-xs font-medium ${RENT_STATUS_COLOR(
                  status
                )}`}
              >
                {status}
              </span>
            </li>
          ))}
        </ul>
      ) : result.status === "Running" ? (
        <p className="mt-3 text-sm text-gray-500">問い合わせ中…</p>
      ) : (
        <p className="mt-3 text-sm text-gray-500">蔵書情報がありません。</p>
      )}
    </li>
  );
}

export default function StockPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-8">
          <p className="text-sm text-gray-500">読み込み中…</p>
        </main>
      }
    >
      <StockInner />
    </Suspense>
  );
}
