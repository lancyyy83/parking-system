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
}

const PrintingModal = ({
  isOpen,
  onClose,
  plateNumber = "",
  vehicleType = "",
  spaceCode = "",
  lotName = "",
}: PrintingModalProps) => {
  const [printStatus, setPrintStatus] = useState<"printing" | "success" | "error">("printing");
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPrintStatus("printing");

      // Start silent print after a short delay
      const timer = setTimeout(() => {
        silentPrint();
      }, 600);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const silentPrint = async () => {
    if (!printRef.current) {
      setPrintStatus("error");
      return;
    }

    try {
      const printContent = printRef.current.innerHTML;

      // Create a hidden iframe for silent printing
      const iframe = document.createElement('iframe');
      iframe.style.position = 'absolute';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc) throw new Error("Cannot access iframe document");

      doc.write(`
        <html>
          <head>
            <title>Parking Receipt</title>
            <style>
              @page { size: 80mm auto; margin: 0; }
              body { 
                font-family: monospace; 
                width: 80mm; 
                margin: 0 auto; 
                padding: 8mm 4mm; 
                font-size: 11px; 
                line-height: 1.35;
              }
              .header { text-align: center; font-weight: bold; margin-bottom: 8px; }
              .divider { border-top: 1px dashed #000; margin: 6px 0; }
              .row { display: flex; justify-content: space-between; margin: 3px 0; }
              .center { text-align: center; }
            </style>
          </head>
          <body>
            ${printContent}
          </body>
        </html>
      `);
      doc.close();

      // Trigger print silently
      setTimeout(() => {
        iframe.contentWindow?.print();

        // Auto remove iframe and close modal after printing
        setTimeout(() => {
          document.body.removeChild(iframe);
          setPrintStatus("success");

          // Auto close modal after success
          setTimeout(() => {
            onClose();
          }, 1500);
        }, 800);
      }, 300);

    } catch (err) {
      console.error("Silent print failed:", err);
      setPrintStatus("error");
    }
  };

  const currentTime = new Date().toLocaleString();

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8 text-center">
        {printStatus === "printing" && (
          <>
            <Printer size={48} className="mx-auto text-emerald-600 mb-4 animate-pulse" />
            <h2 className="text-xl font-bold text-slate-800 mb-2">Printing Receipt...</h2>
            <p className="text-slate-500">Please wait while we print your ticket</p>
          </>
        )}

        {printStatus === "success" && (
          <>
            <Check size={48} className="mx-auto text-emerald-600 mb-4" />
            <h2 className="text-xl font-bold text-emerald-700 mb-2">Print Successful!</h2>
            <p className="text-slate-500">Ticket has been sent to printer</p>
          </>
        )}

        {printStatus === "error" && (
          <>
            <div className="text-red-500 mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-red-700 mb-2">Print Failed</h2>
            <p className="text-slate-500">Please try printing again</p>
          </>
        )}

        {/* Hidden Receipt for Printing */}
        <div ref={printRef} className="hidden">
          <div className="text-center">
            <div className="font-bold text-base">PARKING RECEIPT</div>
            <div className="text-[10px] text-gray-600">ENTRY TICKET</div>
          </div>

          <div className="border-t border-dashed border-gray-400 my-3" />

          <div className="text-[11px] space-y-1">
            <div className="flex justify-between">
              <span>Date/Time:</span>
              <span>{currentTime}</span>
            </div>
            <div className="flex justify-between">
              <span>Plate No:</span>
              <span className="font-bold">{plateNumber || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span>Vehicle:</span>
              <span>{vehicleType || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span>Bay:</span>
              <span className="font-bold text-emerald-600">{spaceCode || "—"}</span>
            </div>
            {lotName && (
              <div className="flex justify-between">
                <span>Location:</span>
                <span>{lotName}</span>
              </div>
            )}
          </div>

          <div className="border-t border-dashed border-gray-400 my-4" />

          <div className="text-center text-[10px] text-gray-500">
            Thank you for choosing our parking.<br />
            Please keep this receipt safe.
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PrintingModal;