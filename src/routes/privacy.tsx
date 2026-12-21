import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "linear-gradient(180deg, #06283D 0%, #1363DF 100%)", color: "#fff", minHeight: "100vh", padding: "32px 16px" }}>
      <div style={{ maxWidth: 640, margin: "0 auto", background: "rgba(6,40,61,0.88)", borderRadius: 16, padding: 28, border: "1px solid rgba(255,255,255,0.2)" }}>
        <h1 style={{ color: "#47B5FF", marginTop: 0 }}>Privacy Policy for Tide Rush</h1>
        <p><strong>Effective Date:</strong> December 21, 2026</p>
        <h2>1. Information We Collect</h2>
        <p>Tide Rush does not require account registration and does not collect, store, or transmit personally identifiable information. High scores, coins, pearls, and unlocked sea creatures are stored locally on your device.</p>
        <h2>2. In-App Purchases</h2>
        <p>Optional in-app purchases are processed securely through Apple App Store / RevenueCat. We never receive your payment card or Apple ID billing details.</p>
        <h2>3. Advertising &amp; Tracking</h2>
        <p>Tide Rush does not use third-party ad networks and does not track you across apps or websites.</p>
        <h2>4. Contact Us</h2>
        <p>Questions? Contact us at <a href="mailto:Declan.cranley2000@gmail.com" style={{ color: "#47B5FF" }}>Declan.cranley2000@gmail.com</a>.</p>
        <p style={{ marginTop: 28, fontSize: 14, color: "#A6D1E6" }}><a href="/" style={{ color: "#47B5FF" }}>Back to Game</a> &bull; <a href="/support" style={{ color: "#47B5FF" }}>Support</a></p>
      </div>
    </div>
  );
}
