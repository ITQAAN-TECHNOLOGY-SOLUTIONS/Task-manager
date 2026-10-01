import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/Navigation";
import { ThemeProvider } from "@/components/ThemeProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Taskora - Professional Task Manager",
  description: "Organize your work efficiently and stay on track",
};

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider } from "@/components/AuthProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Blocking script: applies theme & color BEFORE first paint. Prevents flash on refresh. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (!theme) {
                    theme = 'light';
                  }
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  }
                  var color = localStorage.getItem('primaryColor');
                  if (!color || color === '#f97316') {
                    color = '#166534';
                    localStorage.setItem('primaryColor', color);
                  }
                  document.documentElement.style.setProperty('--primary-theme-color', color);
                } catch(e) {}
              })()
            `,
          }}
        />
      </head>
      <body
        className={`${inter.variable} antialiased`}
      >
        <AuthProvider>
          <ThemeProvider>
            <Navigation>{children}</Navigation>
            <ToastContainer position="top-right" autoClose={3000} />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
