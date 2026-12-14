import './globals.css';

export const metadata = {
  title: 'Agentic Evaluation Platform',
  description: 'Evaluate AI agents across multiple dimensions',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
