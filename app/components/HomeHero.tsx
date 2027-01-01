import { StatusLabel } from './ui/StatusLabel';

import Image from "next/image";
import { Education } from "@thatjoshguy/oneui-icons";
import HomeHeroMotion from './HomeHeroMotion';
import LegacyHomeMesh from "./LegacyHomeMesh";
import AnimatedText from "./AnimatedText";

export default function HomeHero({ environmentLabel, wallpaper, isCollege = false }: {
  wallpaper: boolean;
  environmentLabel: "Beta" | "Dev" | null;
  isCollege?: boolean;
}) {
  return (
    <div className="hero-role-wrapper">
      {environmentLabel && (
        <StatusLabel className="hero-environment-chip">{isCollege ? `College ${environmentLabel}` : environmentLabel}</StatusLabel>
      )}
      {/* Hero Section */}
      <div className="hero-section">
        {!wallpaper && <LegacyHomeMesh />}
        <HomeHeroMotion />
        <div className="hero-intro">
          {isCollege && (
            <span className="hero-college-icon" role="img" aria-label="College portfolio">
              <Education size={64} color="currentColor" aria-hidden="true" />
            </span>
          )}
          <span className="hero-subtitle">Hey, I&apos;m</span>
          <h1 className="hero-name">
            <AnimatedText text="Josh Skinner" className="hero-name-entrance" inverse condenseOnHover />
          </h1>
          <div className="hero-description">
            <span>aka</span>
            <span className="hero-brand-mark" aria-hidden="true">
              <Image src="/images/home/hero/brand-light.svg" alt="" width={37} height={25} loading="eager" className="hero-theme-asset hero-theme-asset-light" />
              <Image src="/images/home/hero/brand-dark.svg" alt="" width={37} height={25} loading="eager" className="hero-theme-asset hero-theme-asset-dark" />
            </span>
            <span className="hero-alias">That Josh Guy</span>
          </div>
        </div>
        <div id="hero-now-bar" />
      </div>
    </div>
  );
}
