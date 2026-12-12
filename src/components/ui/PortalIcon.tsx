import {
  Bot,
  Eye,
  ShoppingBag,
  Truck,
  Users,
  type LucideProps,
} from "lucide-react";
import type { PortalIconKey } from "@/data/samagna";

interface PortalIconProps extends LucideProps {
  icon: PortalIconKey;
}

export function PortalIcon({ icon, ...props }: PortalIconProps) {
  switch (icon) {
    case "community":
      return <Users {...props} />;
    case "operations":
      return <Truck {...props} />;
    case "ai-audit":
      return <Bot {...props} />;
    case "transparency":
      return <Eye {...props} />;
    case "marketplace":
      return <ShoppingBag {...props} />;
  }
}
