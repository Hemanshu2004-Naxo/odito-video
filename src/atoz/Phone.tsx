/**
 * Titanium phone + the shopping app in dark mode, rebuilt by eye (no logos, fictional store).
 * App content is designed once at 390 x 844 points and scaled into the screen.
 */
import React from "react";
import { Img, staticFile } from "remotion";
import { C, QUERY } from "./theme";

export const APP_W = 390;
export const APP_H = 844;

export type PhoneGeom = { left: number; top: number; PW: number; PH: number; b: number; k: number; sx: number; sy: number };
/** Phone geometry centred at (cx, cy) for a given body width. */
export const phoneGeom = (cx: number, cy: number, PW: number): PhoneGeom => {
  const b = PW * 0.042;
  const k = (PW - 2 * b) / APP_W;
  const PH = APP_H * k + 2 * b;
  const left = cx - PW / 2;
  const top = cy - PH / 2;
  return { left, top, PW, PH, b, k, sx: left + b, sy: top + b };
};
/** App point → world px. */
export const appToWorld = (g: PhoneGeom, x: number, y: number) => ({ x: g.sx + x * g.k, y: g.sy + y * g.k });

export const FONT = "Inter, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif";

export const PRODUCTS = [
  { title: "Auralis Pro ANC Wireless Headphones, 50h Battery, Over-Ear", price: "129", cents: "99", rating: 4.6, count: "12,418", hue: 0 },
  { title: "Vela Over-Ear Bluetooth Headphones, Deep Bass, Foldable", price: "89", cents: "99", rating: 4.4, count: "8,903", hue: 150 },
  { title: "Nord Studio Wireless Headphones, 60h Playtime, Hi-Res", price: "149", cents: "00", rating: 4.7, count: "5,276", hue: 190 },
  { title: "Kite Lite Bluetooth Headphones with Mic, Lightweight", price: "39", cents: "99", rating: 4.3, count: "21,047", hue: 290 },
  { title: "Lumen Sport Wireless Headphones, Sweat Resistant", price: "59", cents: "99", rating: 4.5, count: "3,388", hue: 95 },
  { title: "Oro Fold Wireless Headphones, Travel Case Included", price: "74", cents: "99", rating: 4.2, count: "1,962", hue: 330 },
];

export const Stars: React.FC<{ rating: number; size?: number }> = ({ rating, size = 12 }) => (
  <span style={{ display: "inline-flex", gap: size * 0.08 }}>
    {[0, 1, 2, 3, 4].map((i) => {
      const f = Math.max(0, Math.min(1, rating - i));
      return (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <defs>
            <linearGradient id={`st${i}${Math.round(f * 100)}`}>
              <stop offset={f} stopColor="#FFA41C" />
              <stop offset={f} stopColor="#4A4D50" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
            fill={`url(#st${i}${Math.round(f * 100)})`}
          />
        </svg>
      );
    })}
  </span>
);

const Glass: React.FC<{ size: number; color?: string }> = ({ size, color = "#C8CCCF" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </svg>
);

export const ProductPhoto: React.FC<{ hue: number; style?: React.CSSProperties; pan?: number }> = ({ hue, style, pan = 0 }) => (
  <div style={{ overflow: "hidden", position: "relative", ...style }}>
    <Img
      src={staticFile("atoz/headphones.jpg")}
      style={{
        position: "absolute",
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: `${50 + pan}% 55%`,
        filter: `hue-rotate(${hue}deg) saturate(${hue ? 0.85 : 1})`,
        transform: "scale(1.12)",
      }}
    />
  </div>
);

/** Result card at 172 x 250 points. */
export const ProductCard: React.FC<{ i: number }> = ({ i }) => {
  const p = PRODUCTS[i];
  return (
    <div
      style={{
        width: 172,
        height: 250,
        background: C.card,
        borderRadius: 12,
        overflow: "hidden",
        fontFamily: FONT,
        color: C.white,
        position: "relative",
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)",
      }}
    >
      <ProductPhoto hue={p.hue} style={{ width: 172, height: 124 }} />
      <div style={{ padding: "8px 10px 0" }}>
        <div style={{ fontSize: 12.5, lineHeight: "16px", height: 32, overflow: "hidden", fontWeight: 500 }}>{p.title}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 6, fontSize: 11, color: C.muted }}>
          <span style={{ color: C.white }}>{p.rating}</span>
          <Stars rating={p.rating} size={11} />
          <span>({p.count})</span>
        </div>
        <div style={{ marginTop: 6, display: "flex", alignItems: "flex-start", fontWeight: 700 }}>
          <span style={{ fontSize: 11, marginTop: 3 }}>$</span>
          <span style={{ fontSize: 22, lineHeight: "24px" }}>{p.price}</span>
          <span style={{ fontSize: 11, marginTop: 3 }}>{p.cents}</span>
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
          FREE delivery <b style={{ color: C.white }}>Today</b>
        </div>
      </div>
    </div>
  );
};

