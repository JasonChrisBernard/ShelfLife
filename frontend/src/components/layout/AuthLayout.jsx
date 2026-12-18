import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Icon, Logo, ProduceIllustration } from "../ui";
import RouteFallback from "./RouteFallback";

const FEATURES = [
  ["pantry", "Your pantry in one place"],
  ["hourglass", "Know what to use first"],
  ["chart", "See what you waste"],
];

/** Public-page layout: brand panel (desktop) and a frosted card that holds the sign-in forms. */
function AuthLayout() {
  return (
    <div className="auth-layout">
      <section className="auth-layout__brand" aria-hidden="true">
        <Logo size={52} tagline="Track · Use · Save" />
        <p className="auth-layout__headline">Smarter food management for a waste-free lifestyle.</p>
        <p className="auth-layout__copy">Track what you have, use it before it expires, and waste less.</p>
        <ul className="auth-layout__features">
          {FEATURES.map(([icon, text]) => (
            <li key={text}>
              <Icon name={icon} size={18} />
              {text}
            </li>
          ))}
        </ul>
        <ProduceIllustration className="auth-layout__art" />
      </section>

      <div className="auth-layout__panel">
        <div className="auth-layout__card ui-glass">
          <Logo size={44} tagline="Track · Use · Save" className="auth-layout__logo" />
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
