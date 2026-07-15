'use client';

import { useEffect, useState } from 'react';

const MESSAGES = [
  <>SPEND <span className="font-semibold">$200+</span> FOR <span className="font-semibold">FREE AUSPOST EXPRESS</span></>,
  <>EVERY LOT <span className="font-semibold">HPLC-VERIFIED</span> · PER-BATCH CERTIFICATE OF ANALYSIS</>,
  <>AUSTRALIAN RESEARCH SUPPLY · <span className="font-semibold">SAME-DAY DISPATCH</span> MON–FRI</>,
  <>RESEARCH-USE MATERIALS ONLY · <span className="font-semibold">NOT FOR HUMAN OR ANIMAL CONSUMPTION</span></>,
  <><span className="font-semibold">SIGN UP</span> AND GET <span className="font-semibold">5% CASH BACK</span> ON ALL ORDERS</>,
];

export default function TopBanner() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 4500);
    return () => clearInterval(id);
  }, []);
  return (
    <div
      className="relative text-primary-foreground text-center py-2 text-[11px] md:text-xs tracking-[0.08em] overflow-hidden"
      style={{
        background:
          'linear-gradient(90deg, hsl(var(--primary)) 0%, hsl(152 35% 38%) 50%, hsl(var(--primary)) 100%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer-text 14s linear infinite',
      }}
    >
      <div key={i} className="container animate-fade-in relative">
        {MESSAGES[i]}
      </div>
    </div>
  );
}
