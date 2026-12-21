import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Game = lazy(() => import("@/game/Game"));

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Tide Rush — Outswim the Shark" },
      {
        name: "description",
        content:
          "Play Tide Rush, a free undersea endless runner. Dodge the reef, grab pearls and stay ahead of the shark as a fish, seahorse, turtle or jellyfish.",
      },
      { property: "og:title", content: "Tide Rush — Outswim the Shark" },
      {
        property: "og:description",
        content: "A free undersea endless runner. Dodge the reef, grab pearls and stay ahead of the shark.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main>
      <h1 className="sr-only">Tide Rush — an undersea endless runner</h1>
      <Suspense
        fallback={
          <div className="fixed inset-0 flex items-center justify-center bg-background">
            <p className="text-logo text-4xl text-accent">Tide Rush</p>
          </div>
        }
      >
        <Game />
      </Suspense>
          <footer className="fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-xs text-white/80 backdrop-blur-sm">
        <a href="/support.html" className="hover:text-white underline">Support</a>
        <span>•</span>
        <a href="/privacy.html" className="hover:text-white underline">Privacy Policy</a>
      </footer>
    </main>
  );
}
