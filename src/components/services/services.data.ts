import { Truck, Wrench, CarFront, Warehouse } from "lucide-react";

export const services = [
  {
    number: "01",
    translationKey: "recovery",
    icon: Truck,
  },
  {
    number: "02",
    translationKey: "roadsideAssistance",
    icon: Wrench,
  },
  {
    number: "03",
    translationKey: "transport",
    icon: CarFront,
  },
  {
    number: "04",
    translationKey: "storage",
    icon: Warehouse,
  },
] as const;

export type ServiceItem = (typeof services)[number];
