import dayLot from "./assets/lot-day.jpg";
import nightLot from "./assets/lot-night.jpg";
import fordRaptor1 from "./assets/PHOTO-2026-12-15-17-57-15.jpg";
import fordRaptor2 from "./assets/PHOTO-2026-12-15-17-57-16.jpg";
import fordRaptor3 from "./assets/PHOTO-2026-12-15-17-57-17.jpg";
import ambulance1 from "./assets/PHOTO-2026-12-15-17-57-37.jpg";
import chr1 from "./assets/PHOTO-2026-12-15-17-57-55.jpg";
import hiace1 from "./assets/Gemini_Generated_Image_c1shd8c1shd8c1sh.jpeg";
import gclass1 from "./assets/Gemini_Generated_Image_fruy5sfruy5sfruy.jpeg";

export type Car = {
  id: string;
  name: string;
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

function galleryFor(pos: string, nightFirst = false): Car["gallery"] {
  const day = (p: string, label: string) => ({ src: dayLot, pos: p, label });
  const night = (p: string, label: string) => ({ src: nightLot, pos: p, label });
  const shots = nightFirst
    ? [night(pos, "Exterior — night on the lot"), day("50% 78%", "Exterior — daylight"), night("28% 72%", "Front three-quarter"), day("72% 80%", "Rear and stance")]
    : [day(pos, "Exterior front — daylight"), night("50% 82%", "Exterior — night"), day("30% 74%", "Side profile"), night("70% 78%", "Detail under floodlights")];
  return shots;
}

function make(car: Omit<Car, "gallery"> & { gallery?: Car["gallery"] }, nightFirst = false): Car {
  return { ...car, gallery: car.gallery ?? galleryFor(car.pos, nightFirst) };
}

export const salesCars: Car[] = [
  make({ id: "gt-coupe", name: "Ayan GT Coupe", price: 89900, oldPrice: 95000, badge: "New arrival", type: "Coupe", year: 2024, km: 12, fuel: "Petrol", gear: "Automatic", image: dayLot, pos: "52% 88%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Graphite grey", stock: true, desc: "Our flagship coupe. Twin-turbo V8, ceramic brakes and a cabin trimmed in open-pore ash. Delivered with full service cover for three years." }),
  make({ id: "tourer-suv", name: "Ayan Tourer SUV", price: 76500, type: "SUV", year: 2024, km: 5, fuel: "Petrol", gear: "Automatic", image: nightLot, pos: "38% 84%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Midnight black", stock: true, desc: "Seven seats, air suspension and a whisper-quiet cabin. Built for long roads and short school runs alike." }),
  make({ id: "roadster", name: "Ayan Roadster S", price: 65900, type: "Roadster", year: 2024, km: 0, fuel: "Petrol", gear: "Manual", image: dayLot, pos: "22% 70%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Signal red", stock: true, desc: "Low, light and honest. A six-speed manual, a folding canvas roof and nothing between you and the road." }),
  make({ id: "electric-sedan", name: "Ayan E-Sedan", price: 55900, oldPrice: 59000, badge: "Electric", type: "Sedan", year: 2024, km: 3, fuel: "Electric", gear: "Automatic", image: nightLot, pos: "64% 80%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Pearl white", stock: true, desc: "Silent, quick and cheap to run. 430 km of range on a full charge, with fast charging to 80 percent in under half an hour." }),
  make({ id: "classic-cabriolet", name: "Ayan Classic Cabriolet", price: 72900, type: "Cabriolet", year: 2023, km: 3100, fuel: "Petrol", gear: "Automatic", image: dayLot, pos: "78% 72%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Ocean blue", stock: true, desc: "A modern classic with hand-stitched leather and a fabric roof that folds in seconds. One careful owner, full Ayan history." }),
  make({ id: "limited-gt", name: "Ayan GT Limited", price: 125000, badge: "Limited run", type: "Coupe", year: 2024, km: 0, fuel: "Petrol", gear: "Automatic", image: nightLot, pos: "82% 86%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Matte black", stock: false, desc: "Numbered build of 200 cars. Carbon aero pack, track telemetry and a signed build plate. Currently reserved." }),
  // New cars from user descriptions
  make({ id: "ford-raptor-2025", name: "Ford Raptor 2025", price: 145000, type: "Truck", year: 2025, km: 127470, fuel: "Petrol", gear: "Automatic", image: fordRaptor1, pos: "50% 90%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Silver", stock: true, desc: "Ford Raptor 2025. V6 Twin-Turbo engine producing 450 horsepower. Off-road capability with Fox Racing shocks. 36-gallon fuel tank. All-terrain tires.", gallery: [{ src: fordRaptor1, pos: "50% 90%", label: "Exterior front — daylight" }, { src: fordRaptor2, pos: "50% 90%", label: "Exterior — night" }, { src: fordRaptor3, pos: "50% 90%", label: "Side profile" }] }),
  make({ id: "toyota-hich-medic", name: "Toyota HiMedic Ambulance 4WD", price: 89000, type: "Ambulance", year: 2017, km: 127470, fuel: "Petrol", gear: "Automatic", image: ambulance1, pos: "48% 88%", seller: "Ayan Motors", sellerType: "Official dealer", color: "White", stock: true, desc: "Toyota HiMedic Ambulance 4WD. Engine: 2700cc Petrol. Mileage: 127,470km. Model: TRH226S. Transmission: AT. Drive: 4WD. Features: Drive Entrance, Keyless, Siren Speakers, Microphone, Back Camera, Front and Rear Seat Partition Door (Lockable).", gallery: [{ src: ambulance1, pos: "48% 88%", label: "Exterior — daylight" }, { src: ambulance1, pos: "48% 88%", label: "Exterior — night" }, { src: ambulance1, pos: "48% 88%", label: "Side profile" }] }),
  make({ id: "toyota-chr-2018", name: "Toyota CH-R G LED Package 2018", price: 45000, type: "SUV", year: 2018, km: 218530, fuel: "Hybrid", gear: "Automatic", image: chr1, pos: "40% 82%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Silver", stock: true, desc: "2018 Pearl Two Tone Toyota CH-R G LED Package 2WD. Model: ZYX10. Chassis No. ZYX10-2130216. Mileage: 218,530km. Engine: 1800cc Petrol Hybrid. Transmission: AT. Auction Grade: 3.5. Interior Grade: B. Features: Single Owned, Modelista Aero Kit Installed, Genuine Navigation, Back Camera, Safety Sense, Rear Cross Traffic Warning, Blind Spot Monitoring, Front Seat Heaters, LED HeadLamps, LED Front Fog Lamps.", gallery: [{ src: chr1, pos: "40% 82%", label: "Exterior front — daylight" }, { src: chr1, pos: "40% 82%", label: "Exterior — night" }, { src: chr1, pos: "40% 82%", label: "Side profile" }] }),
  make({ id: "toyota-hiace-2018", name: "Toyota Hiace 2.8 Long DX 2018", price: 52000, type: "Van", year: 2018, km: 151200, fuel: "Diesel", gear: "Automatic", image: hiace1, pos: "55% 86%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Blue", stock: true, desc: "2018 Silver Toyota Hiace 2.8 Long DX 2WD. Engine: 2800cc Diesel. Model/Chassis: GDH201-2000919. Mileage: 151,200km. Transmission: AT.", gallery: [{ src: hiace1, pos: "55% 86%", label: "Exterior front — daylight" }, { src: hiace1, pos: "55% 86%", label: "Exterior — night" }, { src: hiace1, pos: "55% 86%", label: "Side profile" }] }),
  make({ id: "mercedes-g-class-2020", name: "Mercedes Benz G Class 350d 2020", price: 185000, type: "SUV", year: 2020, km: 133100, fuel: "Diesel", gear: "Automatic", image: gclass1, pos: "70% 88%", seller: "Ayan Motors", sellerType: "Official dealer", color: "Black", stock: true, desc: "2020 Pearl Mercedes Benz G Class 350d Manufaktur Edition 4WD. Engine: 3000cc Diesel. Mileage: 133,100km. Chassis: W1N4633492X356309. Features: Sunroof, Black Leather Seats, Night Package, Exclusive Black Out 20'' Alloy Wheels, Radar Detector.", gallery: [{ src: gclass1, pos: "70% 88%", label: "Exterior front — daylight" }, { src: gclass1, pos: "70% 88%", label: "Exterior — night" }, { src: gclass1, pos: "70% 88%", label: "Side profile" }] }),
];

export const marketCars: Car[] = [];

export const vehiclesCars: Car[] = salesCars.filter((c) =>
  ["ford-raptor-2025", "toyota-hich-medic", "toyota-chr-2018", "toyota-hiace-2018", "mercedes-g-class-2020"].includes(c.id)
);

export const allCars: Car[] = [...salesCars, ...marketCars];
export const findCar = (id: string) => allCars.find((c) => c.id === id);
export type Accessory = { id: number; name: string; price: number; category: string; img: string; pos: string; note: string };
export const accessories: Accessory[] = [
  { id: 1, name: "Forged wheel covers, 20 inch", price: 249, category: "Wheels", img: dayLot, pos: "48% 84%", note: "Set of four, fits Ayan Tourer and GT." },
  { id: 2, name: "Nappa leather seat covers", price: 399, category: "Interior", img: nightLot, pos: "36% 78%", note: "Custom cut, three colour options." },
  { id: 3, name: "Adaptive LED headlight kit", price: 189, category: "Lighting", img: dayLot, pos: "62% 82%", note: "Plug-in replacement, no coding needed." },
  { id: 4, name: "All-weather floor mats", price: 149, category: "Interior", img: nightLot, pos: "24% 88%", note: "Laser measured for the E-Sedan." },
  { id: 5, name: "Roof box, 420 litres", price: 549, category: "Exterior", img: dayLot, pos: "74% 76%", note: "Gloss black, fits cross bars." },
  { id: 6, name: "Six-piston brake kit", price: 899, category: "Performance", img: nightLot, pos: "54% 90%", note: "Fitted at our workshop, pads included." },
];
export const auctions: Auction[] = [
  { id: "a1", car: "Ayan GT Coupe, 2024", image: dayLot, pos: "52% 88%", status: "Open", currentBid: 81500, bids: 14, ends: "Ends in 2 days, 4 hours" },
  { id: "a2", car: "BMW M3 Competition, 2021", image: nightLot, pos: "30% 80%", status: "Open", currentBid: 56200, bids: 9, ends: "Ends in 5 days" },
  { id: "a3", car: "Porsche 911 Carrera S, 2023", image: dayLot, pos: "80% 84%", status: "Open", currentBid: 118000, bids: 21, ends: "Ends in 6 days" },
  { id: "a4", car: "Mercedes-AMG GT, 2024", image: nightLot, pos: "56% 90%", status: "Upcoming", currentBid: 90000, bids: 0, ends: "Opens 20 December" },
  { id: "a5", car: "Ford Mustang GT, 2022", image: dayLot, pos: "20% 74%", status: "Upcoming", currentBid: 38900, bids: 0, ends: "Opens 25 December" },
  { id: "a6", car: "Range Rover Autobiography, 2023", image: nightLot, pos: "68% 76%", status: "Closed", currentBid: 94750, bids: 31, ends: "Closed 8 December" },
];
export type Auction = { id: string; car: string; image: string; pos: string; status: "Open" | "Upcoming" | "Closed"; currentBid: number; bids: number; ends: string };
export const fmt = (n: number) => "$" + n.toLocaleString("en-US");