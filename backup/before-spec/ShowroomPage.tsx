import Inventory from "../components/Inventory";
import { salesCars } from "../data";

export default function ShowroomPage() {
  return <Inventory title="Showroom" intro="Vehicles sold directly by Ayan Motors. Prices shown in your chosen currency." cars={salesCars} />;
}
