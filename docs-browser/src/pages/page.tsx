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
import { Showcase } from "../home/Showcase";
import { ShowcaseAurora } from "../home/ShowcaseAurora";

// Docs home. Light mode is the "Paper" palette and dark mode is "Obsidian";
// both live in home/home.css and follow the site's AppearanceSwitcher.
const HomePage = () => (
  <div className="docs-home min-h-full font-sans">
    {/* The aurora spans the hero, canvas and entry cards so it shows on the first screen. */}
    <div className="home-stage relative isolate">
      <ShowcaseAurora />
      <Hero />
      {/* 🔽 Live examples: real components, patterns and pages from the docs */}
      <div className="mx-auto w-full max-w-[1200px] px-6 pb-20">
        <Showcase />
      </div>
      {/* The four entry points sit right below the canvas. */}
      <StartHere />
    </div>
    <Capabilities />
    <Why />
    <DevSection />
    <WhatsNew repositoryUrl={repository.url} />
    <HomeFooter repositoryUrl={repository.url} />
  </div>
);

export default HomePage;
