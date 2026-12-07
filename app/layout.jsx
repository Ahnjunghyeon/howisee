import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata = {
  title: "내 눈엔 이렇게 보여요 · 헤이현",
  description:
    "서울 세종대로와 내 사진에서 근시, 원시, 난시와 색맹 체험을 비교해 보세요.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
