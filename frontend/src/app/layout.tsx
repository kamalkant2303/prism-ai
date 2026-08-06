import './globals.css';
import React from 'react';

export const metadata = {
  title: 'Prism AI - Developer & Design Execution Platform',
  description: 'Industrial Multi-Role Execution Engine',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}