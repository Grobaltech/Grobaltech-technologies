import {
  CarFront,
  ShoppingBasket,
  Store,
  Utensils,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

export type BusinessCategory = {
  key: 'retail' | 'supermarket' | 'restaurant' | 'auto_service' | 'vehicle_dealership'
  name: string
  summary: string
  examples: string
  Icon: LucideIcon
}

export const businessSuiteCategories: BusinessCategory[] = [
  {
    key: 'retail',
    name: 'Retail',
    summary: 'Manage everyday shop operations, sales, stock and customers.',
    examples: 'Shops, boutiques, electronics and general merchandise',
    Icon: Store,
  },
  {
    key: 'supermarket',
    name: 'Supermarket',
    summary: 'Coordinate high-volume checkout, pricing, stock and cashier shifts.',
    examples: 'Supermarkets, groceries and convenience stores',
    Icon: ShoppingBasket,
  },
  {
    key: 'restaurant',
    name: 'Restaurant',
    summary: 'Connect tables, orders, kitchen preparation and payments.',
    examples: 'Restaurants, cafés, takeaways and food outlets',
    Icon: Utensils,
  },
  {
    key: 'auto_service',
    name: 'Auto Service',
    summary: 'Track customers, vehicles, service jobs, estimates and parts.',
    examples: 'Garages, workshops and vehicle service centres',
    Icon: Wrench,
  },
  {
    key: 'vehicle_dealership',
    name: 'Vehicle Dealership',
    summary: 'Manage vehicle stock, enquiries, test drives and vehicle sales.',
    examples: 'Car yards and vehicle dealerships',
    Icon: CarFront,
  },
]
