import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create an Account",
  description: "Get started with Snip and shorten, optimize, and secure your long links in seconds.",
  alternates: {
    canonical: "/register",
  },
};

export default function RegisterLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
