import Inventory from "../components/Inventory";
import { usePublishedVehicles } from "../adminStore";

export default function VehiclesPage() {
  const cars = usePublishedVehicles();
  return <Inventory title="Our vehicles" intro="Open a vehicle to see every photo and its full details." cars={cars} />;
}
