import {
  CircleAlertIcon,
  CircleCheckIcon,
  MapPinIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import type { ReactNode } from "react"
import { data, Form, Link, redirect, useNavigation } from "react-router"

import { AccountNav, type AccountPage } from "~/components/shared/account-nav"
import { Badge } from "~/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { buttonVariants, Button } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { customerList } from "~/lib/mock-data/customers"
import {
  commitShopperSession,
  getSavedAddresses,
  getShopperSession,
  requireDemoRole,
} from "~/lib/session.server"
import { buttonSizeStyle } from "~/lib/styles"
import type { Address, ProfileDetails } from "~/lib/types"
import { cn, formatDate } from "~/lib/utils"
import type { Route } from "./+types/account"
import { PageHeader } from "~/components/shared/page-header"

type FieldErrors = Record<string, string>

type AddressValues = {
  label: string
  fullName: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
}

type ActionResult = {
  editing: string
  error: string | null
  fieldErrors: FieldErrors
  profileValues: ProfileDetails | null
  addressValues: AddressValues | null
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const postalCodePattern = /^[A-Za-z0-9 -]{3,10}$/
const maxAddressCount = 5
const newAddressKey = "new-address"
const addressBookUrl = "/account?tab=addresses"

const savedMessageByKey: Record<string, string> = {
  registered: "Welcome to Iqraa Mart! Your account is ready.",
  profile: "Your profile has been updated.",
  "address-added": "Address added.",
  "address-updated": "Address updated.",
  "address-deleted": "Address deleted.",
  "address-default": "Default address updated.",
}

const emptyResult: ActionResult = {
  editing: "",
  error: null,
  fieldErrors: {},
  profileValues: null,
  addressValues: null,
}

function findCustomer(customerId: string) {
  const customer = customerList.find((customer) => customer.id === customerId)
  if (!customer) {
    throw data("Customer not found", { status: 404 })
  }
  return customer
}

export async function loader({ request }: Route.LoaderArgs) {
  const demoUser = await requireDemoRole(request, "customer")
  const customer = findCustomer(demoUser.id)
  const session = await getShopperSession(request)

  const savedDetails = session.get("profileDetails")
  let profile: ProfileDetails = {
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
  }
  if (savedDetails) {
    profile = savedDetails
  }

  const url = new URL(request.url)
  const tabParam = url.searchParams.get("tab")
  let tab: AccountPage = "profile"
  if (tabParam === "addresses") {
    tab = "addresses"
  }

  return {
    tab,
    profile,
    joinedOn: customer.joinedOn,
    addressList: getSavedAddresses(session, customer.id),
    editing: url.searchParams.get("edit") ?? "",
    savedKey: url.searchParams.get("saved") ?? "",
  }
}

export function meta() {
  return [{ title: "My account | Iqraa Mart" }]
}

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function readProfile(formData: FormData) {
  const profile: ProfileDetails = {
    name: readText(formData, "name"),
    email: readText(formData, "email").toLowerCase(),
    phone: readText(formData, "phone"),
  }
  return profile
}

function readAddressValues(formData: FormData) {
  const values: AddressValues = {
    label: readText(formData, "label"),
    fullName: readText(formData, "fullName"),
    phone: readText(formData, "phone"),
    line1: readText(formData, "line1"),
    line2: readText(formData, "line2"),
    city: readText(formData, "city"),
    state: readText(formData, "state"),
    postalCode: readText(formData, "postalCode"),
    country: readText(formData, "country"),
  }
  return values
}

function getPhoneError(phone: string) {
  const phoneDigits = phone.replace(/\D/g, "")
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return "Enter a phone number with 7 to 15 digits."
  }
  if (/[^\d\s()+-]/.test(phone)) {
    return "Use only digits, spaces, brackets, + and -."
  }
  return null
}

function getProfileErrors(profile: ProfileDetails, customerId: string) {
  const fieldErrors: FieldErrors = {}

  if (profile.name.length < 2) {
    fieldErrors.name = "Enter your full name, at least 2 characters."
  } else if (profile.name.length > 60) {
    fieldErrors.name = "Keep your name under 60 characters."
  }

  const otherCustomerWithEmail = customerList.find(
    (customer) => customer.email === profile.email && customer.id !== customerId
  )
  if (!emailPattern.test(profile.email)) {
    fieldErrors.email = "Enter a valid email, like name@example.com."
  } else if (otherCustomerWithEmail) {
    fieldErrors.email = "This email is already used by another account."
  }

  const phoneError = getPhoneError(profile.phone)
  if (phoneError) {
    fieldErrors.phone = phoneError
  }

  return fieldErrors
}

function getAddressErrors(values: AddressValues) {
  const fieldErrors: FieldErrors = {}

  if (values.label === "") {
    fieldErrors.label = "Enter a label, like Home or Work."
  } else if (values.label.length > 30) {
    fieldErrors.label = "Keep the label under 30 characters."
  }
  if (values.fullName.length < 2) {
    fieldErrors.fullName = "Enter the name of the person receiving orders."
  }
  const phoneError = getPhoneError(values.phone)
  if (phoneError) {
    fieldErrors.phone = phoneError
  }
  if (values.line1 === "") {
    fieldErrors.line1 = "Enter a street address."
  } else if (values.line1.length > 100) {
    fieldErrors.line1 = "Keep the street address under 100 characters."
  }
  if (values.line2.length > 100) {
    fieldErrors.line2 = "Keep this line under 100 characters."
  }
  if (values.city === "") {
    fieldErrors.city = "Enter a city."
  }
  if (values.state === "") {
    fieldErrors.state = "Enter a state."
  }
  if (!postalCodePattern.test(values.postalCode)) {
    fieldErrors.postalCode = "Enter a valid postal code, 3 to 10 characters."
  }
  if (values.country === "") {
    fieldErrors.country = "Enter a country."
  }

  return fieldErrors
}

function actionError(result: ActionResult) {
  return data(result, { status: 400 })
}

export async function action({ request }: Route.ActionArgs) {
  const demoUser = await requireDemoRole(request, "customer")
  const session = await getShopperSession(request)
  const formData = await request.formData()
  const intent = readText(formData, "intent")
  const addressList = getSavedAddresses(session, demoUser.id)
  const addressId = readText(formData, "addressId")

  async function saveAndRedirect(savedKey: string) {
    let nextUrl = `/account?saved=${savedKey}`
    if (savedKey.startsWith("address-")) {
      nextUrl = `${addressBookUrl}&saved=${savedKey}`
    }
    return redirect(nextUrl, {
      headers: { "Set-Cookie": await commitShopperSession(session) },
    })
  }

  if (intent === "save-profile") {
    const profile = readProfile(formData)
    const fieldErrors = getProfileErrors(profile, demoUser.id)
    if (Object.keys(fieldErrors).length > 0) {
      return actionError({
        ...emptyResult,
        editing: "profile",
        fieldErrors,
        profileValues: profile,
      })
    }
    session.set("profileDetails", profile)
    return saveAndRedirect("profile")
  }

  if (intent === "save-address") {
    const values = readAddressValues(formData)
    const fieldErrors = getAddressErrors(values)
    if (Object.keys(fieldErrors).length > 0) {
      return actionError({
        ...emptyResult,
        editing: addressId,
        fieldErrors,
        addressValues: values,
      })
    }

    if (addressId === newAddressKey) {
      if (addressList.length >= maxAddressCount) {
        return actionError({
          ...emptyResult,
          error: `You can save up to ${maxAddressCount} addresses. Delete one to add another.`,
        })
      }
      const newAddress: Address = {
        ...values,
        id: crypto.randomUUID(),
        customerId: demoUser.id,
        isDefault: addressList.length === 0,
      }
      session.set("savedAddresses", [...addressList, newAddress])
      return saveAndRedirect("address-added")
    }

    const existingAddress = addressList.find(
      (address) => address.id === addressId
    )
    if (!existingAddress) {
      return actionError({
        ...emptyResult,
        error: "This address no longer exists.",
      })
    }
    const updatedList = addressList.map((address) => {
      if (address.id === addressId) {
        return { ...address, ...values }
      }
      return address
    })
    session.set("savedAddresses", updatedList)
    return saveAndRedirect("address-updated")
  }

  if (intent === "delete-address") {
    const addressToDelete = addressList.find(
      (address) => address.id === addressId
    )
    if (!addressToDelete) {
      return actionError({
        ...emptyResult,
        error: "This address no longer exists.",
      })
    }
    const remainingList = addressList.filter(
      (address) => address.id !== addressId
    )
    if (addressToDelete.isDefault && remainingList.length > 0) {
      remainingList[0] = { ...remainingList[0], isDefault: true }
    }
    session.set("savedAddresses", remainingList)
    return saveAndRedirect("address-deleted")
  }

  if (intent === "make-default-address") {
    const newDefault = addressList.find((address) => address.id === addressId)
    if (!newDefault) {
      return actionError({
        ...emptyResult,
        error: "This address no longer exists.",
      })
    }
    const updatedList = addressList.map((address) => {
      return { ...address, isDefault: address.id === addressId }
    })
    session.set("savedAddresses", updatedList)
    return saveAndRedirect("address-default")
  }

  return actionError({ ...emptyResult, error: "Something went wrong." })
}

function StatusMessage({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
    >
      <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
      {message}
    </p>
  )
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
    >
      <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
      {message}
    </p>
  )
}

