"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PREFECTURES } from "@/lib/prefectures";
import { CATEGORY_LABEL, type Library } from "@/lib/calil";

type SystemGroup = {
  systemid: string;
  systemname: string;
  libraries: Library[];
};

export default function Home() {
  const [pref, setPref] = useState<string>("東京都");
  const [city, setCity] = useState<string>("");
  const [results, setResults] = useState<Library[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const groups = useMemo<SystemGroup[]>(() => {
    if (!results) return [];
    const map = new Map<string, SystemGroup>();
    for (const lib of results) {
      const g = map.get(lib.systemid);
      if (g) {
        g.libraries.push(lib);
      } else {
        map.set(lib.systemid, {
          systemid: lib.systemid,
          systemname: lib.systemname || lib.systemid,
          libraries: [lib],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.systemname.localeCompare(b.systemname, "ja")
    );
  }, [results]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setResults(null);
    setSelected(new Set());
    try {
      const params = new URLSearchParams({ pref });
      if (city.trim()) params.set("city", city.trim());
      const res = await fetch(`/api/library?${params.toString()}`);
      const data: Library[] | { error: string } = await res.json();
      if (!res.ok || !Array.isArray(data)) {
        setError(
          (data as { error?: string }).error ??
            "図書館情報の取得に失敗しました。"
        );
        return;
      }
      setResults(data);
    } catch (err) {
      setError("通信エラーが発生しました。時間をおいて再度お試しください。");
    } finally {
      setLoading(false);
    }
  }

  function toggle(systemid: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(systemid)) next.delete(systemid);
      else next.add(systemid);
      return next;
    });
  }

  const stockHref = useMemo(() => {
    if (selected.size === 0) return null;
    const ids = Array.from(selected).join(",");
    return `/stock?systemid=${encodeURIComponent(ids)}`;
  }, [selected]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <header className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          図書館調べ
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          全国の図書館を都道府県・市区町村から検索し、選んだ図書館で蔵書の貸出状況を確認できます。
        </p>
      </header>

      <form
        onSubmit={handleSearch}
        className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col text-sm font-medium text-gray-700">
            都道府県
            <select
              className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={pref}
              onChange={(e) => setPref(e.target.value)}
            >
              {PREFECTURES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col text-sm font-medium text-gray-700 sm:col-span-2">
            市区町村（任意）
            <input
              className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              type="text"
              placeholder="例：世田谷区 / 横浜市 / 札幌市中央区"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </label>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50"
          >
            {loading ? "検索中…" : "図書館を検索"}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </form>

      {results && (
        <section className="mt-8">
          <div className="sticky top-0 z-10 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur sm:rounded-lg sm:border sm:bg-white sm:px-5">
            <p className="text-sm text-gray-700">
              <span className="font-semibold">{results.length}</span> 館 /{" "}
              <span className="font-semibold">{groups.length}</span> 図書館システム
              {selected.size > 0 && (
                <>
                  {" 　"}
                  <span className="text-indigo-700">
                    {selected.size} システム選択中
                  </span>
                </>
              )}
            </p>
            {stockHref ? (
              <Link
                href={stockHref}
                className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500"
              >
                選択した館で蔵書を検索 →
              </Link>
            ) : (
              <span className="text-xs text-gray-500">
                蔵書検索したい図書館システムを選んでください
              </span>
            )}
          </div>

          {groups.length === 0 ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              該当する図書館が見つかりませんでした。市区町村の入力を変えて再度お試しください。
            </p>
          ) : (
            <ul className="space-y-4">
              {groups.map((g) => (
                <li
                  key={g.systemid}
                  className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        {g.systemname}
                      </h2>
                      <p className="text-xs text-gray-500">
                        systemid: {g.systemid}
                      </p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        checked={selected.has(g.systemid)}
                        onChange={() => toggle(g.systemid)}
                      />
                      蔵書検索に追加
                    </label>
                  </div>
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {g.libraries.map((lib) => (
                      <li
                        key={lib.libid}
                        className="rounded-md border border-gray-100 bg-gray-50 p-3"
                      >
                        <p className="font-medium text-gray-900">{lib.formal}</p>
                        <p className="mt-1 text-xs text-gray-600">
                          {lib.address}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          {lib.tel && <span>TEL: {lib.tel}</span>}
                          {lib.category && (
                            <span className="rounded bg-gray-200 px-1.5 py-0.5 text-gray-700">
                              {CATEGORY_LABEL[lib.category] ?? lib.category}
                            </span>
                          )}
                          {lib.url_pc && (
                            <a
                              href={lib.url_pc}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-indigo-600 hover:underline"
                            >
                              公式サイト
                            </a>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
