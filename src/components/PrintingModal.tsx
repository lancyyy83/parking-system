import { useState, useEffect, useRef } from "react";
import { Check, Printer, AlertCircle } from "lucide-react";
import Modal from "../components/Modal";
import { motion } from "framer-motion";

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
  const [status, setStatus] = useState<"printing" | "success" | "error">("printing");
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStatus("printing");
      const timer = setTimeout(() => {
        triggerSilentPrint();
      }, 700);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const triggerSilentPrint = () => {
    if (!printRef.current) {
      setStatus("error");
      return;
    }

    try {
      const content = printRef.current.innerHTML;

      // Create hidden iframe
      const iframe = document.createElement("iframe");
      iframe.style.position = "absolute";
      iframe.style.left = "-9999px";
      iframe.style.top = "-9999px";
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc) throw new Error("Failed to create print document");

      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Parking Receipt</title>
            <style>
              @page { size: 80mm auto; margin: 0; }
              body { 
                font-family: 'Courier New', monospace; 
                width: 80mm; 
                margin: 0 auto; 
                padding: 8mm 5mm; 
                font-size: 11px; 
                line-height: 1.4;
              }
              .center { text-align: center; }
              .divider { border-top: 1px dashed #000; margin: 8px 0; }
              .row { display: flex; justify-content: space-between; margin: 4px 0; }
            </style>
          </head>
          <body>
            ${content}
          </body>
        </html>
      `);
      doc.close();

      // Trigger print
      setTimeout(() => {
        iframe.contentWindow?.print();

        // Auto remove iframe and show success
        setTimeout(() => {
          document.body.removeChild(iframe);
          setStatus("success");

          // Auto close modal after success
          setTimeout(() => {
            onClose();
          }, 1800);
        }, 600);
      }, 400);

    } catch (err) {
      console.error("Print error:", err);
      setStatus("error");
    }
  };

  const now = new Date().toLocaleString();

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-10 text-center min-h-[360px] flex flex-col items-center justify-center bg-slate-50 rounded-2xl">
        {status === "printing" && (
          <>
            
            
            <div className="relative w-36 h-32 flex flex-col items-center justify-end mb-6">
              {/* Printer Body */}
              <div className="w-full h-16 bg-gray-400 rounded-b-lg relative z-10 shadow-inner flex items-center justify-between px-3">
                <div className="flex gap-1.5">
                  <motion.div
                    className="w-3 h-3 rounded-full bg-red-500"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 0.7 }}
                  />
                  <motion.div
                    className="w-3 h-3 rounded-full bg-yellow-400"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                  />
                  <motion.div
                    className="w-3 h-3 rounded-full bg-green-500"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1.3 }}
                  />
                </div>
              </div>

              {/* Moving Paper Animation */}
              <motion.div
                className="absolute top-2 w-24 h-28 bg-white shadow-md rounded border border-gray-300"
                initial={{ y: -48 }}
                animate={{ y: [-48, -8, -32, -8] }}
                transition={{ repeat: Infinity, duration: 1.7, ease: "easeInOut" }}
              />

              <div className="w-32 h-4 bg-gray-300 rounded-b-md mt-1 shadow-inner" />
            </div>
            <h2 className="text-xl font-bold text-blue-600">Printing Receipt...</h2>
            <p className="text-blue-500 mt-2">Please wait</p>
          </>
        )}

        {status === "success" && (
          <>
            <Check size={48} className="mx-auto text-emerald-600 mb-4" />
            <h2 className="text-xl font-bold text-emerald-700">Print Sent Successfully</h2>
            <p className="text-slate-500 mt-1">Ticket has been sent to the printer</p>
          </>
        )}

        {status === "error" && (
          <>
            <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
            <h2 className="text-xl font-bold text-red-700">Print Failed</h2>
            <p className="text-slate-500 mt-2">Please check printer connection</p>
          </>
        )}

        {/* Hidden Receipt Content */}
        <div ref={printRef} className="hidden">
          <div className="center">
            <div className="font-bold text-base">PARKING RECEIPT</div>
            <div className="text-xs text-gray-600">ENTRY TICKET • OFFICIAL</div>
          </div>

          <div className="divider" />

          <div className="text-xs space-y-1 text-left">
            <div className="row"><span>Date/Time:</span><span>{now}</span></div>
            <div className="row"><span>Plate:</span><span className="font-bold">{plateNumber || "—"}</span></div>
            <div className="row"><span>Vehicle:</span><span>{vehicleType || "—"}</span></div>
            <div className="row"><span>Bay:</span><span className="font-bold text-emerald-600">{spaceCode || "—"}</span></div>
            {lotName && <div className="row"><span>Location:</span><span>{lotName}</span></div>}
          </div>

          <div className="divider mt-6" />

          <div className="center text-[10px] text-gray-500 mt-4">
            Thank you for parking with us.<br />
            Please keep this receipt.
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default PrintingModal;