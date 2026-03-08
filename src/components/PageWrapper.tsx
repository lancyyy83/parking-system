import { motion } from "framer-motion";

const container = {
  hidden: {
    opacity: 0,
    y: 40
  },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut",
      when: "beforeChildren",
      staggerChildren: 0.08
    }
  }
};

const item = {
  hidden: {
    opacity: 0,
    y: 25
  },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4
    }
  }
};

const PageWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="w-full"
    >
      {children}
    </motion.div>
  );
};

export const MotionItem = motion.div;

export default PageWrapper;