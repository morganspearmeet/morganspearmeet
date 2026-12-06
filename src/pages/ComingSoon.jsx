export default function ComingSoon() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#0d1b24",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: '"Outfit", system-ui, sans-serif',
      padding: 24,
      textAlign: "center",
    }}>
      <img src="/icon-192.png" alt="SpearMeet" style={{ width: 72, height: 72, borderRadius: 18, marginBottom: 24 }}/>
      <div style={{ fontSize: 28, fontWeight: 900, color: "#fff", marginBottom: 8, letterSpacing: -0.5 }}>
        SpearMeet
      </div>
      <div style={{ fontSize: 15, color: "#7ba7bf", maxWidth: 300, lineHeight: 1.6 }}>
        La communauté des chasseurs sous-marins.<br/>Bientôt disponible.
      </div>
    </div>
  );
}
