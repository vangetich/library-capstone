"use client";

import { forwardRef } from "react";
import { AthenaSilhouette } from "./AthenaSilhouette";

export const AthenaBackground = forwardRef<SVGRectElement>(
  function AthenaBackground(_, spearRef) {
    return (
      <div className="athena-layer" aria-hidden="true">
        <div className="athena-container">
          <div className="spear-aura" aria-hidden="true" />
          <AthenaSilhouette ref={spearRef} />
        </div>
      </div>
    );
  }
);

export default AthenaBackground;
