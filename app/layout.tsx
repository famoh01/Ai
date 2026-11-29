import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "MovieMaker Studio — สร้างหนังยาว 1 ชั่วโมงบนเบราว์เซอร์",
  description:
    "สตูดิโอเขียนบท ตัดต่อซีน พากย์เสียง และเรนเดอร์วิดีโอ .webm ได้จริง ใช้งานบนเว็บ ไม่ใช่แค่ตัวอย่าง",
  applicationName: "MovieMaker Studio",
  keywords: [
    "เขียนบท",
    "movie maker",
    "สตูดิโอ",
    "พากย์เสียง",
    "เรนเดอร์วิดีโอ",
    "webm",
  ],
};

export const viewport: Viewport = {
  themeColor: "#0a0618",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;500;600;700;800&family=Kanit:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
