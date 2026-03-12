import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import Modal from "../components/Modal";

const PrintingModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [printStatus, setPrintStatus] = useState<"printing" | "success">("printing");

  useEffect(() => {
    if (isOpen) {
      setPrintStatus("printing");
      const timer = setTimeout(() => setPrintStatus("success"), 3000); // 3 sec printing
      const closeTimer = setTimeout(() => onClose(), 5000); // auto-close after 5 sec
      return () => {
        clearTimeout(timer);
        clearTimeout(closeTimer);
      };
    }
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col items-center justify-center gap-6 p-6">
        {printStatus === "printing" ? (
          <div className="relative w-36 h-32 flex flex-col items-center justify-end">
            {/* Printer Body */}
            <div className="w-full h-16 bg-gray-400 rounded-b-lg relative z-10 shadow-inner flex items-center justify-between px-2">
              {/* Indicator Lights */}
              <div className="flex gap-1">
                <motion.div 
                  className="w-3 h-3 rounded-full bg-red-500"
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: 0.8 }}
                />
                <motion.div 
                  className="w-3 h-3 rounded-full bg-yellow-400"
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                />
                <motion.div 
                  className="w-3 h-3 rounded-full bg-green-500"
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ repeat: Infinity, duration: 1.2 }}
                />
              </div>
            </div>

            {/* Paper */}
            <motion.div
              className="absolute top-0 w-24 h-28 bg-white shadow-md rounded-sm border border-gray-200"
              initial={{ y: -60 }}
              animate={{ y: [-60, 0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            />

            {/* Paper feeder / tray */}
            <div className="w-32 h-4 bg-gray-300 rounded-b-md mt-1 shadow-inner" />
          </div>
        ) : (
          <Check size={48} className="text-green-600" />
        )}

        <h2 className="text-lg font-bold">
          {printStatus === "printing" ? "Printing..." : "Print Successful!"}
        </h2>
      </div>
    </Modal>
  );
};

export default PrintingModal;