function isSubmittingForm(
  formData: FormData | undefined,
  intent: string,
  addressId: string
) {
  if (!formData) {
    return false
  }
  return (
    formData.get("intent") === intent &&
    String(formData.get("addressId") ?? "") === addressId
  )
}

function getInitials(name: string) {
  const wordList = name.split(" ").filter((word) => word !== "")
  const letterList = wordList.slice(0, 2).map((word) => word[0].toUpperCase())
  return letterList.join("")
}

type PanelHeaderProps = {
  id: string
  title: string
  children?: ReactNode
}

function PanelHeader({ id, title, children }: PanelHeaderProps) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-5 py-3 sm:px-6">
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      {children}
    </div>
  )
}

type FormFieldProps = {
  idPrefix: string
  name: string
  label: string
  defaultValue: string
  autoComplete: string
  error: string | undefined
  type?: string
  isOptional?: boolean
  className?: string
}

function FormField({
  idPrefix,
  name,
  label,
  defaultValue,
  autoComplete,
  error,
  type = "text",
  isOptional = false,
  className,
}: FormFieldProps) {
  const inputId = `${idPrefix}-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
        {isOptional && (
          <span className="font-normal text-muted-foreground">(optional)</span>
        )}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        required={!isOptional}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-11 px-3 text-base md:text-sm"
      />
      <FieldError id={errorId} className="text-sm">
        {error}
      </FieldError>
    </Field>
  )
}

type FormButtonsProps = {
  submitLabel: string
  isSubmitting: boolean
}

function FormButtons({ submitLabel, isSubmitting }: FormButtonsProps) {
  return (
    <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
      <Link
        to={addressBookUrl}
        preventScrollReset
        className={cn(buttonVariants({ variant: "ghost" }), buttonSizeStyle)}
      >
        Cancel
      </Link>
      <Button type="submit" disabled={isSubmitting} className={buttonSizeStyle}>
        {isSubmitting ? "Saving..." : submitLabel}
      </Button>
    </div>
  )
}

type ProfileSectionProps = {
  savedProfile: ProfileDetails
  formValues: ProfileDetails
  joinedOn: string
  fieldErrors: FieldErrors
  savedMessage: string | null
}

function ProfileSection({
  savedProfile,
  formValues,
  joinedOn,
  fieldErrors,
  savedMessage,
}: ProfileSectionProps) {
  const navigation = useNavigation()
  const isSubmitting = isSubmittingForm(navigation.formData, "save-profile", "")

  return (
    <section
      aria-labelledby="profile-heading"
      className="overflow-hidden rounded-md border bg-card text-card-foreground"
    >
      <PanelHeader id="profile-heading" title="Personal details" />
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground sm:size-20 sm:text-2xl"
          >
            {getInitials(savedProfile.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">
              {savedProfile.name}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {savedProfile.email}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Member since {formatDate(joinedOn)}
            </p>
          </div>
        </div>

        {savedMessage && (
          <div className="mt-5">
            <StatusMessage message={savedMessage} />
          </div>
        )}

        <Form
          method="post"
          noValidate
          preventScrollReset
          className="mt-6 border-t pt-6"
        >
          <input type="hidden" name="intent" value="save-profile" />
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <FormField
              idPrefix="profile"
              name="name"
              label="Full name"
              defaultValue={formValues.name}
              autoComplete="name"
              error={fieldErrors.name}
              className="sm:col-span-2"
            />
            <FormField
              idPrefix="profile"
              name="email"
              label="Email"
              type="email"
              defaultValue={formValues.email}
              autoComplete="email"
              error={fieldErrors.email}
            />
            <FormField
              idPrefix="profile"
              name="phone"
              label="Phone"
              type="tel"
              defaultValue={formValues.phone}
              autoComplete="tel"
              error={fieldErrors.phone}
            />
          </FieldGroup>
          <div className="mt-6 flex justify-end">
            <Button
              type="submit"
              disabled={isSubmitting}
              className={cn(buttonSizeStyle, "w-full sm:w-auto")}
            >
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </Form>
      </div>
    </section>
  )
}

type AddressFormProps = {
  addressKey: string
  values: AddressValues
  fieldErrors: FieldErrors
}

function AddressForm({ addressKey, values, fieldErrors }: AddressFormProps) {
  const navigation = useNavigation()
  const isSubmitting = isSubmittingForm(
    navigation.formData,
    "save-address",
    addressKey
  )
  const isNew = addressKey === newAddressKey
  const idPrefix = `address-${addressKey}`

  return (
    <Form
      method="post"
      noValidate
      preventScrollReset
      className="rounded-md border p-4 sm:p-5"
    >
      <input type="hidden" name="intent" value="save-address" />
      <input type="hidden" name="addressId" value={addressKey} />
      <h3 className="text-base font-semibold">
        {isNew ? "Add a new address" : "Edit address"}
      </h3>
      <FieldGroup className="mt-5 grid gap-5 sm:grid-cols-2">
        <FormField
          idPrefix={idPrefix}
          name="label"
          label="Label"
          defaultValue={values.label}
          autoComplete="off"
          error={fieldErrors.label}
          className="sm:col-span-2"
        />
        <FormField
          idPrefix={idPrefix}
          name="fullName"
          label="Full name"
          defaultValue={values.fullName}
          autoComplete="name"
          error={fieldErrors.fullName}
        />
        <FormField
          idPrefix={idPrefix}
          name="phone"
          label="Phone"
          type="tel"
          defaultValue={values.phone}
          autoComplete="tel"
          error={fieldErrors.phone}
        />
        <FormField
          idPrefix={idPrefix}
          name="line1"
          label="Street address"
          defaultValue={values.line1}
          autoComplete="address-line1"
          error={fieldErrors.line1}
          className="sm:col-span-2"
        />
        <FormField
          idPrefix={idPrefix}
          name="line2"
          label="Apartment, suite, etc."
          defaultValue={values.line2}
          autoComplete="address-line2"
          error={fieldErrors.line2}
          isOptional
          className="sm:col-span-2"
        />
        <FormField
          idPrefix={idPrefix}
          name="city"
          label="City"
          defaultValue={values.city}
          autoComplete="address-level2"
          error={fieldErrors.city}
        />
        <FormField
          idPrefix={idPrefix}
          name="state"
          label="State"
          defaultValue={values.state}
          autoComplete="address-level1"
          error={fieldErrors.state}
        />
        <FormField
          idPrefix={idPrefix}
          name="postalCode"
          label="Postal code"
          defaultValue={values.postalCode}
          autoComplete="postal-code"
          error={fieldErrors.postalCode}
        />
        <FormField
          idPrefix={idPrefix}
          name="country"
          label="Country"
          defaultValue={values.country}
          autoComplete="country-name"
          error={fieldErrors.country}
        />
      </FieldGroup>
      <FormButtons
        submitLabel={isNew ? "Add address" : "Save address"}
        isSubmitting={isSubmitting}
      />
    </Form>
  )
}

function DeleteAddressDialog({ address }: { address: Address }) {
  const navigation = useNavigation()
  const isDeleting = isSubmittingForm(
    navigation.formData,
    "delete-address",
    address.id
  )

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            className={cn(buttonSizeStyle, "text-destructive")}
          />
        }
      >
        <Trash2Icon aria-hidden="true" />
        Delete
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Delete this address?
          </DialogTitle>
          <DialogDescription className="text-sm">
            {address.label} at {address.line1} will be removed from your saved
            addresses.
            {address.isDefault &&
              " Another saved address will become your default."}
          </DialogDescription>
        </DialogHeader>
        <Form method="post" preventScrollReset>
          <input type="hidden" name="intent" value="delete-address" />
          <input type="hidden" name="addressId" value={address.id} />
          <DialogFooter className="gap-3">
            <DialogClose
              render={<Button variant="outline" className={buttonSizeStyle} />}
            >
              Keep address
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={isDeleting}
              className={buttonSizeStyle}
            >
              {isDeleting ? "Deleting..." : "Delete address"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function AddressCard({ address }: { address: Address }) {
  const navigation = useNavigation()
  const isMakingDefault = isSubmittingForm(
    navigation.formData,
    "make-default-address",
    address.id
  )

  return (
    <article className="flex h-full flex-col rounded-md border p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        {address.label}
        {address.isDefault && (
          <Badge variant="secondary" className="font-medium">
            Default
          </Badge>
        )}
      </h3>
      <div className="mt-2 text-sm text-muted-foreground">
        <p className="text-foreground">{address.fullName}</p>
        <p>
          {address.line1}
          {address.line2 && `, ${address.line2}`}
        </p>
        <p>
          {address.city}, {address.state} {address.postalCode}
        </p>
        <p>{address.country}</p>
        <p>{address.phone}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-1 border-t pt-3">
        <Link
          to={`${addressBookUrl}&edit=${address.id}`}
          preventScrollReset
          aria-label={`Edit ${address.label} address`}
          className={cn(buttonVariants({ variant: "ghost" }), buttonSizeStyle)}
        >
          <PencilIcon aria-hidden="true" />
          Edit
        </Link>
        {!address.isDefault && (
          <Form method="post" preventScrollReset>
            <input type="hidden" name="intent" value="make-default-address" />
            <input type="hidden" name="addressId" value={address.id} />
            <Button
              type="submit"
              variant="ghost"
              disabled={isMakingDefault}
              className={buttonSizeStyle}
            >
              {isMakingDefault ? "Saving..." : "Set as default"}
            </Button>
          </Form>
        )}
        <DeleteAddressDialog address={address} />
      </div>
    </article>
  )
}

function EmptyAddresses() {
  return (
    <div className="flex flex-col items-center border border-dashed px-4 py-12 text-center">
      <MapPinIcon aria-hidden="true" className="size-8 text-muted-foreground" />
      <p className="mt-3 font-medium">No saved addresses yet</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Add an address to check out faster next time.
      </p>
    </div>
  )
}

type AddressSectionProps = {
  addressList: Address[]
  profile: ProfileDetails
  editing: string
  savedKey: string
  actionResult: ActionResult | undefined
}

function AddressSection({
  addressList,
  profile,
  editing,
  savedKey,
  actionResult,
}: AddressSectionProps) {
  const isAdding = editing === newAddressKey
  const canAddMore = addressList.length < maxAddressCount

  let fieldErrors: FieldErrors = {}
  let submittedValues: AddressValues | null = null
  if (actionResult && actionResult.editing === editing) {
    fieldErrors = actionResult.fieldErrors
    submittedValues = actionResult.addressValues
  }

  let errorMessage: string | null = null
  if (actionResult && actionResult.error) {
    errorMessage = actionResult.error
  }

  let savedMessage: string | null = null
  if (savedKey.startsWith("address-") && editing === "") {
    savedMessage = savedMessageByKey[savedKey] ?? null
  }

  const newAddressValues: AddressValues = submittedValues ?? {
    label: "",
    fullName: profile.name,
    phone: profile.phone,
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  }

  return (
    <section
      aria-labelledby="addresses-heading"
      className="overflow-hidden rounded-md border bg-card text-card-foreground"
    >
      <PanelHeader id="addresses-heading" title="Addresses">
        {!isAdding && canAddMore && (
          <Link
            to={`${addressBookUrl}&edit=${newAddressKey}`}
            preventScrollReset
            className={cn(buttonVariants(), buttonSizeStyle)}
          >
            <PlusIcon aria-hidden="true" />
            New address
          </Link>
        )}
      </PanelHeader>

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <p className="text-sm text-muted-foreground">
          {addressList.length} of {maxAddressCount} addresses saved
        </p>
        {savedMessage && <StatusMessage message={savedMessage} />}
        {errorMessage && <ErrorMessage message={errorMessage} />}
        {!canAddMore && !isAdding && (
          <p className="text-sm text-muted-foreground">
            You've reached the limit of {maxAddressCount} addresses. Delete one
            to add another.
          </p>
        )}

        {isAdding && (
          <AddressForm
            addressKey={newAddressKey}
            values={newAddressValues}
            fieldErrors={fieldErrors}
          />
        )}

        {addressList.length === 0 && !isAdding && <EmptyAddresses />}

        {addressList.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2">
            {addressList.map((address) => {
              if (editing === address.id) {
                return (
                  <li key={address.id} className="sm:col-span-2">
                    <AddressForm
                      addressKey={address.id}
                      values={submittedValues ?? address}
                      fieldErrors={fieldErrors}
                    />
                  </li>
                )
              }
              return (
                <li key={address.id}>
                  <AddressCard address={address} />
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default function Account({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  let editing = loaderData.editing
  if (actionData && actionData.editing !== "") {
    editing = actionData.editing
  }

  let profileErrors: FieldErrors = {}
  let profileValues = loaderData.profile
  if (actionData && actionData.profileValues) {
    profileErrors = actionData.fieldErrors
    profileValues = actionData.profileValues
  }

  let pageTitle = "My profile"
  if (loaderData.tab === "addresses") {
    pageTitle = "Address book"
  }

  let profileSavedMessage: string | null = null
  if (
    loaderData.savedKey === "profile" ||
    loaderData.savedKey === "registered"
  ) {
    profileSavedMessage = savedMessageByKey[loaderData.savedKey]
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:py-10">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/account" />}>
              My account
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{pageTitle}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageHeader title={pageTitle} className="mt-4" />

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[15rem_1fr]">
        <AccountNav activePage={loaderData.tab} />
        <div className="min-w-0">
          {loaderData.tab === "profile" && (
            <ProfileSection
              savedProfile={loaderData.profile}
              formValues={profileValues}
              joinedOn={loaderData.joinedOn}
              fieldErrors={profileErrors}
              savedMessage={profileSavedMessage}
            />
          )}
          {loaderData.tab === "addresses" && (
            <AddressSection
              addressList={loaderData.addressList}
              profile={loaderData.profile}
              editing={editing}
              savedKey={loaderData.savedKey}
              actionResult={actionData}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export function ErrorBoundary() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn't load your profile
      </h1>
      <p className="mt-2 text-muted-foreground">
        Please refresh the page or try again in a moment.
      </p>
      <Link to="/" className={cn(buttonVariants(), buttonSizeStyle, "mt-6")}>
        Back to home
      </Link>
    </div>
  )
}
