import { useEffect, useRef, useState } from "react";
import { createChart, ColorType, Time, CandlestickSeries, LineSeries, HistogramSeries } from "lightweight-charts";
import { useQuery } from "@tanstack/react-query";
import { calculateIndicators, CandleData, SMASettings } from "@/lib/indicators";
import { Loader2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface ChartPopupProps {
  symbol: string;
  resolution: string;
  onClose: () => void;
  initialSmaSettings: SMASettings;
}

export function ChartPopup({ symbol, resolution, onClose, initialSmaSettings }: ChartPopupProps) {
  const [smaSettings, setSmaSettings] = useState<SMASettings>(initialSmaSettings);
  const closeTimeoutRef = useRef<number | null>(null);
  
  const handleMouseLeave = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      onClose();
    }, 500);
  };
  
  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const rsiChartContainerRef = useRef<HTMLDivElement>(null);
  const volumeChartContainerRef = useRef<HTMLDivElement>(null);
  const adxChartContainerRef = useRef<HTMLDivElement>(null);

  const chartRef = useRef<any>(null);
  const rsiChartRef = useRef<any>(null);
  const volumeChartRef = useRef<any>(null);
  const adxChartRef = useRef<any>(null);

  const { data: candles, isLoading, isError } = useQuery<CandleData[]>({
    queryKey: [`/api/history/${encodeURIComponent(symbol)}`, resolution],
    queryFn: async () => {
      const response = await fetch(`/api/history/${encodeURIComponent(symbol)}?resolution=${resolution}`);
      if (!response.ok) {
        throw new Error('Failed to fetch historical data');
      }
      return response.json();
    },
  });

  useEffect(() => {
    if (!candles || candles.length === 0) return;

    // Helper function to deduplicate and sort data by time
    const deduplicateAndSort = <T extends { time: Time }>(data: T[]): T[] => {
      const uniqueMap = new Map<number, T>();
      data.forEach(item => {
        uniqueMap.set(item.time as number, item);
      });
      return Array.from(uniqueMap.values()).sort((a, b) => (a.time as number) - (b.time as number));
    };

    // Parse time and prepare chart data
    // Convert time string to IST timestamp
    const parseISTTime = (timeStr: string): number => {
      // Time format: "YYYY-MM-DD HH:MM:SS"
      // Parse as IST (UTC+5:30)
      const [datePart, timePart] = timeStr.split(' ');
      const [year, month, day] = datePart.split('-').map(Number);
      const [hours, minutes, seconds] = timePart.split(':').map(Number);
      
      // Create date in UTC, then adjust for IST offset (5 hours 30 minutes = 19800 seconds)
      const utcDate = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds));
      const istOffset = 5.5 * 60 * 60 * 1000; // IST is UTC+5:30
      const timestamp = (utcDate.getTime() - istOffset) / 1000;
      
      return timestamp;
    };

    const chartData = deduplicateAndSort(candles.map((candle) => {
      const timestamp = parseISTTime(candle.time);
      return {
        time: timestamp as Time,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      };
    }));

    const volumeData = deduplicateAndSort(candles.map((candle) => {
      const timestamp = parseISTTime(candle.time);
      const isGreen = candle.close >= candle.open;
      return {
        time: timestamp as Time,
        value: candle.volume,
        color: isGreen ? "#10b981" : "#ef4444",
      };
    }));

    // Calculate indicators
    const indicators = calculateIndicators(candles, smaSettings);

    // Prepare indicator data
    const rsiData = deduplicateAndSort(candles
      .map((candle, i) => ({
        time: parseISTTime(candle.time) as Time,
        value: indicators.rsi[i],
      }))
      .filter((d) => d.value !== undefined));

    const rsiSMAData = deduplicateAndSort(candles
      .map((candle, i) => ({
        time: parseISTTime(candle.time) as Time,
        value: indicators.rsiSMA[i],
      }))
      .filter((d) => d.value !== undefined));

    const volumeSMAData = deduplicateAndSort(candles
      .map((candle, i) => ({
        time: parseISTTime(candle.time) as Time,
        value: indicators.volumeSMA[i],
      }))
      .filter((d) => d.value !== undefined));

    const diPlusData = deduplicateAndSort(candles
      .map((candle, i) => ({
        time: parseISTTime(candle.time) as Time,
        value: indicators.diPlus[i],
      }))
      .filter((d) => d.value !== undefined));

    const diMinusData = deduplicateAndSort(candles
      .map((candle, i) => ({
        time: parseISTTime(candle.time) as Time,
        value: indicators.diMinus[i],
      }))
      .filter((d) => d.value !== undefined));

    const adxData = deduplicateAndSort(candles
      .map((candle, i) => ({
        time: parseISTTime(candle.time) as Time,
        value: indicators.adx[i],
      }))
      .filter((d) => d.value !== undefined));

    // Create main candlestick chart
    if (chartContainerRef.current) {
      chartRef.current = createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: 350,
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#d1d5db",
        },
        grid: {
          vertLines: { color: "#374151" },
          horzLines: { color: "#374151" },
        },
        timeScale: {
          borderColor: "#4b5563",
          visible: true,
          timeVisible: true,
          secondsVisible: false,
        },
        rightPriceScale: {
          borderColor: "#4b5563",
          visible: true,
        },
      });

      const candleSeries = chartRef.current.addSeries(CandlestickSeries, {
        upColor: "#10b981",
        downColor: "#ef4444",
        borderUpColor: "#10b981",
        borderDownColor: "#ef4444",
        wickUpColor: "#10b981",
        wickDownColor: "#ef4444",
      });

      candleSeries.setData(chartData);
    }

    // Create RSI chart
    if (rsiChartContainerRef.current) {
      rsiChartRef.current = createChart(rsiChartContainerRef.current, {
        width: rsiChartContainerRef.current.clientWidth,
        height: 180,
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#d1d5db",
        },
        grid: {
          vertLines: { color: "#374151" },
          horzLines: { color: "#374151" },
        },
        timeScale: {
          borderColor: "#4b5563",
          visible: true,
          timeVisible: true,
          secondsVisible: false,
        },
        rightPriceScale: {
          borderColor: "#4b5563",
          visible: true,
        },
      });

      const rsiSeries = rsiChartRef.current.addSeries(LineSeries, {
        color: "#3b82f6",
        lineWidth: 2,
        title: "RSI(14)",
      });
      rsiSeries.setData(rsiData as any);

      const rsiSmaSeries = rsiChartRef.current.addSeries(LineSeries, {
        color: "#f59e0b",
        lineWidth: 2,
        title: "SMA(RSI,14)",
      });
      rsiSmaSeries.setData(rsiSMAData as any);

      // Add reference lines at 30 and 70
      const refLine30 = rsiChartRef.current.addSeries(LineSeries, {
        color: "#6b7280",
        lineWidth: 1,
        lineStyle: 2,
      });
      refLine30.setData(rsiData.map(d => ({ time: d.time, value: 30 })) as any);

      const refLine70 = rsiChartRef.current.addSeries(LineSeries, {
        color: "#6b7280",
        lineWidth: 1,
        lineStyle: 2,
      });
      refLine70.setData(rsiData.map(d => ({ time: d.time, value: 70 })) as any);
    }

    // Create Volume chart
    if (volumeChartContainerRef.current) {
      volumeChartRef.current = createChart(volumeChartContainerRef.current, {
        width: volumeChartContainerRef.current.clientWidth,
        height: 180,
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#d1d5db",
        },
        grid: {
          vertLines: { color: "#374151" },
          horzLines: { color: "#374151" },
        },
        timeScale: {
          borderColor: "#4b5563",
          visible: true,
          timeVisible: true,
          secondsVisible: false,
        },
        rightPriceScale: {
          borderColor: "#4b5563",
          visible: true,
        },
      });

      const volumeSeries = volumeChartRef.current.addSeries(HistogramSeries, {
        title: "Volume",
      });
      volumeSeries.setData(volumeData as any);

      const volumeSmaSeries = volumeChartRef.current.addSeries(LineSeries, {
        color: "#ec4899",
        lineWidth: 2,
        title: "SMA(Volume,14)",
      });
      volumeSmaSeries.setData(volumeSMAData as any);
    }

    // Create ADX chart
    if (adxChartContainerRef.current) {
      adxChartRef.current = createChart(adxChartContainerRef.current, {
        width: adxChartContainerRef.current.clientWidth,
        height: 180,
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#d1d5db",
        },
        grid: {
          vertLines: { color: "#374151" },
          horzLines: { color: "#374151" },
        },
        timeScale: {
          borderColor: "#4b5563",
          visible: true,
          timeVisible: true,
          secondsVisible: false,
        },
        rightPriceScale: {
          borderColor: "#4b5563",
          visible: true,
        },
      });

      const diPlusSeries = adxChartRef.current.addSeries(LineSeries, {
        color: "#10b981",
        lineWidth: 2,
        title: "DI+",
      });
      diPlusSeries.setData(diPlusData as any);

      const diMinusSeries = adxChartRef.current.addSeries(LineSeries, {
        color: "#ef4444",
        lineWidth: 2,
        title: "DI-",
      });
      diMinusSeries.setData(diMinusData as any);

      const adxSeries = adxChartRef.current.addSeries(LineSeries, {
        color: "#3b82f6",
        lineWidth: 2,
        title: "ADX(14)",
      });
      adxSeries.setData(adxData as any);

      // Add reference line at 25
      const refLine25 = adxChartRef.current.addSeries(LineSeries, {
        color: "#6b7280",
        lineWidth: 1,
        lineStyle: 2,
      });
      refLine25.setData(adxData.map(d => ({ time: d.time, value: 25 })) as any);
    }

    // Sync time scales
    if (chartRef.current && rsiChartRef.current && volumeChartRef.current && adxChartRef.current) {
      const charts = [chartRef.current, rsiChartRef.current, volumeChartRef.current, adxChartRef.current];
      
      charts.forEach((chart, index) => {
        chart.timeScale().subscribeVisibleLogicalRangeChange((logicalRange: any) => {
          charts.forEach((otherChart, otherIndex) => {
            if (index !== otherIndex) {
              otherChart.timeScale().setVisibleLogicalRange(logicalRange!);
            }
          });
        });
      });
    }

    return () => {
      if (chartRef.current) chartRef.current.remove();
      if (rsiChartRef.current) rsiChartRef.current.remove();
      if (volumeChartRef.current) volumeChartRef.current.remove();
      if (adxChartRef.current) adxChartRef.current.remove();
    };
  }, [candles, smaSettings]);

  if (isLoading) {
    return (
      <div className="absolute z-50 bg-background/95 backdrop-blur-sm border rounded-lg shadow-2xl p-8 w-[800px]">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-sm text-muted-foreground">Loading chart data...</span>
        </div>
      </div>
    );
  }

  if (isError || !candles || candles.length === 0) {
    return (
      <div className="absolute z-50 bg-background/95 backdrop-blur-sm border rounded-lg shadow-2xl p-8 w-[800px]">
        <p className="text-sm text-destructive">Failed to load chart data</p>
      </div>
    );
  }

  return (
    <div 
      className="absolute z-50 bg-background/95 backdrop-blur-sm border rounded-lg shadow-2xl p-4 w-[900px] max-h-[90vh] overflow-y-auto"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex items-center justify-between mb-4 sticky top-0 bg-background/95 backdrop-blur-sm pb-2 border-b">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-lg">{symbol}</h3>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Settings2 className="h-4 w-4" />
                SMA Settings
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
              <div className="space-y-4">
                <h4 className="font-medium text-sm">Adjust SMA Periods</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs">RSI</Label>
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
                      className="h-8 font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">RSI SMA</Label>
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
                      className="h-8 font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Volume SMA</Label>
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
                      className="h-8 font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">ADX</Label>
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
                      className="h-8 font-mono"
                    />
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <span className="text-xs text-muted-foreground">{candles.length} candles</span>
      </div>

      <div className="space-y-4">
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">Price Chart</div>
          <div ref={chartContainerRef} className="rounded border" />
        </div>

        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">
            RSI({smaSettings.rsi}) with SMA(RSI,{smaSettings.rsiSma})
          </div>
          <div ref={rsiChartContainerRef} className="rounded border" />
        </div>

        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">
            Volume with SMA(Volume,{smaSettings.volume})
          </div>
          <div ref={volumeChartContainerRef} className="rounded border" />
        </div>

        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">
            DI+, DI-, ADX({smaSettings.adx}) - Reference: ADX &gt; 25
          </div>
          <div ref={adxChartContainerRef} className="rounded border" />
        </div>
      </div>
    </div>
  );
}
