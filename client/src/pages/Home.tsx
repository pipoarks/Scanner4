import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Search, AlertCircle, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { StockSymbolSelector } from "@/components/StockSymbolSelector";
import { CandleNumberSlider } from "@/components/CandleNumberSlider";
import { ResolutionSelector } from "@/components/ResolutionSelector";
import { CandleDataCard } from "@/components/CandleDataCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface StockSymbol {
  value: string;
  label: string;
  name: string;
}

interface CandleResponse {
  found: boolean;
  target: string;
  doc?: {
    _id: string;
    symbol: string;
    resolution: string;
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    symbolNumber: number;
  };
  error?: string;
}

export default function Home() {
  const [symbol, setSymbol] = useState("NSE:YESBANK-EQ");
  const [date, setDate] = useState<Date | undefined>(new Date(2025, 8, 30));
  const [candleNumber, setCandleNumber] = useState(75);
  const [resolution, setResolution] = useState("5m");
  const [marketOpen, setMarketOpen] = useState("09:15");
  const [candleData, setCandleData] = useState<any>(null);
  const [isQueryingCandle, setIsQueryingCandle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: symbols = [], isLoading: isLoadingSymbols } = useQuery<StockSymbol[]>({
    queryKey: ["/api/symbols"],
  });

  const calculateTargetTime = (
    date: Date,
    candle: number,
    res: string,
    mktOpen: string
  ) => {
    const [hours, minutes] = mktOpen.split(":").map(Number);
    const resolutionMinutes = res === "5m" ? 5 : res === "15m" ? 15 : res === "30m" ? 30 : 60;
    const offsetMinutes = (candle - 1) * resolutionMinutes;
    
    const totalMinutes = hours * 60 + minutes + offsetMinutes;
    const targetHours = Math.floor(totalMinutes / 60);
    const targetMinutes = totalMinutes % 60;
    
    return `${String(targetHours).padStart(2, "0")}:${String(targetMinutes).padStart(2, "0")}:00`;
  };

  const targetTime = useMemo(
    () => date ? calculateTargetTime(date, candleNumber, resolution, marketOpen) : "00:00:00",
    [date, candleNumber, resolution, marketOpen]
  );

  const handleQuery = async () => {
    if (!symbol || !date) {
      setError("Please select a stock symbol and date");
      return;
    }

    setIsQueryingCandle(true);
    setError(null);
    setCandleData(null);

    try {
      const params = new URLSearchParams({
        symbol,
        date: format(date, "yyyy-MM-dd"),
        candle: candleNumber.toString(),
        resolution,
        market_open: marketOpen,
      });

      const response = await fetch(`/api/candle?${params}`);
      const data: CandleResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch candle data");
      }

      if (data.found && data.doc) {
        setCandleData({
          symbol: data.doc.symbol,
          time: data.doc.time,
          open: data.doc.open,
          high: data.doc.high,
          low: data.doc.low,
          close: data.doc.close,
          volume: data.doc.volume,
        });
      } else {
        setError(data.error || "Candle data not found for the specified parameters");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch candle data");
    } finally {
      setIsQueryingCandle(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Stock Candle Viewer</h1>
            <p className="text-sm text-muted-foreground">NSE Market Data</p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Query Candle Data</CardTitle>
              <CardDescription>
                Select a stock symbol, date, and candle number to view OHLCV data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {isLoadingSymbols ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium uppercase tracking-wide">
                      Stock Symbol
                    </label>
                    <div className="flex items-center justify-center h-10 border rounded-md">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                ) : (
                  <StockSymbolSelector
                    symbols={symbols}
                    value={symbol}
                    onChange={setSymbol}
                  />
                )}

                <div className="space-y-2">
                  <Label className="text-sm font-medium uppercase tracking-wide">
                    Trading Date
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                        data-testid="button-date-picker"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <CandleNumberSlider
                value={candleNumber}
                onChange={setCandleNumber}
                targetTime={targetTime}
              />

              <ResolutionSelector
                resolution={resolution}
                onResolutionChange={setResolution}
                marketOpen={marketOpen}
                onMarketOpenChange={setMarketOpen}
              />

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleQuery}
                className="w-full"
                size="lg"
                disabled={isQueryingCandle || isLoadingSymbols}
                data-testid="button-query"
              >
                {isQueryingCandle ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Query Candle Data
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {candleData && !isQueryingCandle && (
            <div className="animate-in fade-in-50 duration-500">
              <CandleDataCard data={candleData} />
            </div>
          )}

          {!candleData && !isQueryingCandle && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No Data Yet</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Select a stock symbol, date, and candle number, then click "Query Candle Data" to view the OHLCV information
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