export const RESULT_SLOTS = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 16 + (i % 2) * 186, y: 196 + Math.floor(i / 2) * 264 }));

const SUGGEST_POOL = [
  "wireless headphones",
  "wireless headphones bluetooth",
  "wireless headphones noise cancelling",
  "wireless headphones over ear",
  "wireless headphones for sleeping",
  "wireless headphones for kids",
  "wireless earbuds",
  "wireless charger",
  "wireless mouse",
  "winter gloves",
  "water bottle",
  "watch band",
  "wall art",
];
export const suggestionsFor = (typed: string) =>
  typed.length === 0 ? [] : SUGGEST_POOL.filter((s) => s.startsWith(typed) && s !== typed).slice(0, 6);

const StatusBar: React.FC = () => (
  <div style={{ position: "absolute", left: 0, top: 0, width: APP_W, height: 54, fontFamily: FONT, color: "#fff" }}>
    <div style={{ position: "absolute", left: 40, top: 18, fontSize: 16, fontWeight: 600 }}>9:41</div>
    <div style={{ position: "absolute", right: 30, top: 20, display: "flex", gap: 6, alignItems: "center" }}>
      <svg width="18" height="12" viewBox="0 0 18 12" fill="#fff">
        <rect x="0" y="8" width="3" height="4" rx="1" />
        <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
        <rect x="10" y="3" width="3" height="9" rx="1" />
        <rect x="15" y="0" width="3" height="12" rx="1" />
      </svg>
      <svg width="26" height="12" viewBox="0 0 26 12">
        <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" fill="none" stroke="#fff" opacity="0.5" />
        <rect x="2.5" y="2.5" width="16" height="7" rx="2" fill="#fff" />
        <rect x="24" y="4" width="1.6" height="4" rx="0.8" fill="#fff" opacity="0.5" />
      </svg>
    </div>
  </div>
);

