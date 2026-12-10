import type { AppProps } from "next/app";
import Head from "next/head";
import { Inter, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LoadingOverlay } from "@/components/ui/loading-overlay";
import PrivateLayout from "@/layout/private-layout";
import { ToastProvider } from "@/provider/ToastProvider";

const inter = Inter({ subsets: ["latin"] });
const mono = JetBrains_Mono({ subsets: ["latin"] });

export default function DevOSApp({ Component, pageProps, router }: AppProps) {
  const privatePage = router.pathname === "/" || router.pathname.startsWith("/Private/");
  return (
    <AuthProvider>
      <ThemeProvider>
        <Head>
          <title>DevOS — Developer Second Brain</title>
          <meta name="description" content="Your personal, offline command center for becoming a better software engineer." />
          <link rel="manifest" href="/manifest.json" />
          <link rel="icon" href="/icon.svg" type="image/svg+xml" />
          <link rel="icon" href="/icon.png" type="image/png" />
          <link rel="apple-touch-icon" href="/icon.png" />
        </Head>
        <style jsx global>{`
          :root {
            --font-inter: ${inter.style.fontFamily};
            --font-mono: ${mono.style.fontFamily};
          }
        `}</style>
        <LoadingOverlay />
        {privatePage ? (
          <PrivateLayout><Component {...pageProps} /></PrivateLayout>
        ) : (
          <Component {...pageProps} />
        )}
        <ToastProvider />
      </ThemeProvider>
    </AuthProvider>
  );
}
