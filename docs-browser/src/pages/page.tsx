import { repository } from "@tailor-platform/app-shell/package.json";

import "../home/home.css";
import {
  Capabilities,
  DevSection,
  Hero,
  HomeFooter,
  StartHere,
  WhatsNew,
  Why,
} from "../home/sections";
import { HeroSwitcher, useHeroVariant } from "../home/HeroVariants";
import { Showcase } from "../home/Showcase";
import { ShowcaseAurora } from "../home/ShowcaseAurora";

// Docs home. Light mode is the "Paper" palette and dark mode is "Obsidian";
// both live in home/home.css and follow the site's AppearanceSwitcher.
const HomePage = () => {
  const [hero, setHero] = useHeroVariant();
  return (
    <div className="docs-home min-h-full font-sans">
      {/* The Aurora version adds an animated gradient behind the hero and canvas;
          it spans both so it shows on the first screen. */}
      <div className="home-stage relative isolate">
        {hero === "aurora" && <ShowcaseAurora />}
        <Hero />
        {/* 🔽 Live examples: real components, patterns and pages from the docs */}
        <div
          className={`mx-auto w-full max-w-[1200px] px-6 ${hero === "cards" ? "pb-20" : "pb-32"}`}
        >
          <Showcase />
        </div>
        {/* "Cards under canvas" version: the four entry points sit right below it. */}
        {hero === "cards" && <StartHere compact />}
      </div>
      <Capabilities />
      <Why />
      <DevSection />
      {hero !== "cards" && <StartHere />}
      <WhatsNew repositoryUrl={repository.url} />
      <HomeFooter repositoryUrl={repository.url} />
      {/* Floating switcher for comparing the two versions on real devices. */}
      <HeroSwitcher value={hero} onChange={setHero} />
    </div>
  );
};

export default HomePage;
