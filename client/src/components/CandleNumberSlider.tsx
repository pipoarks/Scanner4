import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";

interface CandleNumberSliderProps {
  value: number;
  onChange: (value: number) => void;
  targetTime: string;
  maxCandles?: number;
}

export function CandleNumberSlider({
  value,
  onChange,
  targetTime,
  maxCandles = 75,
}: CandleNumberSliderProps) {
  const handleSliderChange = (values: number[]) => {
    onChange(values[0]);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = parseInt(e.target.value, 10);
    if (!isNaN(num) && num >= 1 && num <= maxCandles) {
      onChange(num);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium uppercase tracking-wide">
        Candle Number
      </label>
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Slider
            value={[value]}
            onValueChange={handleSliderChange}
            min={1}
            max={maxCandles}
            step={1}
            className="flex-1"
            data-testid="slider-candle-number"
          />
          <Input
            type="number"
            value={value}
            onChange={handleInputChange}
            min={1}
            max={maxCandles}
            className="w-20 font-mono"
            data-testid="input-candle-number"
          />
        </div>
        <div className="text-sm text-muted-foreground font-mono">
          Candle {value} = {targetTime}
        </div>
      </div>
    </div>
  );
}
