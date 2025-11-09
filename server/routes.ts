import type { Express } from "express";
import { createServer, type Server } from "http";
import { getHistoryCollection } from "./db";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/candle", async (req, res) => {
    try {
      const { symbol, date, candle, resolution = "5m", market_open = "09:15" } = req.query;

      if (!symbol || !date || !candle) {
        return res.status(400).json({
          error: "Missing required parameters: symbol, date, and candle are required",
        });
      }

      const candleNum = parseInt(candle as string, 10);
      if (isNaN(candleNum) || candleNum < 1) {
        return res.status(400).json({
          error: "Invalid candle number. Must be a positive integer",
        });
      }

      const resolutionMinutes = 
        resolution === "5m" ? 5 :
        resolution === "15m" ? 15 :
        resolution === "30m" ? 30 :
        resolution === "1h" ? 60 : 5;

      const [openHours, openMinutes] = (market_open as string).split(":").map(Number);
      if (isNaN(openHours) || isNaN(openMinutes)) {
        return res.status(400).json({
          error: "Invalid market_open time format. Use HH:MM",
        });
      }

      const offsetMinutes = (candleNum - 1) * resolutionMinutes;
      const totalMinutes = openHours * 60 + openMinutes + offsetMinutes;
      const targetHours = Math.floor(totalMinutes / 60);
      const targetMinutes = totalMinutes % 60;

      const targetTime = `${date} ${String(targetHours).padStart(2, "0")}:${String(targetMinutes).padStart(2, "0")}:00`;

      const collection = await getHistoryCollection();

      let doc = await collection.findOne({
        symbol: symbol as string,
        resolution: resolution as string,
        time: targetTime,
      });

      if (!doc) {
        const timePrefix = `${date} ${String(targetHours).padStart(2, "0")}:${String(targetMinutes).padStart(2, "0")}`;
        doc = await collection.findOne({
          symbol: symbol as string,
          resolution: resolution as string,
          time: { $regex: `^${timePrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` },
        });
      }

      if (!doc) {
        return res.status(404).json({
          found: false,
          target: targetTime,
          error: "Candle data not found for the specified parameters",
        });
      }

      return res.json({
        found: true,
        target: targetTime,
        doc: {
          _id: doc._id.toString(),
          symbol: doc.symbol,
          resolution: doc.resolution,
          time: doc.time,
          open: doc.open,
          high: doc.high,
          low: doc.low,
          close: doc.close,
          volume: doc.volume,
          symbolNumber: doc.symbolNumber,
        },
      });
    } catch (error) {
      console.error("Error fetching candle data:", error);
      return res.status(500).json({
        error: "Internal server error while fetching candle data",
      });
    }
  });

  app.get("/api/symbols", async (req, res) => {
    try {
      const collection = await getHistoryCollection();
      
      const symbols = await collection.distinct("symbol");
      
      const symbolsData = symbols.map((symbol: string) => {
        const parts = symbol.split(":");
        const ticker = parts[1]?.replace("-EQ", "") || symbol;
        return {
          value: symbol,
          label: symbol,
          name: ticker,
        };
      });

      return res.json(symbolsData);
    } catch (error) {
      console.error("Error fetching symbols:", error);
      return res.status(500).json({
        error: "Internal server error while fetching symbols",
      });
    }
  });

  app.get("/api/history/:symbol", async (req, res) => {
    try {
      const { symbol } = req.params;
      const { resolution = "5m" } = req.query;

      if (!symbol) {
        return res.status(400).json({
          error: "Missing required parameter: symbol",
        });
      }

      const collection = await getHistoryCollection();
      
      const candles = await collection
        .find({
          symbol: symbol,
          resolution: resolution as string,
        })
        .sort({ time: 1 })
        .toArray();

      if (candles.length === 0) {
        return res.status(404).json({
          error: "No historical data found for this symbol and resolution",
        });
      }

      const formattedCandles = candles.map((doc) => ({
        time: doc.time,
        open: doc.open,
        high: doc.high,
        low: doc.low,
        close: doc.close,
        volume: doc.volume,
      }));

      return res.json(formattedCandles);
    } catch (error) {
      console.error("Error fetching historical data:", error);
      return res.status(500).json({
        error: "Internal server error while fetching historical data",
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
