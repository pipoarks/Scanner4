import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";

interface ResolutionSelectorProps {
  resolution: string;
  onResolutionChange: (value: string) => void;
  marketOpen: string;
  onMarketOpenChange: (value: string) => void;
}

const resolutions = [
  { value: "5m", label: "5 min" },
  { value: "15m", label: "15 min" },
  { value: "30m", label: "30 min" },
  { value: "1h", label: "1 hour" },
];

export function ResolutionSelector({
  resolution,
  onResolutionChange,
  marketOpen,
  onMarketOpenChange,
}: ResolutionSelectorProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium uppercase tracking-wide">
          Resolution
        </label>
        <RadioGroup
          value={resolution}
          onValueChange={onResolutionChange}
          className="flex gap-4"
        >
          {resolutions.map((res) => (
            <div key={res.value} className="flex items-center space-x-2">
              <RadioGroupItem
                value={res.value}
                id={res.value}
                data-testid={`radio-resolution-${res.value}`}
              />
              <Label htmlFor={res.value} className="cursor-pointer">
                {res.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <label htmlFor="market-open" className="text-sm font-medium uppercase tracking-wide">
          Market Open Time
        </label>
        <Input
          id="market-open"
          type="time"
          value={marketOpen}
          onChange={(e) => onMarketOpenChange(e.target.value)}
          className="w-40 font-mono"
          data-testid="input-market-open"
        />
      </div>
    </div>
  );
}
