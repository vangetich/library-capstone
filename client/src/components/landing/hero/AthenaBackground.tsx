"use client";

import { AthenaSilhouette } from "./AthenaSilhouette";

export function AthenaBackground() {
  return (
    <div className="athena-layer" aria-hidden="true">
      <div className="athena-container">
        <AthenaSilhouette />
      </div>
    </div>
  );
}

export default AthenaBackground;
