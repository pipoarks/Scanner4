import { CandleDataCard } from "../CandleDataCard";

export default function CandleDataCardExample() {
  const mockData = {
    symbol: "NSE:YESBANK-EQ",
    time: "2025-09-30 15:25:00",
    open: 21.28,
    high: 21.3,
    low: 21.27,
    close: 21.3,
    volume: 3416444,
  };

  return (
    <div className="max-w-lg">
      <CandleDataCard data={mockData} />
    </div>
  );
}
