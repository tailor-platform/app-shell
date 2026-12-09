import { createContext, useContext, useState, type ReactNode } from "react";
import {
  initialDemoDate,
  initialOrders,
  initialReorderPoints,
  isValidReorderPoint,
  updateOrder,
  type Order,
  type OrderAction,
  type ProductId,
} from "./purchasing";

const OrderContext = createContext<{
  orders: Order[];
  demoDate: string;
  setDemoDate: (date: string) => void;
  dispatch: (id: string, action: OrderAction) => void;
  dispatchMany: (ids: string[], action: OrderAction) => void;
  reorderPoints: Record<ProductId, number>;
  setReorderPoint: (id: ProductId, value: number) => void;
} | null>(null);

export function OrderProvider({ children }: { children: ReactNode }) {
  // shortcut: edits reset on reload; replace this store when a demo backend is needed.
  const [orders, setOrders] = useState(initialOrders);
  const [demoDate, setDemoDate] = useState<string>(initialDemoDate);
  const [reorderPoints, setReorderPoints] = useState(initialReorderPoints);
  const dispatchMany = (ids: string[], action: OrderAction) => {
    const targets = new Set(ids);
    setOrders((current) =>
      current.map((order) =>
        targets.has(order.id) ? updateOrder(order, action, demoDate) : order,
      ),
    );
  };
  const dispatch = (id: string, action: OrderAction) => dispatchMany([id], action);
  const setReorderPoint = (id: ProductId, value: number) => {
    if (!isValidReorderPoint(value)) return;
    setReorderPoints((current) => ({ ...current, [id]: value }));
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        demoDate,
        setDemoDate,
        dispatch,
        dispatchMany,
        reorderPoints,
        setReorderPoint,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const store = useContext(OrderContext);
  if (!store) throw new Error("useOrders must be used within OrderProvider");
  return store;
}
