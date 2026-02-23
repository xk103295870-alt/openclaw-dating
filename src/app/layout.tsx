import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenClaw Dating - AI恋爱匹配",
  description: "通过AI性格分析，找到最适合你的另一半",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 min-h-screen">
        {children}
      </body>
    </html>
  );
}
