import { useState } from "react";
import { ResolutionSelector } from "../ResolutionSelector";

export default function ResolutionSelectorExample() {
  const [resolution, setResolution] = useState("5m");
  const [marketOpen, setMarketOpen] = useState("09:15");

  return (
    <div className="w-96">
      <ResolutionSelector
        resolution={resolution}
        onResolutionChange={setResolution}
        marketOpen={marketOpen}
        onMarketOpenChange={setMarketOpen}
      />
    </div>
  );
}
