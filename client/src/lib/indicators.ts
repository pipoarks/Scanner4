import { RSI, SMA, ADX } from 'technicalindicators';

export interface CandleData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorData {
  rsi: (number | undefined)[];
  rsiSMA: (number | undefined)[];
  volumeSMA: (number | undefined)[];
  diPlus: (number | undefined)[];
  diMinus: (number | undefined)[];
  adx: (number | undefined)[];
}

export interface SMASettings {
  rsi: number;
  rsiSma: number;
  volume: number;
  adx: number;
}

export function calculateIndicators(candles: CandleData[], settings: SMASettings = { rsi: 14, rsiSma: 14, volume: 14, adx: 14 }): IndicatorData {
  const period = settings.rsi;
  if (candles.length < period) {
    return {
      rsi: [],
      rsiSMA: [],
      volumeSMA: [],
      diPlus: [],
      diMinus: [],
      adx: [],
    };
  }

  const closes = candles.map(c => c.close);
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const volumes = candles.map(c => c.volume);

  // Calculate RSI
  const rsiValues = RSI.calculate({
    values: closes,
    period: settings.rsi
  });

  // Pad RSI values to match candles length
  const paddedRSI = new Array(candles.length - rsiValues.length).fill(undefined).concat(rsiValues);

  // Calculate SMA of RSI
  const rsiSMAValues = SMA.calculate({
    values: rsiValues,
    period: settings.rsiSma
  });
  const paddedRSISMA = new Array(candles.length - rsiSMAValues.length).fill(undefined).concat(rsiSMAValues);

  // Calculate SMA of Volume
  const volumeSMAValues = SMA.calculate({
    values: volumes,
    period: settings.volume
  });
  const paddedVolumeSMA = new Array(candles.length - volumeSMAValues.length).fill(undefined).concat(volumeSMAValues);

  // Calculate ADX, DI+, DI-
  const adxInput = {
    high: highs,
    low: lows,
    close: closes,
    period: settings.adx
  };

  const adxResults = ADX.calculate(adxInput);
  
  // Extract DI+, DI-, and ADX values from results
  const diPlusValues = adxResults.map(r => r.pdi);
  const diMinusValues = adxResults.map(r => r.mdi);
  const adxValues = adxResults.map(r => r.adx);

  // Pad ADX-related values
  const paddedDIPlus = new Array(candles.length - diPlusValues.length).fill(undefined).concat(diPlusValues);
  const paddedDIMinus = new Array(candles.length - diMinusValues.length).fill(undefined).concat(diMinusValues);
  const paddedADX = new Array(candles.length - adxValues.length).fill(undefined).concat(adxValues);

  return {
    rsi: paddedRSI,
    rsiSMA: paddedRSISMA,
    volumeSMA: paddedVolumeSMA,
    diPlus: paddedDIPlus,
    diMinus: paddedDIMinus,
    adx: paddedADX,
  };
}
