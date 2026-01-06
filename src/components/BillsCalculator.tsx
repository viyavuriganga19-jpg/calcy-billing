import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Plus, Calculator, DollarSign, Trash2, Share2, History, Save, CalendarIcon, Image } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import html2canvas from "html2canvas";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface Entry {
  id: number;
  type: 'regular' | 'extra';
  weight: number;
  cost: number;
  lessAmount: number;
  finalAmount: number;
  normalAmount: number;
}

interface TotalEntry {
  id: number;
  value: number;
  date: string;
}

interface SavedBill {
  id: string;
  date: string;
  entries: Entry[];
  totalsList: TotalEntry[];
  totalFinalAmount: number;
  totalNormalAmount: number;
  grandTotal: number;
}

const BillsCalculator = () => {
  const [weight, setWeight] = useState<string>("");
  const [cost, setCost] = useState<string>("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [showExtraInput, setShowExtraInput] = useState<boolean>(false);
  const [extraInputValue, setExtraInputValue] = useState<string>("");
  const [totalsInputValue, setTotalsInputValue] = useState<string>("");
  const [totalsList, setTotalsList] = useState<TotalEntry[]>([]);
  const [savedBills, setSavedBills] = useState<SavedBill[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [filterDate, setFilterDate] = useState<Date | undefined>(undefined);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [saveBillDate, setSaveBillDate] = useState<Date>(new Date());
  const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
  const [totalEntryDate, setTotalEntryDate] = useState<Date>(new Date());
  const [showTotalDatePicker, setShowTotalDatePicker] = useState<boolean>(false);

  const costInputRef = useRef<HTMLInputElement>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);
  const extraInputRef = useRef<HTMLInputElement>(null);
  const totalsInputRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const totalsReceiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('vnr_bills_history');
    if (saved) {
      setSavedBills(JSON.parse(saved));
    }
  }, []);

  const saveBillsToStorage = (bills: SavedBill[]) => {
    localStorage.setItem('vnr_bills_history', JSON.stringify(bills));
    setSavedBills(bills);
  };

  const calculateEntry = (weightVal: number, costVal: number): Entry => {
    const lessAmount = costVal - 3;
    const finalAmount = lessAmount * weightVal;
    const normalAmount = costVal * weightVal;

    return {
      id: Date.now(),
      type: 'regular',
      weight: weightVal,
      cost: costVal,
      lessAmount,
      finalAmount,
      normalAmount,
    };
  };

  const handleAddEntry = () => {
    const weightVal = parseFloat(weight);
    const costVal = parseFloat(cost);

    if (isNaN(weightVal) || isNaN(costVal)) {
      toast.error("Please enter valid numeric values");
      return;
    }

    if (weightVal <= 0 || costVal <= 0) {
      toast.error("Values must be greater than zero");
      return;
    }

    const newEntry = calculateEntry(weightVal, costVal);
    setEntries([...entries, newEntry]);
    setWeight("");
    setCost("");
    toast.success("Entry added successfully");
    setTimeout(() => costInputRef.current?.focus(), 0);
  };

  const handleCostKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      weightInputRef.current?.focus();
    }
  };

  const handleWeightKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddEntry();
    }
  };

  const handleAddExtraAmount = () => {
    const extraVal = parseFloat(extraInputValue);

    if (isNaN(extraVal)) {
      toast.error("Please enter a valid extra amount");
      return;
    }

    const extraEntry: Entry = {
      id: Date.now(),
      type: 'extra',
      weight: 0,
      cost: 0,
      lessAmount: 0,
      finalAmount: extraVal,
      normalAmount: extraVal,
    };
    setEntries([...entries, extraEntry]);
    setExtraInputValue("");
    setShowExtraInput(false);
    toast.success("Extra amount added as new row");
  };

  const handleExtraKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddExtraAmount();
    }
  };

  const handleAddTotalsEntry = () => {
    const val = parseFloat(totalsInputValue);
    if (isNaN(val)) {
      toast.error("Please enter a valid number");
      return;
    }
    const newTotalEntry: TotalEntry = {
      id: Date.now(),
      value: val,
      date: totalEntryDate.toISOString(),
    };
    setTotalsList([...totalsList, newTotalEntry]);
    setTotalsInputValue("");
    setShowTotalDatePicker(false);
    toast.success("Total entry added");
    setTimeout(() => totalsInputRef.current?.focus(), 0);
  };

  const handleTotalsKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      setShowTotalDatePicker(true);
    }
  };

  const handleDeleteEntry = (id: number) => {
    setEntries(entries.filter((entry) => entry.id !== id));
    toast.success("Entry removed");
  };

  const handleClearAll = () => {
    setEntries([]);
    setTotalsList([]);
    toast.success("All entries cleared");
  };

  const handleSaveBill = () => {
    if (entries.length === 0 && totalsList.length === 0) {
      toast.error("No entries to save");
      return;
    }

    const newBill: SavedBill = {
      id: Date.now().toString(),
      date: saveBillDate.toISOString(),
      entries: [...entries],
      totalsList: [...totalsList],
      totalFinalAmount,
      totalNormalAmount,
      grandTotal,
    };

    const updatedBills = [newBill, ...savedBills];
    saveBillsToStorage(updatedBills);
    toast.success("Bill saved to history");
    setShowSaveDialog(false);
    setSaveBillDate(new Date());
    handleClearAll();
  };

  const handleLoadBill = (bill: SavedBill) => {
    setEntries(bill.entries);
    setTotalsList(bill.totalsList);
    setShowHistory(false);
    toast.success("Bill loaded");
  };

  const handleDeleteBill = (billId: string) => {
    const updatedBills = savedBills.filter(b => b.id !== billId);
    saveBillsToStorage(updatedBills);
    toast.success("Bill deleted from history");
  };

  const filteredBills = filterDate
    ? savedBills.filter(bill => format(new Date(bill.date), 'yyyy-MM-dd') === format(filterDate, 'yyyy-MM-dd'))
    : savedBills;

  const totalsSum = totalsList.reduce((sum, entry) => sum + entry.value, 0);
  const totalFinalAmount = entries.reduce((sum, entry) => sum + entry.finalAmount, 0);
  const totalNormalAmount = entries.reduce((sum, entry) => sum + entry.normalAmount, 0);
  const grandTotal = totalFinalAmount + totalsSum;

  // Group totals by date
  const groupedTotals = totalsList.reduce((acc, entry) => {
    const dateKey = format(new Date(entry.date), 'dd MMM yyyy');
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(entry);
    return acc;
  }, {} as Record<string, TotalEntry[]>);

  // Share totals as image
  const shareTotalsAsImage = async () => {
    if (!totalsReceiptRef.current) return;
    
    setIsGeneratingImage(true);
    try {
      const canvas = await html2canvas(totalsReceiptRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
      });
      
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error("Failed to generate image");
          setIsGeneratingImage(false);
          return;
        }

        const file = new File([blob], 'vnr-totals-summary.png', { type: 'image/png' });
        
        if (navigator.share && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: 'VNR Vegetables Totals',
              text: 'Totals Summary from VNR Vegetables',
            });
            toast.success("Totals shared!");
          } catch {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'vnr-totals-summary.png';
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Totals downloaded!");
          }
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'vnr-totals-summary.png';
          a.click();
          URL.revokeObjectURL(url);
          toast.success("Totals downloaded!");
        }
        setIsGeneratingImage(false);
      }, 'image/png');
    } catch {
      toast.error("Failed to generate image");
      setIsGeneratingImage(false);
    }
  };

  // Generate and share receipt as image
  const shareReceiptAsImage = async () => {
    if (!receiptRef.current) return;
    
    setIsGeneratingImage(true);
    try {
      const canvas = await html2canvas(receiptRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
      });
      
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error("Failed to generate image");
          setIsGeneratingImage(false);
          return;
        }

        const file = new File([blob], 'vnr-vegetables-bill.png', { type: 'image/png' });
        
        if (navigator.share && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: 'VNR Vegetables Bill',
              text: 'Bill from VNR Vegetables',
            });
            toast.success("Receipt shared!");
          } catch {
            // Fallback: download the image
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'vnr-vegetables-bill.png';
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Receipt downloaded!");
          }
        } else {
          // Fallback: download the image
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'vnr-vegetables-bill.png';
          a.click();
          URL.revokeObjectURL(url);
          toast.success("Receipt downloaded!");
        }
        setIsGeneratingImage(false);
      }, 'image/png');
    } catch {
      toast.error("Failed to generate image");
      setIsGeneratingImage(false);
    }
  };

  // Share saved bill as image
  const shareSavedBillAsImage = async (bill: SavedBill) => {
    // Temporarily set entries to generate the receipt
    const currentEntries = entries;
    const currentTotalsList = totalsList;
    
    setEntries(bill.entries);
    setTotalsList(bill.totalsList);
    
    // Wait for state update and DOM render
    setTimeout(async () => {
      await shareReceiptAsImage();
      setEntries(currentEntries);
      setTotalsList(currentTotalsList);
    }, 100);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center justify-center gap-3">
            <Calculator className="h-8 w-8 text-primary" />
            Bills Calculator
          </h1>
          <p className="mt-2 text-muted-foreground">
            Calculate your personal bills with ease
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-2">
          <Button 
            variant={showHistory ? "default" : "outline"} 
            onClick={() => setShowHistory(!showHistory)}
          >
            <History className="mr-2 h-4 w-4" />
            {showHistory ? "Hide History" : "View History"}
          </Button>
          {(entries.length > 0 || totalsList.length > 0) && (
            <Popover open={showSaveDialog} onOpenChange={setShowSaveDialog}>
              <PopoverTrigger asChild>
                <Button variant="default">
                  <Save className="mr-2 h-4 w-4" />
                  Save Bill
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-4" align="center">
                <div className="space-y-4">
                  <p className="font-medium text-sm">Select date for this bill:</p>
                  <Calendar
                    mode="single"
                    selected={saveBillDate}
                    onSelect={(date) => date && setSaveBillDate(date)}
                    initialFocus
                  />
                  <Button onClick={handleSaveBill} className="w-full">
                    <Save className="mr-2 h-4 w-4" />
                    Save with Date
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>

        {/* History Section */}
        {showHistory && (
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                <span className="flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" />
                  Bill History ({filteredBills.length})
                </span>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal", !filterDate && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {filterDate ? format(filterDate, 'dd MMM yyyy') : "Filter by date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        mode="single"
                        selected={filterDate}
                        onSelect={setFilterDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  {filterDate && (
                    <Button variant="ghost" size="sm" onClick={() => setFilterDate(undefined)}>
                      Clear
                    </Button>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {filteredBills.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  {filterDate ? "No bills found for this date" : "No saved bills yet"}
                </p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {filteredBills.map((bill) => (
                    <div 
                      key={bill.id} 
                      className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border"
                    >
                      <div>
                        <p className="font-medium">
                          {format(new Date(bill.date), 'dd MMM yyyy, hh:mm a')}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {bill.entries.length} items • Grand Total: ₹{bill.grandTotal.toFixed(2)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => shareSavedBillAsImage(bill)}>
                          <Image className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleLoadBill(bill)}>
                          Load
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDeleteBill(bill.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Input Form */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-primary" />
              Add New Entry
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Cost (per kg)
                </label>
                <Input
                  ref={costInputRef}
                  type="number"
                  placeholder="e.g., 50"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  onKeyDown={handleCostKeyDown}
                  className="bg-input-bg border-input-border"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Weight (kg)
                </label>
                <div className="flex gap-2">
                  <Input
                    ref={weightInputRef}
                    type="number"
                    placeholder="e.g., 72"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    onKeyDown={handleWeightKeyDown}
                    className="bg-input-bg border-input-border"
                  />
                  {!showExtraInput ? (
                    <Button
                      variant="accent"
                      size="icon"
                      onClick={() => {
                        setShowExtraInput(true);
                        setTimeout(() => extraInputRef.current?.focus(), 0);
                      }}
                      title="Add Extra Amount"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  ) : (
                    <div className="flex gap-1">
                      <Input
                        ref={extraInputRef}
                        type="number"
                        placeholder="Extra"
                        value={extraInputValue}
                        onChange={(e) => setExtraInputValue(e.target.value)}
                        onKeyDown={handleExtraKeyDown}
                        className="w-24 bg-input-bg border-input-border"
                      />
                      <Button onClick={handleAddExtraAmount} variant="accent" size="sm">
                        Add
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowExtraInput(false);
                          setExtraInputValue("");
                        }}
                      >
                        ✕
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddEntry} className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Entry
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Receipt for Image Generation (hidden but used for screenshot) */}
        {entries.length > 0 && (
          <div 
            ref={receiptRef}
            className="bg-white text-black p-6 rounded-lg"
            style={{ position: 'absolute', left: '-9999px', width: '400px' }}
          >
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold text-green-700">🥬 VNR VEGETABLES 🥬</h2>
              <p className="text-sm">📞 8008609714</p>
              <p className="text-xs text-gray-600">
                {format(new Date(), 'dd MMM yyyy, hh:mm a')}
              </p>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-green-100">
                  <th className="border border-gray-300 px-2 py-1 text-left">Cost</th>
                  <th className="border border-gray-300 px-2 py-1 text-left">Wt</th>
                  <th className="border border-gray-300 px-2 py-1 text-right">Normal</th>
                  <th className="border border-gray-300 px-2 py-1 text-right">Final</th>
                  <th className="border border-gray-300 px-2 py-1 text-right">C-3</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, i) => (
                  <tr key={i} className={entry.type === 'extra' ? 'bg-yellow-50' : ''}>
                    <td className="border border-gray-300 px-2 py-1">
                      {entry.type === 'extra' ? 'Extra' : entry.cost}
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      {entry.type === 'extra' ? '-' : entry.weight}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-right">
                      {entry.normalAmount.toFixed(0)}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-right font-semibold">
                      {entry.finalAmount.toFixed(0)}
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-right">
                      {entry.type === 'extra' ? '-' : entry.lessAmount}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-green-200 font-bold">
                  <td colSpan={2} className="border border-gray-300 px-2 py-1 text-right">
                    TOTALS:
                  </td>
                  <td className="border border-gray-300 px-2 py-1 text-right">
                    {totalNormalAmount.toFixed(0)}
                  </td>
                  <td className="border border-gray-300 px-2 py-1 text-right">
                    {totalFinalAmount.toFixed(0)}
                  </td>
                  <td className="border border-gray-300 px-2 py-1"></td>
                </tr>
              </tfoot>
            </table>
            {totalsList.length > 0 && (
              <div className="mt-4">
                <p className="font-semibold text-sm">Other Totals:</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {totalsList.map((entry, i) => (
                    <span key={i} className="text-sm">₹{entry.value.toFixed(0)}</span>
                  ))}
                </div>
                <p className="text-sm mt-1">Sum: ₹{totalsSum.toFixed(0)}</p>
              </div>
            )}
            <div className="mt-4 pt-2 border-t-2 border-green-600">
              <p className="text-lg font-bold text-center text-green-700">
                💰 GRAND TOTAL: ₹{grandTotal.toFixed(2)}
              </p>
            </div>
            <p className="text-xs text-center mt-2 text-gray-500">Cost - 3 | Thank you! 🙏</p>
          </div>
        )}

        {/* Totals Receipt for Image Generation (hidden) */}
        {totalsList.length > 0 && (
          <div 
            ref={totalsReceiptRef}
            className="bg-white text-black p-6 rounded-lg"
            style={{ position: 'absolute', left: '-9999px', width: '350px' }}
          >
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold text-green-700">🥬 VNR VEGETABLES 🥬</h2>
              <p className="text-sm">📞 8008609714</p>
              <p className="text-sm font-semibold mt-2">Date-wise Totals Summary</p>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-green-100">
                  <th className="border border-gray-300 px-2 py-1 text-left">Date</th>
                  <th className="border border-gray-300 px-2 py-1 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(groupedTotals).map(([date, entries]) => (
                  entries.map((entry, idx) => (
                    <tr key={entry.id}>
                      <td className="border border-gray-300 px-2 py-1">
                        {idx === 0 ? date : ''}
                      </td>
                      <td className="border border-gray-300 px-2 py-1 text-right">
                        ₹{entry.value.toFixed(0)}
                      </td>
                    </tr>
                  ))
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-green-200 font-bold">
                  <td className="border border-gray-300 px-2 py-1">TOTAL</td>
                  <td className="border border-gray-300 px-2 py-1 text-right">₹{totalsSum.toFixed(0)}</td>
                </tr>
                {totalFinalAmount > 0 && (
                  <tr className="bg-green-300 font-bold">
                    <td className="border border-gray-300 px-2 py-1">+ Bills Final</td>
                    <td className="border border-gray-300 px-2 py-1 text-right">₹{totalFinalAmount.toFixed(0)}</td>
                  </tr>
                )}
                <tr className="bg-green-400 font-bold text-lg">
                  <td className="border border-gray-300 px-2 py-1">GRAND TOTAL</td>
                  <td className="border border-gray-300 px-2 py-1 text-right">₹{grandTotal.toFixed(0)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="text-xs text-center mt-3 text-gray-500">Thank you! 🙏</p>
          </div>
        )}

        {/* Results Table - Column order: Cost, Weight, Normal Amount, Final Amount, Cost-3 */}
        {entries.length > 0 && (
          <Card className="border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <DollarSign className="h-5 w-5 text-primary" />
                Entries ({entries.length})
              </CardTitle>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={shareReceiptAsImage}
                  disabled={isGeneratingImage}
                >
                  <Image className="mr-2 h-4 w-4" />
                  {isGeneratingImage ? "Generating..." : "Share as Image"}
                </Button>
                <Button variant="destructive" size="sm" onClick={handleClearAll}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Cost</TableHead>
                      <TableHead className="font-semibold">Weight (kg)</TableHead>
                      <TableHead className="font-semibold">Normal Amount</TableHead>
                      <TableHead className="font-semibold">Final Amount</TableHead>
                      <TableHead className="font-semibold">Cost − 3</TableHead>
                      <TableHead className="font-semibold w-16">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id} className={entry.type === 'extra' ? 'bg-accent/20' : ''}>
                        <TableCell>{entry.type === 'extra' ? 'Extra' : entry.cost.toFixed(2)}</TableCell>
                        <TableCell className="font-medium">{entry.type === 'extra' ? '-' : entry.weight.toFixed(2)}</TableCell>
                        <TableCell className="text-muted-foreground">{entry.normalAmount.toFixed(2)}</TableCell>
                        <TableCell className="font-semibold text-success">{entry.finalAmount.toFixed(2)}</TableCell>
                        <TableCell className="text-accent-foreground">{entry.type === 'extra' ? '-' : entry.lessAmount.toFixed(2)}</TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-primary/10">
                      <TableCell colSpan={2} className="font-bold text-right text-lg">
                        TOTALS:
                      </TableCell>
                      <TableCell className="font-bold text-lg">
                        {totalNormalAmount.toFixed(2)}
                      </TableCell>
                      <TableCell className="font-bold text-success text-lg">
                        {totalFinalAmount.toFixed(2)}
                      </TableCell>
                      <TableCell />
                      <TableCell />
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Totals Block */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calculator className="h-5 w-5 text-primary" />
              Totals Calculator
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 items-start">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Enter Total (press Enter to add)
                </label>
                <div className="flex gap-2">
                  <Input
                    ref={totalsInputRef}
                    type="number"
                    placeholder="e.g., 500"
                    value={totalsInputValue}
                    onChange={(e) => setTotalsInputValue(e.target.value)}
                    onKeyDown={handleTotalsKeyDown}
                    className="bg-input-bg border-input-border"
                  />
                  <Popover open={showTotalDatePicker} onOpenChange={setShowTotalDatePicker}>
                    <PopoverTrigger asChild>
                      <Button 
                        variant="outline"
                        disabled={!totalsInputValue}
                        onClick={() => totalsInputValue && setShowTotalDatePicker(true)}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(totalEntryDate, 'dd MMM')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-4" align="end">
                      <div className="space-y-4">
                        <p className="font-medium text-sm">Select date for this total:</p>
                        <Calendar
                          mode="single"
                          selected={totalEntryDate}
                          onSelect={(date) => date && setTotalEntryDate(date)}
                          initialFocus
                        />
                        <Button onClick={handleAddTotalsEntry} className="w-full">
                          <Plus className="mr-2 h-4 w-4" />
                          Add with Date
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>
            
            {totalsList.length > 0 && (
              <div className="mt-4 space-y-4">
                <p className="text-sm font-medium text-foreground">Date-wise Totals:</p>
                
                {/* Date-wise grouped totals table */}
                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="font-semibold">Date</TableHead>
                        <TableHead className="font-semibold text-right">Amount</TableHead>
                        <TableHead className="font-semibold w-16">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(groupedTotals).map(([date, dateEntries]) => (
                        dateEntries.map((entry, idx) => (
                          <TableRow key={entry.id}>
                            <TableCell className="font-medium">
                              {idx === 0 ? date : ''}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-success">
                              ₹{entry.value.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setTotalsList(totalsList.filter((t) => t.id !== entry.id))}
                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow className="bg-primary/10">
                        <TableCell className="font-bold text-right">TOTALS SUM:</TableCell>
                        <TableCell className="font-bold text-right text-lg">₹{totalsSum.toFixed(2)}</TableCell>
                        <TableCell />
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>

                <div className="mt-2 p-4 bg-success/10 rounded-lg border border-success/30">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <p className="text-sm text-muted-foreground">Grand Total (Final Amount + Totals Sum):</p>
                      <p className="text-3xl font-bold text-success">₹{grandTotal.toFixed(2)}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={shareTotalsAsImage}
                        disabled={isGeneratingImage}
                      >
                        <Image className="mr-2 h-4 w-4" />
                        Share Totals
                      </Button>
                      {entries.length > 0 && (
                        <Button 
                          variant="default" 
                          size="sm" 
                          onClick={shareReceiptAsImage}
                          disabled={isGeneratingImage}
                        >
                          <Share2 className="mr-2 h-4 w-4" />
                          Share Bill
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Cards */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Total Final Amount</p>
                <p className="text-3xl font-bold text-success mt-1">
                  {totalFinalAmount.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Sum of (Cost − 3) × Weight + Extra amounts
                </p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-muted/50 to-muted/30 border-border">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Total Normal Amount</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {totalNormalAmount.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Sum of Cost × Weight + Extra amounts
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Empty State */}
        {entries.length === 0 && (
          <Card className="border-dashed border-2 border-muted-foreground/20">
            <CardContent className="py-12 text-center">
              <Calculator className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-muted-foreground">
                No entries yet. Add your first entry above to get started.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BillsCalculator;
