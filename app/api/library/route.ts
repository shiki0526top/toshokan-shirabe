import { NextRequest, NextResponse } from "next/server";
import { CALIL_LIBRARY_ENDPOINT, getAppKey } from "@/lib/calil";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pref = searchParams.get("pref");
  const city = searchParams.get("city");
  const limit = searchParams.get("limit");

  if (!pref) {
    return NextResponse.json(
      { error: "クエリパラメータ pref は必須です。" },
      { status: 400 }
    );
  }

  let appkey: string;
  try {
    appkey = getAppKey();
  } catch (e) {
    return NextResponse.json(
      { error: "サーバー側で API キーが設定されていません。" },
      { status: 500 }
    );
  }

  const params = new URLSearchParams({
    appkey,
    pref,
    format: "json",
    callback: "no",
  });
  if (city) params.set("city", city);
  if (limit) params.set("limit", limit);

  const url = `${CALIL_LIBRARY_ENDPOINT}?${params.toString()}`;

  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: `Calil API がエラーを返しました (status: ${res.status})。` },
        { status: 502 }
      );
    }
    const text = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      const stripped = text.replace(/^callback\((.*)\);?$/s, "$1");
      data = JSON.parse(stripped);
    }
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: "Calil API への接続に失敗しました。" },
      { status: 502 }
    );
  }
}
