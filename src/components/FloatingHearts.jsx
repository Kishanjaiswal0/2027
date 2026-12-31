import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store';

export default function FloatingHearts() {
  const heartBurst = useAppStore((s) => s.heartBurst);
  const heartKind = useAppStore((s) => s.heartKind);
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (heartBurst === 0) return;
    const symbols =
      heartKind === 'wish'
        ? ['✨', '💛', '♥', '⭐', '💖']
        : heartKind === 'hug'
        ? ['🤍', '♥', '💛', '💕']
        : ['❤️', '💗', '💖', '♥', '💕'];

    const batch = Array.from({ length: 14 }, (_, i) => ({
      id: `${heartBurst}-${i}`,
      left: 16 + Math.random() * 68,
      delay: Math.random() * 0.45,
      dur: 2.2 + Math.random() * 1.1,
      size: 18 + Math.random() * 18,
      symbol: symbols[i % symbols.length],
    }));

    setItems((prev) => [...prev, ...batch]);
    const t = setTimeout(() => {
      setItems((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
    }, 3600);
    return () => clearTimeout(t);
  }, [heartBurst, heartKind]);

  return (
    <div className="floating-hearts" aria-hidden="true">
      {items.map((h) => (
        <span
          key={h.id}
          className="heart-particle"
          style={{
            left: `${h.left}%`,
            fontSize: `${h.size}px`,
            animationDelay: `${h.delay}s`,
            animationDuration: `${h.dur}s`,
          }}
        >
          {h.symbol}
        </span>
      ))}
    </div>
  );
}
