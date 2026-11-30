import "./globals.css";

export const metadata = {
  title: "Coy | Discover",
  description: "A private, mutual-first discovery experience.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffcfa",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
