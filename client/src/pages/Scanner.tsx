import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { CalendarIcon, Search, Loader2, Copy, Eye, AlertCircle, Plus, Trash2, BarChart3 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { ResolutionSelector } from "@/components/ResolutionSelector";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useToast } from "@/hooks/use-toast";
import { ChartPopup } from "@/components/ChartPopup";

interface StockSymbol {
  value: string;
  label: string;
  name: string;
}

interface CandleData {
  symbol: string;
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  candleNumber: number;
}

interface ScanResult {
  symbol: string;
  name: string;
  candles: Map<number, CandleData>; // Map of candle number to candle data
}

type CandleField = "open" | "high" | "low" | "close";
type ComparisonOperator = ">" | "<" | ">=" | "<=" | "==" | "!=";

interface Condition {
  id: string;
  candleNumber: number;
  leftField: CandleField;
  operator: ComparisonOperator;
  rightField: CandleField;
}

interface SMASettings {
  rsi: number;
  rsiSma: number;
  volume: number;
  adx: number;
}

export default function Scanner() {
  const [date, setDate] = useState<Date | undefined>(new Date(2025, 8, 30));
  const [resolution, setResolution] = useState("5m");
  const [marketOpen, setMarketOpen] = useState("09:15");
  const [smaSettings, setSmaSettings] = useState<SMASettings>({
    rsi: 14,
    rsiSma: 14,
    volume: 14,
    adx: 14,
  });
  const [conditions, setConditions] = useState<Condition[]>([
    {
      id: "1",
      candleNumber: 1,
      leftField: "high",
      operator: ">",
      rightField: "low",
    },
  ]);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openChartSymbol, setOpenChartSymbol] = useState<string | null>(null);
  const [chartPosition, setChartPosition] = useState<{ x: number; y: number } | null>(null);
  const { toast } = useToast();
  const tableRowRef = useRef<HTMLTableRowElement | null>(null);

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

  const evaluateCondition = (candleData: CandleData, cond: Condition): boolean => {
    const leftValue = candleData[cond.leftField];
    const rightValue = candleData[cond.rightField];

    switch (cond.operator) {
      case ">":
        return leftValue > rightValue;
      case "<":
        return leftValue < rightValue;
      case ">=":
        return leftValue >= rightValue;
      case "<=":
        return leftValue <= rightValue;
      case "==":
        return leftValue === rightValue;
      case "!=":
        return leftValue !== rightValue;
      default:
        return false;
    }
  };

  const fetchCandleForSymbol = async (
    symbol: string,
    candleNumber: number
  ): Promise<CandleData | null> => {
    if (!date) return null;

    try {
      const params = new URLSearchParams({
        symbol,
        date: format(date, "yyyy-MM-dd"),
        candle: candleNumber.toString(),
        resolution,
        market_open: marketOpen,
      });

      const response = await fetch(`/api/candle?${params}`);
      const data = await response.json();

      if (response.ok && data.found && data.doc) {
        return {
          symbol: data.doc.symbol,
          time: data.doc.time,
          open: data.doc.open,
          high: data.doc.high,
          low: data.doc.low,
          close: data.doc.close,
          volume: data.doc.volume,
          candleNumber,
        };
      }
      return null;
    } catch (err) {
      console.error(`Error fetching candle ${candleNumber} for ${symbol}:`, err);
      return null;
    }
  };

  const handleScan = async () => {
    if (!date) {
      setError("Please select a date");
      return;
    }

    if (symbols.length === 0) {
      setError("No symbols available");
      return;
    }

    if (conditions.length === 0) {
      setError("Please add at least one condition");
      return;
    }

    setIsScanning(true);
    setError(null);
    setScanResults([]);

    try {
      const results: ScanResult[] = [];

      // Get unique candle numbers from all conditions
      const uniqueCandleNumbers = Array.from(
        new Set(conditions.map((c) => c.candleNumber))
      );

      // Process symbols in batches to avoid overwhelming the server
      const batchSize = 10;
      for (let i = 0; i < symbols.length; i += batchSize) {
        const batch = symbols.slice(i, i + batchSize);
        
        const batchPromises = batch.map(async (symbol) => {
          // Fetch all required candles for this symbol
          const candleDataMap = new Map<number, CandleData>();
          
          for (const candleNum of uniqueCandleNumbers) {
            const candleData = await fetchCandleForSymbol(symbol.value, candleNum);
            if (candleData) {
              candleDataMap.set(candleNum, candleData);
            } else {
              // If any required candle is missing, skip this symbol
              return null;
            }
          }

          // Evaluate all conditions
          let allConditionsMet = true;
          for (const condition of conditions) {
            const candleData = candleDataMap.get(condition.candleNumber);
            if (!candleData || !evaluateCondition(candleData, condition)) {
              allConditionsMet = false;
              break;
            }
          }

          if (allConditionsMet) {
            return {
              symbol: symbol.value,
              name: symbol.name,
              candles: candleDataMap,
            };
          }
          
          return null;
        });

        const batchResults = await Promise.all(batchPromises);
        const validResults = batchResults.filter((r): r is ScanResult => r !== null);
        results.push(...validResults);
      }

      setScanResults(results);
      
      if (results.length === 0) {
        setError("No stocks found matching all conditions");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to scan stocks");
    } finally {
      setIsScanning(false);
    }
  };

  const addCondition = () => {
    const newId = Date.now().toString();
    setConditions([
      ...conditions,
      {
        id: newId,
        candleNumber: 1,
        leftField: "high",
        operator: ">",
        rightField: "low",
      },
    ]);
  };

  const removeCondition = (id: string) => {
    if (conditions.length > 1) {
      setConditions(conditions.filter((c) => c.id !== id));
    }
  };

  const updateCondition = (id: string, updates: Partial<Condition>) => {
    setConditions(
      conditions.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  };

  const copyCondition = () => {
    const conditionTexts = conditions.map(
      (cond) =>
        `Candle ${cond.candleNumber} ${cond.leftField.charAt(0).toUpperCase() + cond.leftField.slice(1)} ${cond.operator} Candle ${cond.candleNumber} ${cond.rightField.charAt(0).toUpperCase() + cond.rightField.slice(1)}`
    );
    const fullText = conditionTexts.join(" AND ");
    navigator.clipboard.writeText(fullText);
    toast({
      title: "Conditions copied",
      description: fullText,
    });
  };

  const formatNumber = (num: number, decimals: number = 2) => {
    return num.toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Stock Scanner</h1>
            <p className="text-sm text-muted-foreground">Scan stocks based on candle conditions</p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Scan Configuration</CardTitle>
              <CardDescription>
                Configure date and multiple conditions to scan all stocks
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

                <div className="space-y-2">
                  <Label className="text-sm font-medium uppercase tracking-wide">
                    Resolution & Market Open
                  </Label>
                  <ResolutionSelector
                    resolution={resolution}
                    onResolutionChange={setResolution}
                    marketOpen={marketOpen}
                    onMarketOpenChange={setMarketOpen}
                  />
                </div>
              </div>

              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                <Label className="text-sm font-medium uppercase tracking-wide">
                  Indicator SMA Periods (for Chart)
                </Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">RSI Period</Label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={smaSettings.rsi}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (!isNaN(value) && value >= 1 && value <= 100) {
                          setSmaSettings({ ...smaSettings, rsi: value });
                        }
                      }}
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">RSI SMA Period</Label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={smaSettings.rsiSma}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (!isNaN(value) && value >= 1 && value <= 100) {
                          setSmaSettings({ ...smaSettings, rsiSma: value });
                        }
                      }}
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Volume SMA Period</Label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={smaSettings.volume}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (!isNaN(value) && value >= 1 && value <= 100) {
                          setSmaSettings({ ...smaSettings, volume: value });
                        }
                      }}
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">ADX Period</Label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={smaSettings.adx}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        if (!isNaN(value) && value >= 1 && value <= 100) {
                          setSmaSettings({ ...smaSettings, adx: value });
                        }
                      }}
                      className="font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium uppercase tracking-wide">
                    Conditions
                  </Label>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={copyCondition}
                      className="gap-2"
                    >
                      <Copy className="h-4 w-4" />
                      Copy All Conditions
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addCondition}
                      className="gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Condition
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  {conditions.map((condition, index) => (
                    <div
                      key={condition.id}
                      className="p-4 border rounded-lg bg-background space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">
                          Condition {index + 1}
                        </Label>
                        {conditions.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCondition(condition.id)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Label className="text-xs text-muted-foreground whitespace-nowrap">
                            Candle
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            max={75}
                            value={condition.candleNumber}
                            onChange={(e) => {
                              const value = parseInt(e.target.value);
                              if (!isNaN(value) && value >= 1 && value <= 75) {
                                updateCondition(condition.id, {
                                  candleNumber: value,
                                });
                              }
                            }}
                            className="w-20 font-mono"
                          />
                        </div>

                        <Select
                          value={condition.leftField}
                          onValueChange={(value: CandleField) =>
                            updateCondition(condition.id, { leftField: value })
                          }
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="close">Close</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select
                          value={condition.operator}
                          onValueChange={(value: ComparisonOperator) =>
                            updateCondition(condition.id, { operator: value })
                          }
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value=">">&gt;</SelectItem>
                            <SelectItem value="<">&lt;</SelectItem>
                            <SelectItem value=">=">&gt;=</SelectItem>
                            <SelectItem value="<=">&lt;=</SelectItem>
                            <SelectItem value="==">==</SelectItem>
                            <SelectItem value="!=">!=</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select
                          value={condition.rightField}
                          onValueChange={(value: CandleField) =>
                            updateCondition(condition.id, { rightField: value })
                          }
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="close">Close</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="text-xs text-muted-foreground font-mono bg-muted p-2 rounded">
                        Candle {condition.candleNumber} {condition.leftField.charAt(0).toUpperCase() + condition.leftField.slice(1)} {condition.operator} Candle {condition.candleNumber} {condition.rightField.charAt(0).toUpperCase() + condition.rightField.slice(1)}
                        {date && (
                          <span className="ml-2 text-muted-foreground/70">
                            ({calculateTargetTime(date, condition.candleNumber, resolution, marketOpen)})
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleScan}
                className="w-full"
                size="lg"
                disabled={isScanning || isLoadingSymbols || !date || conditions.length === 0}
              >
                {isScanning ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scanning {symbols.length} stocks...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Scan All Stocks
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {scanResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Scan Results</CardTitle>
                <CardDescription>
                  Found {scanResults.length} stock(s) matching all conditions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Symbol</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scanResults.map((result) => (
                        <TableRow 
                          key={result.symbol}
                          ref={openChartSymbol === result.symbol ? tableRowRef : null}
                        >
                          <TableCell className="font-mono font-semibold">
                            {result.symbol}
                          </TableCell>
                          <TableCell>{result.name}</TableCell>
                          <TableCell className="text-right flex gap-2 justify-end">
                            <Button
                              variant={openChartSymbol === result.symbol ? "default" : "outline"}
                              size="sm"
                              className="gap-2"
                              onMouseEnter={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const chartWidth = 900;
                                const chartHeight = window.innerHeight * 0.9; // 90vh
                                
                                // Calculate x position - prefer left of button, but stay on screen
                                let x = rect.left - chartWidth - 10;
                                if (x < 10) {
                                  // If not enough room on left, put on right
                                  x = Math.min(rect.right + 10, window.innerWidth - chartWidth - 10);
                                }
                                
                                // Calculate y position - keep within viewport
                                let y = Math.max(10, Math.min(rect.top, window.innerHeight - chartHeight - 10));
                                
                                setChartPosition({ x, y });
                                setOpenChartSymbol(result.symbol);
                              }}
                            >
                              <BarChart3 className="h-4 w-4" />
                              Chart
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="gap-2"
                                >
                                  <Eye className="h-4 w-4" />
                                  View Values
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>{result.symbol}</DialogTitle>
                                  <DialogDescription>
                                    Candle data for all conditions
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  {Array.from(result.candles.values()).map((candleData) => (
                                    <div
                                      key={candleData.candleNumber}
                                      className="p-4 border rounded-lg space-y-3"
                                    >
                                      <div className="flex items-center justify-between">
                                        <h4 className="font-semibold">
                                          Candle {candleData.candleNumber}
                                        </h4>
                                        <span className="text-sm text-muted-foreground font-mono">
                                          {candleData.time}
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                            Open
                                          </p>
                                          <p className="text-lg font-mono font-bold">
                                            {formatNumber(candleData.open)}
                                          </p>
                                        </div>
                                        <div className="space-y-1">
                                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                            Close
                                          </p>
                                          <p className="text-lg font-mono font-bold">
                                            {formatNumber(candleData.close)}
                                          </p>
                                        </div>
                                        <div className="space-y-1">
                                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                            High
                                          </p>
                                          <p className="text-lg font-mono font-bold text-chart-2">
                                            {formatNumber(candleData.high)}
                                          </p>
                                        </div>
                                        <div className="space-y-1">
                                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                            Low
                                          </p>
                                          <p className="text-lg font-mono font-bold text-destructive">
                                            {formatNumber(candleData.low)}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="pt-2 border-t">
                                        <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
                                          Volume
                                        </p>
                                        <p className="text-sm font-mono font-semibold">
                                          {formatNumber(candleData.volume, 0)}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {!isScanning && scanResults.length === 0 && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No Results Yet</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Configure your scan parameters and conditions, then click "Scan All Stocks" to find matching stocks
              </p>
            </div>
          )}
        </div>
      </main>
      
      {openChartSymbol && chartPosition && (
        <div
          style={{
            position: "fixed",
            left: chartPosition.x,
            top: chartPosition.y,
            zIndex: 9999,
          }}
        >
          <ChartPopup
            symbol={openChartSymbol}
            resolution={resolution}
            initialSmaSettings={smaSettings}
            onClose={() => {
              setOpenChartSymbol(null);
              setChartPosition(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
