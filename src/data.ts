export type Car = {
  id: string;
  name: string;
  make: string;
  model: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  type: string;
  year: number;
  km: number;
  fuel: string;
  gear: string;
  image: string;
  pos: string;
  gallery: { src: string; pos: string; label: string }[];
  seller: string;
  sellerType: string;
  color: string;
  stock: boolean;
  desc: string;
};

export const WHATSAPP = "256758659633";
export const waLink = (text: string) => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(text);

/* Photos live in public/images/cars/<slug>-<n>.jpg. Photo 1 is the cover. */
function photos(slug: string, count: number, name: string): Car["gallery"] {
  return Array.from({ length: count }, (_, i) => ({
    src: "/images/cars/" + slug + "-" + (i + 1) + ".jpg",
    pos: "50% 55%",
    label: name + ", photo " + (i + 1) + " of " + count,
  }));
}

function make(car: Omit<Car, "gallery" | "make" | "model" | "image" | "pos" | "seller" | "sellerType" | "gear" | "stock">, slug: string, count: number): Car {
  const gallery = photos(slug, count, car.name);
  const [make_, model] = ({ raptor: ["Ford", "Raptor"], ambulance: ["Toyota", "HiMedic"], chr: ["Toyota", "CH-R"], hiace: ["Toyota", "Hiace"], gclass: ["Mercedes-Benz", "G-Class"] } as Record<string, string[]>)[slug];
  return { ...car, make: make_, model, gallery, image: gallery[0].src, pos: gallery[0].pos, seller: "Ayyan Motors", sellerType: "Official dealer", gear: "Automatic", stock: true };
}

export const salesCars: Car[] = [
  make({ id: "ford-raptor-2025", name: "Ford Raptor 2025", price: 145000, type: "Truck", year: 2025, km: 127470, fuel: "Petrol", color: "Light blue-grey", desc: "Ford Raptor 2025. V6 Twin-Turbo engine producing 450 horsepower. Off-road capability with Fox Racing shocks. 36-gallon fuel tank. All-terrain tires." }, "raptor", 9),
  make({ id: "toyota-hich-medic", name: "Toyota HiMedic Ambulance 4WD", price: 89000, type: "Ambulance", year: 2017, km: 127470, fuel: "Petrol", color: "White", desc: "Toyota HiMedic Ambulance 4WD. Engine: 2700cc Petrol. Mileage: 127,470km. Model: TRH226S. Transmission: AT. Drive: 4WD. Features: Drive Entrance, Keyless, Siren Speakers, Microphone, Back Camera, Front and Rear Seat Partition Door (Lockable)." }, "ambulance", 9),
  make({ id: "toyota-chr-2018", name: "Toyota CH-R G LED Package 2018", price: 45000, type: "SUV", year: 2018, km: 218530, fuel: "Hybrid", color: "Pearl white, black roof", desc: "2018 Pearl Two Tone Toyota CH-R G LED Package 2WD. Model: ZYX10. Chassis No. ZYX10-2130216. Mileage: 218,530km. Engine: 1800cc Petrol Hybrid. Transmission: AT. Auction Grade: 3.5. Interior Grade: B. Features: Single Owned, Modelista Aero Kit Installed, Genuine Navigation, Back Camera, Safety Sense, Rear Cross Traffic Warning, Blind Spot Monitoring, Front Seat Heaters, LED HeadLamps, LED Front Fog Lamps." }, "chr", 6),
  make({ id: "toyota-hiace-2018", name: "Toyota Hiace 2.8 Long DX 2018", price: 52000, type: "Van", year: 2018, km: 151200, fuel: "Diesel", color: "Silver", desc: "2018 Silver Toyota Hiace 2.8 Long DX 2WD. Engine: 2800cc Diesel. Model/Chassis: GDH201-2000919. Mileage: 151,200km. Transmission: AT." }, "hiace", 21),
  make({ id: "mercedes-g-class-2020", name: "Mercedes Benz G Class 350d 2020", price: 185000, type: "SUV", year: 2020, km: 133100, fuel: "Diesel", color: "Pearl white", desc: "2020 Pearl Mercedes Benz G Class 350d Manufaktur Edition 4WD. Engine: 3000cc Diesel. Mileage: 133,100km. Chassis: W1N4633492X356309. Features: Sunroof, Black Leather Seats, Night Package, Exclusive Black Out 20'' Alloy Wheels, Radar Detector." }, "gclass", 18),
];

export const marketCars: Car[] = [];
export const vehiclesCars: Car[] = salesCars;
export const allCars: Car[] = [...salesCars, ...marketCars];
export const findCar = (id: string) => allCars.find((c) => c.id === id);

/* Add real items here and the Accessories and Auctions pages will list them. */
export type Accessory = { id: number; name: string; price: number; category: string; img: string; pos: string; note: string };
export const accessories: Accessory[] = [];
export type Auction = { id: string; car: string; image: string; pos: string; status: "Open" | "Upcoming" | "Closed"; currentBid: number; bids: number; ends: string };
export const auctions: Auction[] = [];
export const fmt = (n: number) => "$" + n.toLocaleString("en-US");
