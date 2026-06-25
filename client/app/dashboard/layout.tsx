import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "View real-time click statistics, manage custom Base62 short links, and configure expiry dates.",
  alternates: {
    canonical: "/dashboard",
  },
};

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
