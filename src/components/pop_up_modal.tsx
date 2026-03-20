import { motion, AnimatePresence } from "framer-motion";
import { Info, CheckCircle, AlertTriangle, XCircle } from "lucide-react";


type Variant = "confirm" | "success" | "warning" | "error";


type PopUpModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onConfirm?: () => void;
    variant?: Variant;
    title?: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
};


const variantConfig: Record<Variant, any> = {
    confirm: {
        icon: Info,
        gradient: "from-yellow-500 to-orange-600",
        showCancel: true,
    },
    success: {
        icon: CheckCircle,
        gradient: "from-emerald-500 to-green-600",
        showCancel: false,
    },
    warning: {
        icon: AlertTriangle,
        gradient: "from-yellow-500 to-orange-500",
        showCancel: true,
    },
    error: {
        icon: XCircle,
        gradient: "from-rose-500 to-red-600",
        showCancel: false,
    },
};


const PopUpModal = ({
    isOpen,
    onClose,
    onConfirm,
    variant = "confirm",
    title = "Title",
    description = "",
    confirmText = "Confirm",
    cancelText = "Cancel",
}: PopUpModalProps) => {
    const config = variantConfig[variant];
    const Icon = config.icon;


    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4">


                    {/* BACKDROP */}
                    <motion.div
                        className="absolute inset-0 bg-black/40 backdrop-blur-md"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    />


                    {/* MODAL */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.92, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: 10 }}
                        transition={{ duration: 0.2 }}
                        className="
                            relative w-full max-w-md
                            rounded-3xl
                            bg-white/80 backdrop-blur-xl
                            border border-white/40
                            shadow-2xl
                            p-6
                            "
                    >
                        {/* ❌ CLOSE BUTTON (TOP-LEFT) */}
                        <button
                            onClick={onClose}
                            className="
                                absolute top-4 right-4
                                w-9 h-9
                                flex items-center justify-center
                                rounded-lg
                                text-gray-500
                                hover:bg-gray-100
                                hover:text-gray-800
                                transition
                                "
                        >
                            ✕
                        </button>


                        {/* ICON */}
                        <div className="flex justify-center mb-4">
                            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-lg`}>
                                <Icon className="text-white" size={34} />
                            </div>
                        </div>


                        {/* TITLE */}
                        <h2 className="text-center text-2xl font-bold text-gray-900">
                            {title}
                        </h2>


                        {/* DESCRIPTION */}
                        <p className="text-center text-gray-500 mt-2 text-sm leading-relaxed">
                            {description}
                        </p>


                        {/* BUTTONS */}
                        <div className="mt-6 flex flex-col sm:flex-row gap-3">


                            {config.showCancel && (
                                <button
                                    onClick={onClose}
                                    className="
                    w-full py-3 rounded-xl
                    border border-gray-200
                    text-gray-700 font-semibold
                    hover:bg-gray-100
                    transition
                  "
                                >
                                    {cancelText}
                                </button>
                            )}


                            <button
                                onClick={onConfirm}
                                className={`
                  w-full py-3 rounded-xl font-bold text-white
                  bg-gradient-to-r ${config.gradient}
                  hover:scale-[1.02] active:scale-[0.98]
                  transition transform
                  shadow-md
                `}
                            >
                                {confirmText}
                            </button>


                        </div>


                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};


export default PopUpModal;

