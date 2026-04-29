import { Smartphone, Laptop, Headphones, Camera, Watch, Tablet, Gamepad2, Cable, Monitor, Cpu, Box } from "lucide-react";
import React from "react";

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const iconProps = { className };
  switch (name.toLowerCase()) {
    case "smartphone":
    case "smartphones":
    case "phones":
      return <Smartphone {...iconProps} />;
    case "laptop":
    case "laptops":
    case "computers":
      return <Laptop {...iconProps} />;
    case "headphones":
    case "audio":
    case "earbuds":
      return <Headphones {...iconProps} />;
    case "camera":
    case "cameras":
    case "photography":
      return <Camera {...iconProps} />;
    case "watch":
    case "watches":
    case "smartwatches":
      return <Watch {...iconProps} />;
    case "tablet":
    case "tablets":
    case "ipad":
      return <Tablet {...iconProps} />;
    case "gamepad":
    case "gaming":
    case "consoles":
      return <Gamepad2 {...iconProps} />;
    case "cable":
    case "cables":
    case "accessories":
      return <Cable {...iconProps} />;
    case "monitor":
    case "monitors":
    case "displays":
      return <Monitor {...iconProps} />;
    case "cpu":
    case "components":
    case "parts":
      return <Cpu {...iconProps} />;
    default:
      return <Box {...iconProps} />;
  }
}
