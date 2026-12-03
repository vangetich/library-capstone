import { forwardRef } from "react";

export const AthenaSilhouette = forwardRef<SVGRectElement>(
  function AthenaSilhouette(_, spearRef) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-[3%] h-[320px] w-[190px] select-none text-[#8B6A2B] sm:right-[5%] sm:h-[400px] sm:w-[230px] lg:h-[460px] lg:w-[270px] dark:text-[#F4B942]"
      >
        <svg viewBox="0 0 400 700" className="h-full w-full overflow-visible">
          <g fill="currentColor">
            {/* Classical Sculptural Peplos & Figure */}
            <path d="M130 180L110 470H270L250 180Z" opacity=".12" />

            {/* Hoplite Shield */}
            <ellipse cx="80" cy="330" rx="55" ry="90" opacity=".08" />

            {/* Ceremonial Spear (target for geometric wave collision) */}
            <rect
              ref={spearRef}
              x="300"
              y="100"
              width="6"
              height="500"
              rx="4"
              opacity=".18"
            />
          </g>
        </svg>
      </div>
    );
  }
);
