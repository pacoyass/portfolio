import { Inter } from "next/font/google";
import "./globals.css";
import { SessionCheck } from "@/components/SessionCheck";
import { AuthProvider } from "@/context/AuthContext";
import { GoogleAuthProvider } from "@/features/auth/components/GoogleAuthProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Advanced Auth System",
  description:
    "A high-security authentication system with Express.js and Next.js",
};

export default async function RootLayout({
  children,
}) {

  return (
    <html lang="en">
      <body className={inter.className}>
        <GoogleAuthProvider>
          <AuthProvider>
            <SessionCheck />
            {children}
          </AuthProvider>
        </GoogleAuthProvider>
      </body>
    </html>
  );
}

