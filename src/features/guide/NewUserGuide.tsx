import { brandConfig } from "@/config/site";
import { useNewUserGuide } from "./useNewUserGuide";
import { AnonNewUserGuide } from "./templates/AnonNewUserGuide";
import { AppleNewUserGuide } from "./templates/AppleNewUserGuide";
import { BinanceNewUserGuide } from "./templates/BinanceNewUserGuide";

export function NewUserGuide() {
  const guide = useNewUserGuide();
  if (!guide.visible) return null;
  if (brandConfig.style === "apple") return <AppleNewUserGuide guide={guide} />;
  if (brandConfig.style === "binance") return <BinanceNewUserGuide guide={guide} />;
  return <AnonNewUserGuide guide={guide} />;
}
