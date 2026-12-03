import { forwardRef } from "react";
import { AthenaSilhouette } from "./AthenaSilhouette";

export const AthenaBackground = forwardRef<SVGRectElement>(
  function AthenaBackground(_, spearRef) {
    return (
      <div className="athena-layer" aria-hidden="true">
        <AthenaSilhouette ref={spearRef} />
      </div>
    );
  }
);
