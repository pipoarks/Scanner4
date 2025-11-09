import { useState } from "react";
import { CandleNumberSlider } from "../CandleNumberSlider";

export default function CandleNumberSliderExample() {
  const [value, setValue] = useState(75);

  return (
    <div className="w-96">
      <CandleNumberSlider
        value={value}
        onChange={setValue}
        targetTime="15:25:00"
      />
    </div>
  );
}
