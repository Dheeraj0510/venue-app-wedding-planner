import "./globals.css";

export const metadata = {
  title: "VenueApp | Celebrate beautifully",
  description: "Find the setting for your celebration."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
