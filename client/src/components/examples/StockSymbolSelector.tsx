import { useState } from "react";
import { StockSymbolSelector } from "../StockSymbolSelector";

export default function StockSymbolSelectorExample() {
  const [value, setValue] = useState("NSE:YESBANK-EQ");

  const mockSymbols = [
    { value: "NSE:YESBANK-EQ", label: "NSE:YESBANK-EQ", name: "Yes Bank Limited" },
    { value: "NSE:RELIANCE-EQ", label: "NSE:RELIANCE-EQ", name: "Reliance Industries" },
    { value: "NSE:TCS-EQ", label: "NSE:TCS-EQ", name: "Tata Consultancy Services" },
    { value: "NSE:INFY-EQ", label: "NSE:INFY-EQ", name: "Infosys Limited" },
    { value: "NSE:HDFCBANK-EQ", label: "NSE:HDFCBANK-EQ", name: "HDFC Bank" },
  ];

  return (
    <div className="w-80">
      <StockSymbolSelector
        symbols={mockSymbols}
        value={value}
        onChange={setValue}
      />
    </div>
  );
}
