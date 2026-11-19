import { CreditCard, MapPin, Edit } from "lucide-react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Badge } from "~/components/ui/badge"
import { Separator } from "~/components/ui/separator"
import { Card, CardContent, CardTitle } from "~/components/ui/card"
import { Field, FieldLabel } from "~/components/ui/field"

const cartItems = [
  {
    id: 1,
    name: "Headphones",
    price: 299,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&auto=format&fit=crop",
  },
  {
    id: 2,
    name: "Watch",
    price: 145.5,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop",
  },
]

export function CheckoutTwo() {
  return (
    <div className="w-full max-w-xl">
      <div className="flex flex-col gap-8">
        {/* Cart Section */}
        <Card className="rounded-2xl shadow-none">
          <CardContent>
            <div className="mb-4 flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Cart ({cartItems.length})
              </CardTitle>
              <Button variant="ghost" size="icon">
                <Edit className="size-4" />
              </Button>
            </div>
            <div className="flex gap-6">
              {cartItems.map((item) => (
                <div key={item.id} className="flex w-24 flex-col gap-2">
                  <div className="size-24 overflow-hidden rounded-xl">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="size-full object-cover"
                    />
                  </div>
                  <span className="text-sm font-medium lg:text-base">
                    ${item.price}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Delivery Section */}
        <section>
          <div className="mb-6 flex items-center gap-2">
            <MapPin className="size-4" />
            <h3 className="text-lg font-semibold">Delivery</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 *:gap-1">
            <Field>
              <FieldLabel className="text-xs font-semibold tracking-wide uppercase">
                First Name
              </FieldLabel>
              <Input
                className="h-12 rounded-xl shadow-none"
                placeholder="John"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-semibold tracking-wide uppercase">
                Last Name
              </FieldLabel>
              <Input
                className="h-12 rounded-xl shadow-none"
                placeholder="Doe"
              />
            </Field>
            <Field className="col-span-2">
              <FieldLabel className="text-xs font-semibold tracking-wide uppercase">
                Address
              </FieldLabel>
              <Input
                className="h-12 rounded-xl shadow-none"
                placeholder="123 Main St"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-semibold tracking-wide uppercase">
                City
              </FieldLabel>
              <Input
                className="h-12 rounded-xl shadow-none"
                placeholder="New York"
              />
            </Field>
            <Field>
              <FieldLabel className="text-xs font-semibold tracking-wide uppercase">
                Postcode
              </FieldLabel>
              <Input
                className="h-12 rounded-xl shadow-none"
                placeholder="12345"
              />
            </Field>
          </div>
        </section>

        {/* Payment Section */}
        <section>
          <div className="mb-6 flex items-center gap-2">
            <CreditCard className="size-4" />
            <h3 className="text-lg font-semibold">Payment</h3>
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4 rounded-xl border border-foreground bg-muted p-4">
              <div className="flex h-8 w-12 items-center justify-center rounded border bg-background">
                <CreditCard className="size-5" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">Mastercard ending in 4242</p>
                <p className="text-xs text-muted-foreground">Expires 12/25</p>
              </div>
              <Button variant="ghost" size="icon">
                <Edit className="size-3" />
              </Button>
            </div>
            <Button variant="outline" className="shadow-none">
              + Add new payment method
            </Button>
          </div>
        </section>

        <Separator />

        {/* Confirm Section */}
        <div className="flex flex-col gap-6">
          <div className="flex w-full items-end justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">
                Total to pay
              </span>
              <span className="text-4xl font-bold">$444.50</span>
            </div>
            <Badge variant="secondary" className="font-bold">
              Free Shipping
            </Badge>
          </div>
          <Button size="lg" className="w-full">
            Confirm Payment
          </Button>
        </div>
      </div>
    </div>
  )
}
