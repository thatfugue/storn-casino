import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { MaintenanceGuard } from "@/components/MaintenanceGuard";
import { AppWrapper } from "@/components/AppWrapper";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Storn: Best Casino Games & IRL Bets for Torn",
  description: "The ultimate Torn casino experience.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} h-[100dvh] w-full overscroll-none bg-[#1a2c38] text-white flex overflow-hidden`}>
        <MaintenanceGuard>
          <AppWrapper>
            <div className="flex w-full h-full flex-col md:flex-row">
              <Sidebar />
              
              <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
                <Navbar />
                
                <main className="flex-1 overflow-y-auto w-full p-4 pb-20 md:p-8">
                  {children}
                </main>
                
                <MobileBottomNav />
              </div>
            </div>
            <Analytics />
            <SpeedInsights />
          </AppWrapper>
        </MaintenanceGuard>
      </body>
    </html>
  );
}
