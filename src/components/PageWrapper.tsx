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

// 1. We added 'className' to the expected properties
interface PageWrapperProps {
  children: React.ReactNode;
  className?: string; 
}

// 2. We extract 'className' and give it a default empty value
const PageWrapper = ({ children, className = "" }: PageWrapperProps) => {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      // 3. We merge the custom classes with the default "w-full"
      className={`w-full ${className}`} 
    >
      {children}
    </motion.div>
  );
};

export const MotionItem = motion.div;

export default PageWrapper;