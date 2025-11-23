import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Preload critical assets
const preloadCritical = () => {
  // Preload critical images
  const criticalImages = ['/src/assets/logo-kgs.jpg'];
  criticalImages.forEach((src) => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = src;
    document.head.appendChild(link);
  });
};

preloadCritical();

createRoot(document.getElementById("root")!).render(<App />);
