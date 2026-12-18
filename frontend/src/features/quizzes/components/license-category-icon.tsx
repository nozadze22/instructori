import {
  Bus,
  CarFront,
  Motorbike,
  Scooter,
  Tractor,
  TrainFront,
  Truck,
} from "lucide-react";

import type { LicenseCategoryId } from "@/features/quizzes/license-category";
import { cn } from "@/lib/utils";

type LicenseCategoryIconProps = {
  id: LicenseCategoryId;
  className?: string;
};

export function LicenseCategoryIcon({
  id,
  className,
}: LicenseCategoryIconProps) {
  const iconClass = cn("size-4 shrink-0 sm:size-[1.125rem]", className);

  switch (id) {
    case "AM":
      return <Scooter className={iconClass} aria-hidden />;
    case "A":
      return <Motorbike className={iconClass} aria-hidden />;
    case "B":
      return <CarFront className={iconClass} aria-hidden />;
    case "C":
      return <Truck className={iconClass} aria-hidden />;
    case "C1":
      return <Truck className={iconClass} aria-hidden />;
    case "D":
      return <Bus className={iconClass} aria-hidden />;
    case "D1":
      return <Bus className={iconClass} aria-hidden />;
    case "T":
      return <Tractor className={iconClass} aria-hidden />;
    case "S":
      return <Tractor className={iconClass} aria-hidden />;
    case "TRAM":
      return <TrainFront className={iconClass} aria-hidden />;
    case "MIL":
      return <Truck className={iconClass} aria-hidden />;
    default:
      return <CarFront className={iconClass} aria-hidden />;
  }
}
