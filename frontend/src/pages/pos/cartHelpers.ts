import type { CartItem, SaleItemSource, SaleItemUnit } from "@/types";

export interface CartSourceItem {
  _id: string;
  name: string;
  price: number;
  quantity: number; // stock in strips (or plain units for services)
  barcode?: string;
  stripsPerBox?: number;
  packagingUnit?: string;
}

function isStripMedicine(item: Pick<CartItem, "source" | "stripsPerBox">): boolean {
  return item.source !== "service" && !!item.stripsPerBox && item.stripsPerBox > 1;
}

function quantityToStrips(
  quantity: number,
  unit: SaleItemUnit,
  stripsPerBox?: number,
): number {
  if (!stripsPerBox || stripsPerBox <= 1) {
    return quantity;
  }

  return unit === "box" ? quantity * stripsPerBox : quantity;
}

function strippedQuantityInCart(
  cart: CartItem[],
  medicineId: string,
  source: SaleItemSource
): number {
  return cart
    .filter((c) => c.medicineId === medicineId && c.source === source)
    .reduce((sum, c) => sum + quantityToStrips(c.quantity, c.unit, c.stripsPerBox), 0);
}

export function calculateBoxBundleTotal(item: Pick<CartItem, "unit" | "quantity" | "boxPrice" | "price" | "stripsPerBox">): number {
  const boxPrice = item.boxPrice ?? item.price;
  if (!item.stripsPerBox || item.stripsPerBox <= 1 || item.unit === "box") {
    return item.quantity * boxPrice;
  }

  const boxCount = Math.floor(item.quantity / item.stripsPerBox);
  const remainder = item.quantity % item.stripsPerBox;
  const stripPrice = Math.round(boxPrice / item.stripsPerBox);

  return boxCount * boxPrice + remainder * stripPrice;
}

export function addItemToCart(
  cart: CartItem[],
  item: CartSourceItem,
  source: SaleItemSource,
  unit: SaleItemUnit = "box"
): { cart: CartItem[]; ok: boolean; } {
  const hasStrips = source !== "service" && !!item.stripsPerBox && item.stripsPerBox > 1;

  if (hasStrips) {
    // A strip medicine always has exactly ONE cart row. `unit` here is just which
    // button was pressed ("box" or "strip"); it controls how many strips this click
    // adds, not which row it goes to. The row's own `quantity` is always stored as
    // the TOTAL strip-equivalent quantity (never a per-unit count), and `unit` on
    // the row itself is fixed to "strip" — that's what makes calculateBoxBundleTotal
    // (and the backend's identical math) derive full-boxes + remainder pricing
    // straight from the total, with no separate box/strip bookkeeping needed.
    const existingIndex = cart.findIndex((c) => c.medicineId === item._id && c.source === source);
    const increment = quantityToStrips(1, unit, item.stripsPerBox);
    const totalStripsInCart = strippedQuantityInCart(cart, item._id, source);

    if (totalStripsInCart + increment > item.quantity) {
      return { cart, ok: false };
    }

    const stripPrice = Math.round(item.price / item.stripsPerBox!);
    const updated = [...cart];

    if (existingIndex >= 0) {
      const current = updated[existingIndex];
      updated[existingIndex] = {
        ...current,
        unit: "strip",
        price: stripPrice,
        quantity: current.quantity + increment,
        boxPrice: item.price,
        stripsPerBox: item.stripsPerBox,
        stockQuantity: item.quantity,
      };
      return { cart: updated, ok: true };
    }

    updated.push({
      medicineId: item._id,
      source,
      unit: "strip",
      name: item.name,
      price: stripPrice,
      quantity: increment,
      barcode: item.barcode,
      stripsPerBox: item.stripsPerBox,
      boxPrice: item.price,
      packagingUnit: item.packagingUnit,
      stockQuantity: item.quantity,
    });

    return { cart: updated, ok: true };
  }

  const existingIndex = cart.findIndex((c) => c.medicineId === item._id && c.source === source);
  const available = item.quantity - strippedQuantityInCart(cart, item._id, source);

  if (available < 1) {
    return { cart, ok: false };
  }

  if (existingIndex >= 0) {
    const updated = [...cart];
    updated[existingIndex] = { ...updated[existingIndex], quantity: updated[existingIndex].quantity + 1 };
    return { cart: updated, ok: true };
  }

  const newItem: CartItem = {
    medicineId: item._id,
    source,
    unit: "box",
    name: item.name,
    price: item.price,
    quantity: 1,
    barcode: item.barcode,
    stripsPerBox: undefined,
    boxPrice: item.price,
    packagingUnit: item.packagingUnit,
    stockQuantity: item.quantity,
  };

  return { cart: [...cart, newItem], ok: true };
}

export function updateCartItemQuantity(
  cart: CartItem[],
  index: number,
  quantity: number
): { cart: CartItem[]; ok: boolean; } {
  const item = cart[index];
  if (!item) return { cart, ok: false };

  if (quantity <= 0) {
    return { cart: cart.filter((_, i) => i !== index), ok: true };
  }

  if (item.source !== "service" && isStripMedicine(item)) {
    // `quantity` on a strip row is always the total strip-equivalent count, so the
    // cart's +/- buttons naturally add/remove exactly one strip, and normalization
    // (e.g. 2 boxes + 2 strips + 1 strip = 3 boxes) falls out of the boxes/remainder
    // math in calculateBoxBundleTotal with no extra logic required here.
    const otherLinesStrips = strippedQuantityInCart(
      cart.filter((_, i) => i !== index),
      item.medicineId,
      item.source
    );

    if (quantity + otherLinesStrips > item.stockQuantity) {
      return { cart, ok: false };
    }

    const updated = [...cart];
    updated[index] = {
      ...item,
      unit: "strip",
      price: Math.round((item.boxPrice ?? item.price) / (item.stripsPerBox as number)),
      quantity,
      stripsPerBox: item.stripsPerBox,
      boxPrice: item.boxPrice,
      stockQuantity: item.stockQuantity,
    };
    return { cart: updated, ok: true };
  }

  const otherLinesStrips = strippedQuantityInCart(
    cart.filter((_, i) => i !== index),
    item.medicineId,
    item.source
  );

  if (item.source !== "service" && quantity + otherLinesStrips > item.stockQuantity) {
    return { cart, ok: false };
  }

  const updated = [...cart];
  updated[index] = { ...item, quantity };
  return { cart: updated, ok: true };
}

export function removeCartItem(cart: CartItem[], index: number): CartItem[] {
  return cart.filter((_, i) => i !== index);
}

export function cartSubtotal(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + calculateBoxBundleTotal(item), 0);
}

export function cartLineMax(cart: CartItem[], index: number): number {
  const item = cart[index];
  if (!item) return 0;
  if (item.source === "service") return Infinity;

  const otherLinesStrips = strippedQuantityInCart(
    cart.filter((_, i) => i !== index),
    item.medicineId,
    item.source
  );

  // Strip rows store `quantity` as the total strip-equivalent already, so the max
  // is simply the remaining stock in strips — no per-unit conversion needed.
  return Math.max(0, item.stockQuantity - otherLinesStrips);
}
