import { getPaymentMethodName } from "~/lib/cart"
import { addressList } from "~/lib/mock-data/customers"
import { orderList } from "~/lib/mock-data/orders"
import { findProductById } from "~/lib/mock-data/products"
import type {
  DemoOrder,
  DemoPaymentStatus,
  OrderItem,
  PaymentStatus,
} from "~/lib/types"
import { getVariantPrice } from "~/lib/variants"

function toPaymentStatus(demoPaymentStatus: DemoPaymentStatus) {
  let paymentStatus: PaymentStatus = "pending"
  if (demoPaymentStatus === "paid") {
    paymentStatus = "paid"
  } else if (demoPaymentStatus === "failed") {
    paymentStatus = "failed"
  }
  return paymentStatus
}

function toOrderItems(demoOrder: DemoOrder) {
  const orderItems: OrderItem[] = []
  for (const item of demoOrder.items) {
    const product = findProductById(item.productId)
    if (!product) {
      continue
    }
    const variant = item.variant ?? ""
    let productName = product.name
    if (variant !== "") {
      productName = `${product.name} (${variant})`
    }
    orderItems.push({
      productId: product.id,
      productName,
      vendorId: product.vendorId,
      price: getVariantPrice(product, variant),
      quantity: item.quantity,
    })
  }
  return orderItems
}

export function saveDemoOrder(demoOrder: DemoOrder, customerId: string) {
  const addressId = `addr-${demoOrder.id}`
  addressList.push({
    id: addressId,
    customerId,
    label: "Checkout",
    ...demoOrder.address,
    isDefault: false,
  })

  const placedOn = demoOrder.placedOn.slice(0, 10)
  orderList.push({
    id: demoOrder.id,
    customerId,
    addressId,
    placedOn,
    status: "pending",
    paymentStatus: toPaymentStatus(demoOrder.paymentStatus),
    paymentMethod: getPaymentMethodName(demoOrder.paymentMethod),
    items: toOrderItems(demoOrder),
    subtotal: demoOrder.subtotal,
    shippingFee: demoOrder.deliveryFee,
    discount: demoOrder.discount,
    total: demoOrder.total,
    couponCode: demoOrder.couponCode,
    courier: null,
    trackingNumber: null,
    trackingSteps: [
      {
        label: "Order placed",
        description: "We received your order.",
        completedOn: placedOn,
      },
      {
        label: "Confirmed",
        description: "The seller confirmed your items.",
        completedOn: null,
      },
      {
        label: "Shipped",
        description: "Your package is on its way.",
        completedOn: null,
      },
      {
        label: "Out for delivery",
        description: "The courier is delivering your package today.",
        completedOn: null,
      },
      {
        label: "Delivered",
        description: "Your package was delivered.",
        completedOn: null,
      },
    ],
  })
}

export function updateOrderPayment(
  orderId: string,
  demoPaymentStatus: DemoPaymentStatus
) {
  const order = orderList.find((item) => item.id === orderId)
  if (order) {
    order.paymentStatus = toPaymentStatus(demoPaymentStatus)
  }
}
