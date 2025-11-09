import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface StockSymbol {
  value: string;
  label: string;
  name: string;
}

interface StockSymbolSelectorProps {
  symbols: StockSymbol[];
  value: string;
  onChange: (value: string) => void;
}

export function StockSymbolSelector({
  symbols,
  value,
  onChange,
}: StockSymbolSelectorProps) {
  const [open, setOpen] = useState(false);

  const selectedStock = symbols.find((stock) => stock.value === value);

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium uppercase tracking-wide">
        Stock Symbol
      </label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-mono"
            data-testid="button-stock-selector"
          >
            {selectedStock ? (
              <div className="flex flex-col items-start">
                <span className="font-semibold">{selectedStock.value}</span>
                <span className="text-xs text-muted-foreground">
                  {selectedStock.name}
                </span>
              </div>
            ) : (
              "Select stock symbol..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput
              placeholder="Search stocks..."
              data-testid="input-stock-search"
            />
            <CommandList>
              <CommandEmpty>No stock found.</CommandEmpty>
              <CommandGroup>
                {symbols.map((stock) => (
                  <CommandItem
                    key={stock.value}
                    value={stock.value}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? "" : currentValue);
                      setOpen(false);
                    }}
                    data-testid={`option-stock-${stock.value}`}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === stock.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="font-mono font-semibold">
                        {stock.value}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {stock.name}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
