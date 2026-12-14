export type VehicleStatus = 'Available' | 'Pending' | 'Sold' | 'Draft' | 'Hidden';

export type VehicleDeal = {
  id: string;
  vehicleId: string;
  title: string;
  description: string;
  originalPrice: number;
  discountedPrice: number;
  startsAt: string;
  expiresAt: string;
  featured: boolean;
};

export type Vehicle = {
  id: string;
  slug: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  price: number;
  mileage: number;
  body: string;
  status: VehicleStatus;
  stock: string;
  vin?: string;
  color: string;
  image: string;
  images: string[];
  featured?: boolean;
  downPayment?: number;
  description?: string;
  features?: string[];
  engine?: string;
  transmission?: string;
  drivetrain?: string;
  fuelType?: string;
  mpgCity?: number;
  mpgHighway?: number;
  createdAt?: string;
  updatedAt?: string;
  deal?: VehicleDeal;
  photoRecords?: Array<{ id: string; publicUrl: string; sortOrder: number }>;
};

export const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
export const miles = (value: number) => `${new Intl.NumberFormat('en-US').format(value)} mi`;