export const SearchHeader: React.FC<{ text: string; caret?: boolean; focused?: boolean }> = ({ text, caret, focused }) => (
  <>
    <div style={{ position: "absolute", left: 0, top: 0, width: APP_W, height: 150, background: "linear-gradient(180deg,#15282C 0%,#0F1111 100%)" }} />
    <StatusBar />
    <div
      style={{
        position: "absolute",
        left: 14,
        top: 62,
        width: 362,
        height: 44,
        borderRadius: 10,
        background: C.card,
        boxShadow: `inset 0 0 0 1px ${focused ? "rgba(255,153,0,0.35)" : C.cardLine}`,
        display: "flex",
        alignItems: "center",
        fontFamily: FONT,
      }}
    >
      <div style={{ marginLeft: 12, display: "flex" }}>
        <Glass size={19} />
      </div>
      <div style={{ marginLeft: 10, fontSize: 16.5, color: text ? C.white : "#8B9094", whiteSpace: "nowrap", flex: 1 }}>
        {text || "Search or ask a question"}
        {caret ? <span style={{ display: "inline-block", width: 2, height: 20, background: C.orange, marginLeft: 1, verticalAlign: -4 }} /> : null}
      </div>
      <svg style={{ marginRight: 14 }} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C8CCCF" strokeWidth="2" strokeLinecap="round">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </svg>
    </div>
    <div style={{ position: "absolute", left: 16, top: 118, fontFamily: FONT, fontSize: 13, color: C.muted, display: "flex", gap: 6, alignItems: "center" }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#C8CCCF" strokeWidth="2">
        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.4" />
      </svg>
      Deliver to Alex · New York 10001
    </div>
  </>
);

export const SearchScreen: React.FC<{ typed: string; caretOn: boolean; listOpacity: number }> = ({ typed, caretOn, listOpacity }) => {
  const rows = suggestionsFor(typed);
  return (
    <div style={{ position: "absolute", inset: 0, background: C.app }}>
      <SearchHeader text={typed} caret={caretOn} focused />
      <div style={{ position: "absolute", left: 0, top: 148, width: APP_W, opacity: listOpacity, fontFamily: FONT }}>
        {rows.map((r) => (
          <div key={r} style={{ height: 50, display: "flex", alignItems: "center", borderBottom: "1px solid #24282B", padding: "0 18px", gap: 14 }}>
            <Glass size={16} color="#8B9094" />
            <div style={{ fontSize: 16, color: C.white, flex: 1, whiteSpace: "nowrap" }}>
              <span style={{ color: "#B9BEC2" }}>{typed}</span>
              <b>{r.slice(typed.length)}</b>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B9094" strokeWidth="2" strokeLinecap="round">
              <path d="M18 18L6 6M6 15V6h9" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ResultsScreen: React.FC<{ hideCards: boolean; gridOpacity: number }> = ({ hideCards, gridOpacity }) => (
  <div style={{ position: "absolute", inset: 0, background: C.app }}>
    <SearchHeader text={QUERY} />
    <div style={{ position: "absolute", left: 16, top: 152, fontFamily: FONT, opacity: gridOpacity }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: C.white }}>Results</div>
      <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>Check each product page for other buying options.</div>
    </div>
    {!hideCards &&
      RESULT_SLOTS.map((s, i) => (
        <div key={i} style={{ position: "absolute", left: s.x, top: s.y, opacity: gridOpacity }}>
          <ProductCard i={i} />
        </div>
      ))}
  </div>
);

/** Buy Now button rect in app points. */
export const BUY = { x: 16, y: 726, w: 358, h: 48 };
export const CART = { x: 16, y: 668, w: 358, h: 48 };

export const ProductScreen: React.FC<{ fill: number; press: number; photoOpacity?: number }> = ({ fill, press, photoOpacity = 1 }) => {
  const p = PRODUCTS[0];
  return (
    <div style={{ position: "absolute", inset: 0, background: C.app, fontFamily: FONT, color: C.white }}>
      <SearchHeader text={QUERY} />
      <div style={{ position: "absolute", left: 16, right: 16, top: 146, display: "flex", justifyContent: "space-between", fontSize: 13 }}>
        <span style={{ color: C.link }}>Visit the Auralis Store</span>
        <span style={{ display: "flex", gap: 5, alignItems: "center", color: C.muted }}>
          <span style={{ color: C.white }}>{p.rating}</span>
          <Stars rating={p.rating} size={12} />
          <span style={{ color: C.link }}>{p.count}</span>
        </span>
      </div>
      <div style={{ position: "absolute", left: 16, right: 16, top: 170, fontSize: 15, lineHeight: "20px" }}>{p.title}</div>
      <div style={{ position: "absolute", left: 0, top: 218, width: APP_W, height: 300, opacity: photoOpacity }}>
        <ProductPhoto hue={0} style={{ width: APP_W, height: 300 }} />
      </div>
      <div style={{ position: "absolute", left: 0, width: APP_W, top: 526, display: "flex", justifyContent: "center", gap: 6 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ width: 6, height: 6, borderRadius: 3, background: i === 0 ? C.white : "#4A4D50" }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 16, top: 546, display: "flex", alignItems: "flex-start", fontWeight: 600 }}>
        <span style={{ fontSize: 15, marginTop: 5 }}>$</span>
        <span style={{ fontSize: 36, lineHeight: "40px" }}>{p.price}</span>
        <span style={{ fontSize: 15, marginTop: 5 }}>{p.cents}</span>
      </div>
      <div style={{ position: "absolute", left: 16, top: 596, fontSize: 14, color: C.muted }}>
        FREE delivery <b style={{ color: C.white }}>Today</b>. Order within <span style={{ color: C.green }}>3 hrs 12 mins</span>
      </div>
      <div style={{ position: "absolute", left: 16, top: 622, fontSize: 17, color: C.green, fontWeight: 500 }}>In Stock</div>
      <div
        style={{
          position: "absolute",
          left: CART.x,
          top: CART.y,
          width: CART.w,
          height: CART.h,
          borderRadius: 24,
          background: C.cart,
          color: "#0F1111",
          fontSize: 16,
          fontWeight: 500,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Add to Cart
      </div>
      <div
        style={{
          position: "absolute",
          left: BUY.x,
          top: BUY.y,
          width: BUY.w,
          height: BUY.h,
          borderRadius: 24,
          overflow: "hidden",
          background: "#2A2C2E",
          boxShadow: `inset 0 0 0 1.5px rgba(255,164,28,${0.55 * (1 - fill)})`,
          transform: `scale(${1 - press * 0.045})`,
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: C.buy }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            fontWeight: 500,
            color: fill > 0.5 ? "#0F1111" : C.white,
          }}
        >
          Buy Now
        </div>
      </div>
      <TabBar />
    </div>
  );
};

const TabBar: React.FC = () => (
  <div style={{ position: "absolute", left: 0, bottom: 0, width: APP_W, height: 62, background: "#0B0C0C", borderTop: "1px solid #222", display: "flex", justifyContent: "space-around", paddingTop: 10 }}>
    {[
      "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
      "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0",
      "M3 4h3l2.5 11h10L21 7H7.5M10 20a1 1 0 1 0 0-.1M17 20a1 1 0 1 0 0-.1",
      "M4 7h16M4 12h16M4 17h16",
    ].map((d, i) => (
      <svg key={i} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={i === 0 ? "#FFA41C" : "#C8CCCF"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    ))}
  </div>
);

export const OrderSheet: React.FC<{ p: number }> = ({ p }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      width: APP_W,
      top: 844 - 330 * p,
      height: 360,
      background: "#1A1C1E",
      borderRadius: "18px 18px 0 0",
      boxShadow: "0 -20px 40px rgba(0,0,0,0.5)",
      fontFamily: FONT,
      color: C.white,
      textAlign: "center",
    }}
  >
    <div style={{ width: 40, height: 5, borderRadius: 3, background: "#444", margin: "10px auto 0" }} />
    <svg width="64" height="64" viewBox="0 0 64 64" style={{ marginTop: 22 }}>
      <circle cx="32" cy="32" r="30" fill={C.green} />
      <path d="M19 33l9 9 17-19" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="44" strokeDashoffset={44 * (1 - Math.min(1, p * 1.4))} />
    </svg>
    <div style={{ fontSize: 22, fontWeight: 700, marginTop: 14 }}>Order placed, thank you.</div>
    <div style={{ fontSize: 14, color: C.muted, marginTop: 6 }}>
      Arriving <b style={{ color: C.white }}>today</b> by 9 PM
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 20px 0", padding: 10, background: C.card, borderRadius: 12, textAlign: "left" }}>
      <ProductPhoto hue={0} style={{ width: 52, height: 52, borderRadius: 8 }} />
      <div style={{ fontSize: 13, lineHeight: "17px" }}>Auralis Pro ANC Wireless Headphones</div>
    </div>
  </div>
);

/** The phone body. `children` = app content at 390x844 (absolute). `overlay` = svg in app coords drawn above the app. */
export const Phone: React.FC<{ g: PhoneGeom; children?: React.ReactNode; overlay?: React.ReactNode; screenGlow?: number }> = ({ g, children, overlay, screenGlow = 0 }) => {
  const r = g.PW * 0.15;
  const sr = r - g.b * 0.9;
  return (
    <div style={{ position: "absolute", left: g.left, top: g.top, width: g.PW, height: g.PH }}>
      {/* shadow */}
      <div style={{ position: "absolute", left: "8%", right: "8%", top: "6%", bottom: "-3%", borderRadius: r, boxShadow: `0 ${g.PW * 0.12}px ${g.PW * 0.22}px rgba(0,0,0,0.75)` }} />
      {/* titanium band */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: r,
          background: "linear-gradient(115deg,#5E6166 0%,#C9CBCF 18%,#7D8086 34%,#3E4045 52%,#A9ACB1 70%,#55585D 86%,#BFC1C5 100%)",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.35), inset 0 0 6px rgba(0,0,0,0.6)",
        }}
      />
      {/* side buttons */}
      <div style={{ position: "absolute", left: -g.PW * 0.012, top: g.PH * 0.2, width: g.PW * 0.014, height: g.PH * 0.05, borderRadius: 3, background: "#8A8D92" }} />
      <div style={{ position: "absolute", left: -g.PW * 0.012, top: g.PH * 0.28, width: g.PW * 0.014, height: g.PH * 0.08, borderRadius: 3, background: "#8A8D92" }} />
      <div style={{ position: "absolute", right: -g.PW * 0.012, top: g.PH * 0.25, width: g.PW * 0.014, height: g.PH * 0.11, borderRadius: 3, background: "#8A8D92" }} />
      {/* black bezel */}
      <div style={{ position: "absolute", inset: g.b * 0.32, borderRadius: r - g.b * 0.3, background: "#050505" }} />
      {/* screen */}
      <div style={{ position: "absolute", left: g.b, top: g.b, width: g.PW - 2 * g.b, height: g.PH - 2 * g.b, borderRadius: sr, overflow: "hidden", background: C.app }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: APP_W, height: APP_H, transform: `scale(${g.k})`, transformOrigin: "0 0" }}>
          {children}
          {overlay ? (
            <svg width={APP_W} height={APP_H} viewBox={`0 0 ${APP_W} ${APP_H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              {overlay}
            </svg>
          ) : null}
          {/* dynamic island */}
          <div style={{ position: "absolute", left: APP_W / 2 - 62, top: 11, width: 124, height: 36, borderRadius: 18, background: "#000" }} />
        </div>
        {/* glass reflection */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(125deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.0) 32%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.04) 100%)" }} />
        {screenGlow > 0 ? <div style={{ position: "absolute", inset: 0, background: "#FFE7C2", opacity: screenGlow }} /> : null}
      </div>
    </div>
  );
};
