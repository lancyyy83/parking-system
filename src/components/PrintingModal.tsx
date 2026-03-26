import { useState, useEffect, useRef } from "react";
import { Check, Printer } from "lucide-react";
import Modal from "../components/Modal";


interface PrintingModalProps {
  isOpen: boolean;
  onClose: () => void;
  plateNumber?: string;
  vehicleType?: string;
  spaceCode?: string;
  lotName?: string;
  timestamp?: string;
}


const PrintingModal = ({
  isOpen,
  onClose,
  plateNumber = "",
  vehicleType = "",
  spaceCode = "",
  lotName = "",
  timestamp = "",
}: PrintingModalProps) => {
  const [printStatus, setPrintStatus] = useState<"idle" | "printing" | "success">("idle");
  const printRef = useRef<HTMLDivElement>(null);


  // Auto-start printing when modal opens
  useEffect(() => {
    if (isOpen) {
      setPrintStatus("printing");


      const timer = setTimeout(() => {
        handlePrint();
        setPrintStatus("success");
      }, 800); // small delay for better UX


      return () => clearTimeout(timer);
    }
  }, [isOpen]);


  const handlePrint = () => {
    if (!printRef.current) return;


    const printContent = printRef.current.innerHTML;
    const printWindow = window.open("", "_blank");


    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Parking Receipt</title>
            <style>
              @page { size: 80mm auto; margin: 0; }
              body {
                font-family: monospace;
                width: 80mm;
                margin: 0 auto;
                padding: 10mm 5mm;
                font-size: 12px;
                line-height: 1.4;
              }
              .header { text-align: center; font-weight: bold; margin-bottom: 10px; }
              .divider { border-top: 1px dashed #000; margin: 8px 0; }
              .row { display: flex; justify-content: space-between; margin: 4px 0; }
              .center { text-align: center; }
            </style>
          </head>
          <body>
            ${printContent}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();


      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    }
  };


  const currentTime = timestamp || new Date().toLocaleString();


  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-6">
        <div className="text-center mb-6">
          <Printer size={48} className="mx-auto text-emerald-600 mb-3" />
          <h2 className="text-2xl font-bold text-slate-800">
            {printStatus === "success" ? "Print Successful" : "Printing Receipt"}
          </h2>
        </div>


        {/* Receipt Preview */}
        <div
          ref={printRef}
          className="bg-white border border-slate-300 rounded-xl p-6 text-sm font-mono max-w-[300px] mx-auto shadow-sm"
        >
          <div className="text-center mb-4">
            <div className="font-bold text-lg">PARKING RECEIPT</div>
            <div className="text-xs text-slate-500 mt-1">OFFICIAL ENTRY TICKET</div>
          </div>


          <div className="divider" />


          <div className="space-y-3 text-xs">
            <div className="row">
              <span>Date/Time:</span>
              <span>{currentTime}</span>
            </div>
            <div className="row">
              <span>Plate Number:</span>
              <span className="font-bold">{plateNumber || "—"}</span>
            </div>
            <div className="row">
              <span>Vehicle Type:</span>
              <span>{vehicleType || "—"}</span>
            </div>
            <div className="row">
              <span>Assigned Bay:</span>
              <span className="font-bold text-emerald-600">{spaceCode || "—"}</span>
            </div>
            {lotName && (
              <div className="row">
                <span>Location:</span>
                <span>{lotName}</span>
              </div>
            )}
          </div>


          <div className="divider mt-6" />


          <div className="text-center text-[10px] text-slate-500 mt-4">
            Thank you for parking with us.<br />
            Please keep this receipt.<br />
            Valid for entry only.
          </div>
        </div>


        {/* Action Buttons */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-slate-300 rounded-xl font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Close
          </button>


          <button
            onClick={handlePrint}
            disabled={printStatus === "printing"}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Printer size={18} />
            Print Again
          </button>
        </div>
      </div>
    </Modal>
  );
};


export default PrintingModal;

