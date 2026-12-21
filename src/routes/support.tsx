import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/support")({
  component: SupportPage,
});

function SupportPage() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "linear-gradient(180deg, #06283D 0%, #1363DF 100%)", color: "#fff", minHeight: "100vh", padding: "32px 16px" }}>
      <div style={{ maxWidth: 640, margin: "0 auto", background: "rgba(6,40,61,0.88)", borderRadius: 16, padding: 28, border: "1px solid rgba(255,255,255,0.2)" }}>
        <h1 style={{ color: "#47B5FF", marginTop: 0 }}>Tide Rush Support</h1>
        <p>Need help with <strong>Tide Rush</strong>, have feedback, or want to report a bug? Reach out anytime.</p>
        <p><a href="mailto:Declan.cranley2000@gmail.com?subject=Tide%20Rush%20Support" style={{ display: "inline-block", background: "#FF8C00", color: "#fff", fontWeight: 700, textDecoration: "none", padding: "12px 20px", borderRadius: 10 }}>Email Support: Declan.cranley2000@gmail.com</a></p>
        <h2 style={{ color: "#DFF6FF", marginTop: 24 }}>Frequently Asked Questions</h2>
        <p><strong>How do I play Tide Rush?</strong><br />Swipe left or right to switch across three reef lanes, swipe up to jump hazards, and swipe down to dive under obstacles while outswimming the Great White Shark.</p>
        <p><strong>How do I unlock new sea creatures?</strong><br />Start with 3 free starter fish (Coral, Indigo, and Sunny), collect glowing pearls during your runs and daily goals, and use your pearls in the Character Shop to unlock 100+ additional ocean creatures across 10 categories.</p>
        <p><strong>How is my progress saved?</strong><br />Your high scores, pearls, and unlocked sea creatures are saved automatically on your device.</p>
        <p style={{ marginTop: 28, fontSize: 14, color: "#A6D1E6" }}><a href="/" style={{ color: "#47B5FF" }}>Back to Game</a> &bull; <a href="/privacy" style={{ color: "#47B5FF" }}>Privacy Policy</a></p>
      </div>
    </div>
  );
}
