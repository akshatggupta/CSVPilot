import "./globals.css";

export const metadata = {
  title: "GrowEasy AI-Powered CSV Importer",
  description: "Intelligently map, clean, and import arbitrary CRM lead spreadsheets into the GrowEasy schema using Groq AI.",
  keywords: "CRM, Lead Importer, AI Lead Parsing, CSV mapper, GrowEasy, Groq AI",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body>{children}</body>
    </html>
  );
}
