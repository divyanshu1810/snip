import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log In",
  description: "Access your Snip account to shorten, manage, and track your URLs in our high-performance dashboard.",
  alternates: {
    canonical: "/login",
  },
};

export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
