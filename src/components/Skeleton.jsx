import { T } from "@/theme";

export function SkeletonStyles() {
  return (
    <style>{`
      @keyframes shimmer {
        0%   { background-position: -400px 0; }
        100% { background-position: 400px 0; }
      }
      .sk {
        background: linear-gradient(90deg, ${T.surface} 25%, ${T.card} 50%, ${T.surface} 75%);
        background-size: 800px 100%;
        animation: shimmer 1.4s infinite linear;
        border-radius: 6px;
      }
    `}</style>
  );
}

function Sk({ w = "100%", h = 14, r = 6, style = {} }) {
  return <div className="sk" style={{ width: w, height: h, borderRadius: r, ...style }}/>;
}

export function SkeletonCatchCard() {
  return (
    <div style={{ background: T.card, borderRadius: 14, overflow: "hidden", marginBottom: 12 }}>
      <Sk h={200} r={0}/>
      <div style={{ padding: 14 }}>
        <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
          <Sk w={40} h={40} r={20}/>
          <div style={{ flex: 1 }}><Sk w="60%" h={13} style={{ marginBottom: 6 }}/><Sk w="40%" h={11}/></div>
        </div>
        <Sk w="80%" h={13} style={{ marginBottom: 8 }}/>
        <Sk w="50%" h={11}/>
      </div>
    </div>
  );
}

export function SkeletonAllerChasser() {
  return (
    <div style={{ padding: 16 }}>
      <Sk h={48} r={10} style={{ marginBottom: 16 }}/>
      {[1,2,3].map(i => (
        <div key={i} style={{ background: T.card, borderRadius: 14, padding: 16, marginBottom: 12 }}>
          <Sk w="40%" h={12} style={{ marginBottom: 10 }}/>
          <div style={{ display: "flex", gap: 12 }}>
            {[1,2,3].map(j => <Sk key={j} h={52} style={{ flex: 1 }}/>)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonCarte() {
  return (
    <div>
      <Sk h={320} r={0}/>
      <div style={{ padding: 16 }}>
        {[1,2,3].map(i => (
          <div key={i} style={{ display: "flex", gap: 12, marginBottom: 14 }}>
            <Sk w={52} h={52} r={10}/>
            <div style={{ flex: 1 }}><Sk w="70%" h={13} style={{ marginBottom: 6 }}/><Sk w="50%" h={11}/></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonConversation() {
  return (
    <div style={{ padding: "12px 16px" }}>
      {[1,2,3,4].map(i => (
        <div key={i} style={{ display: "flex", gap: 12, marginBottom: 16 }}>
          <Sk w={48} h={48} r={24}/>
          <div style={{ flex: 1 }}><Sk w="50%" h={13} style={{ marginBottom: 6 }}/><Sk w="80%" h={11}/></div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonProfil() {
  return (
    <div>
      <Sk h={140} r={0}/>
      <div style={{ padding: 16 }}>
        <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
          <Sk w={80} h={80} r={40}/>
          <div style={{ flex: 1, paddingTop: 8 }}><Sk w="60%" h={16} style={{ marginBottom: 8 }}/><Sk w="40%" h={12}/></div>
        </div>
        <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
          {[1,2,3].map(i => <div key={i} style={{ flex: 1, background: T.card, borderRadius: 10, padding: 12 }}><Sk w="50%" h={20} style={{ marginBottom: 4 }}/><Sk w="70%" h={11}/></div>)}
        </div>
      </div>
    </div>
  );
}
