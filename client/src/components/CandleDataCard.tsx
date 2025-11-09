import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUp, ArrowDown, TrendingUp } from "lucide-react";

interface CandleData {
  symbol: string;
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface CandleDataCardProps {
  data: CandleData;
}

export function CandleDataCard({ data }: CandleDataCardProps) {
  const formatNumber = (num: number, decimals: number = 2) => {
    return num.toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const priceChange = data.close - data.open;
  const priceChangePercent = (priceChange / data.open) * 100;
  const isPositive = priceChange >= 0;

  return (
    <Card className="shadow-lg" data-testid="card-candle-data">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-2xl font-mono" data-testid="text-symbol">
              {data.symbol}
            </CardTitle>
            <p className="text-sm text-muted-foreground font-mono mt-1" data-testid="text-time">
              {data.time}
            </p>
          </div>
          <div className={`flex items-center gap-1 ${isPositive ? "text-chart-2" : "text-destructive"}`}>
            {isPositive ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
            <span className="font-mono font-semibold" data-testid="text-change-percent">
              {isPositive ? "+" : ""}{priceChangePercent.toFixed(2)}%
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Open
            </p>
            <p className="text-2xl font-mono font-bold" data-testid="text-open">
              {formatNumber(data.open)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Close
            </p>
            <p className="text-2xl font-mono font-bold" data-testid="text-close">
              {formatNumber(data.close)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1">
              <ArrowUp className="h-3 w-3" /> High
            </p>
            <p className="text-2xl font-mono font-bold text-chart-2" data-testid="text-high">
              {formatNumber(data.high)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1">
              <ArrowDown className="h-3 w-3" /> Low
            </p>
            <p className="text-2xl font-mono font-bold text-destructive" data-testid="text-low">
              {formatNumber(data.low)}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t">
          <p className="text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1 mb-2">
            <TrendingUp className="h-3 w-3" /> Volume
          </p>
          <p className="text-xl font-mono font-semibold" data-testid="text-volume">
            {formatNumber(data.volume, 0)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
