import { hashPassword, newId } from "./auth.mjs";

/* Dev-only starting administrator. Change it before any real deployment. */
export const DEV_ADMIN = {
  name: "Ayan Admin",
  email: "admin@ayanmotors.com",
  password: "Admin@1234",
};

const cars = [
  {
    id: "ford-raptor-2025",
    name: "Ford Raptor 2025",
    make: "Ford",
    model: "Raptor",
    price: 145000,
    type: "Truck",
    year: 2025,
    km: 127470,
    fuel: "Petrol",
    color: "Light blue-grey",
    desc: "Ford Raptor 2025. V6 Twin-Turbo engine producing 450 horsepower. Off-road capability with Fox Racing shocks. 36-gallon fuel tank. All-terrain tires.",
    slug: "raptor",
    photos: 9,
  },
  {
    id: "toyota-hich-medic",
    name: "Toyota HiMedic Ambulance 4WD",
    make: "Toyota",
    model: "HiMedic",
    price: 89000,
    type: "Ambulance",
    year: 2017,
    km: 127470,
    fuel: "Petrol",
    color: "White",
    desc: "Toyota HiMedic Ambulance 4WD. Engine: 2700cc Petrol. Mileage: 127,470km. Model: TRH226S. Transmission: AT. Drive: 4WD. Features: Drive Entrance, Keyless, Siren Speakers, Microphone, Back Camera, Front and Rear Seat Partition Door (Lockable).",
    slug: "ambulance",
    photos: 9,
  },
  {
    id: "toyota-chr-2018",
    name: "Toyota CH-R G LED Package 2018",
    make: "Toyota",
    model: "CH-R",
    price: 45000,
    type: "SUV",
    year: 2018,
    km: 218530,
    fuel: "Hybrid",
    color: "Pearl white, black roof",
    desc: "2018 Pearl Two Tone Toyota CH-R G LED Package 2WD. Model: ZYX10. Chassis No. ZYX10-2130216. Mileage: 218,530km. Engine: 1800cc Petrol Hybrid. Transmission: AT. Auction Grade: 3.5. Interior Grade: B. Features: Single Owned, Modelista Aero Kit Installed, Genuine Navigation, Back Camera, Safety Sense, Rear Cross Traffic Warning, Blind Spot Monitoring, Front Seat Heaters, LED HeadLamps, LED Front Fog Lamps.",
    slug: "chr",
    photos: 6,
  },
  {
    id: "toyota-hiace-2018",
    name: "Toyota Hiace 2.8 Long DX 2018",
    make: "Toyota",
    model: "Hiace",
    price: 52000,
    type: "Van",
    year: 2018,
    km: 151200,
    fuel: "Diesel",
    color: "Silver",
    desc: "2018 Silver Toyota Hiace 2.8 Long DX 2WD. Engine: 2800cc Diesel. Model/Chassis: GDH201-2000919. Mileage: 151,200km. Transmission: AT.",
    slug: "hiace",
    photos: 21,
  },
  {
    id: "mercedes-g-class-2020",
    name: "Mercedes Benz G Class 350d 2020",
    make: "Mercedes-Benz",
    model: "G-Class",
    price: 185000,
    type: "SUV",
    year: 2020,
    km: 133100,
    fuel: "Diesel",
    color: "Pearl white",
    desc: "2020 Pearl Mercedes Benz G Class 350d Manufaktur Edition 4WD. Engine: 3000cc Diesel. Mileage: 133,100km. Chassis: W1N4633492X356309. Features: Sunroof, Black Leather Seats, Night Package, Exclusive Black Out 20'' Alloy Wheels, Radar Detector.",
    slug: "gclass",
    photos: 18,
  },
];

export function createVehicleSeed() {
  const now = new Date().toISOString();
  return cars.map((car) => {
    const gallery = Array.from({ length: car.photos }, (_, i) => ({
      src: "/images/cars/" + car.slug + "-" + (i + 1) + ".jpg",
      pos: "50% 55%",
      label: car.name + ", photo " + (i + 1) + " of " + car.photos,
    }));
    return {
      id: car.id,
      name: car.name,
      make: car.make,
      model: car.model,
      price: car.price,
      type: car.type,
      year: car.year,
      km: car.km,
      fuel: car.fuel,
      gear: "Automatic",
      color: car.color,
      seller: "Ayan Motors",
      sellerType: "Official dealer",
      desc: car.desc,
      stock: true,
      availability: "available",
      publication: "published",
      featured: false,
      createdAt: now,
      priceHistory: [{ date: now, price: car.price }],
      gallery,
      image: gallery[0].src,
      pos: gallery[0].pos,
    };
  });
}

export function createAppSeed() {
  return {
    vehicles: createVehicleSeed(),
    products: [],
    stockMoves: [],
    auctions: [],
    applications: [],
    feedback: [],
    notifications: [],
    audit: [],
  };
}

export function createAdminSeed() {
  const now = new Date().toISOString();
  return {
    id: newId("user"),
    name: DEV_ADMIN.name,
    email: DEV_ADMIN.email,
    phone: "",
    role: "admin",
    status: "active",
    passwordHash: hashPassword(DEV_ADMIN.password, "admin-seed-salt"),
    createdAt: now,
    updatedAt: now,
  };
}

export function createDatabaseSeed() {
  return {
    ...createAppSeed(),
    users: [createAdminSeed()],
    sessions: [],
    passwordResets: [],
    meta: { version: 1, seededAt: new Date().toISOString() },
  };
}

/* Collections that make up the editable site state. Users and sessions stay separate. */
export const APP_COLLECTIONS = [
  "vehicles",
  "products",
  "stockMoves",
  "auctions",
  "applications",
  "feedback",
  "notifications",
  "audit",
];
