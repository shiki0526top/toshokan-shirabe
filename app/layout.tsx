import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "図書館調べ — 全国の図書館を探す",
  description:
    "全国の図書館を都道府県・市区町村から検索し、ISBN で蔵書の貸出状況を確認できるアプリです。蔵書データはカーリル提供。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col bg-gray-50 text-gray-900`}
      >
        <div className="flex-1">{children}</div>
        <footer className="mt-12 border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-gray-600 sm:flex sm:items-center sm:justify-between">
            <p>
              <Link href="/" className="font-semibold hover:underline">
                図書館調べ
              </Link>{" "}
              — 全国の図書館を探す
            </p>
            <p className="mt-2 sm:mt-0">
              蔵書・図書館データ提供：
              <a
                href="https://calil.jp/"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 font-semibold text-indigo-600 hover:underline"
              >
                カーリル (calil.jp)
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
