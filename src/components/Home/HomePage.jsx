import { Suspense } from "react";
import ErrorBoundary from "../common/ErrorBoundary";
import HomeHero from "./HomeHero";
import HomeSections from "./HomeSections";
import "./Home.css";

// The first screen shows at once; everything below loads on its own
export default function HomePage({ onNavigate, loader }) {
  return (
    <main className="hm">
      <HomeHero onNavigate={onNavigate} />
      <ErrorBoundary>
        <Suspense fallback={loader}><HomeSections onNavigate={onNavigate} /></Suspense>
      </ErrorBoundary>
    </main>
  );
}
