import { NextRequest, NextResponse } from "next/server";
import {
  CALIL_CHECK_ENDPOINT,
  getAppKey,
  isValidIsbn,
  normalizeIsbn,
} from "@/lib/calil";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const session = searchParams.get("session");
  const isbn = searchParams.get("isbn");
  const systemid = searchParams.get("systemid");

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
    format: "json",
    callback: "no",
  });

  if (session) {
    params.set("session", session);
  } else {
    if (!isbn || !systemid) {
      return NextResponse.json(
        { error: "isbn と systemid は必須です。" },
        { status: 400 }
      );
    }
    const normalized = normalizeIsbn(isbn);
    if (!isValidIsbn(normalized)) {
      return NextResponse.json(
        { error: "ISBN の形式が正しくありません (10 または 13 桁の数字)。" },
        { status: 400 }
      );
    }
    params.set("isbn", normalized);
    params.set("systemid", systemid);
  }

  const url = `${CALIL_CHECK_ENDPOINT}?${params.toString()}`;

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
