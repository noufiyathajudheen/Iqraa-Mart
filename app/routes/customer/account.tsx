import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  MapPinIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { useState, type ReactNode } from "react"
import { Link, useSearchParams } from "react-router"

import { AccountNav } from "~/components/shared/account-nav"
import { AddressDetails, AddressForm } from "~/components/shared/address-form"
import { PageHeader } from "~/components/shared/page-header"
import {
  ErrorState,
  LoadingState,
  SignInPrompt,
} from "~/components/shared/page-states"
import { Badge } from "~/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { Button } from "~/components/ui/button"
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
import { toast } from "~/components/ui/toast"
import { getErrorMessage, getFieldErrors } from "~/lib/api/client"
import {
  addressListQuery,
  deleteAddress,
  profileQuery,
  updateAddress,
  updateProfile,
  type ProfileInput,
} from "~/lib/api/customer"
import type { ApiAddress, ApiProfile } from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"
import { cn, formatDate } from "~/lib/utils"
import { signedIn, toAuthUser } from "~/store/auth-slice"
import { useAppDispatch, useAppSelector } from "~/store/store"

const newAddressKey = "new"
const maxAddressCount = 5

export function meta() {
  return [{ title: "My account | Iqraa Mart" }]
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

type ProfileFieldProps = {
  name: string
  label: string
  defaultValue: string
  autoComplete: string
  error: string | undefined
  type?: string
  className?: string
}

function ProfileField({
  name,
  label,
  defaultValue,
  autoComplete,
  error,
  type = "text",
  className,
}: ProfileFieldProps) {
  const inputId = `profile-${name}`
  const errorId = `${inputId}-error`

  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={inputId} className="text-sm">
        {label}
      </FieldLabel>
      <Input
        id={inputId}
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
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

function ProfileForm({ profile }: { profile: ApiProfile }) {
  const queryClient = useQueryClient()
  const dispatch = useAppDispatch()
  const [nameError, setNameError] = useState("")

  const saveMutation = useMutation({
    mutationFn: (input: ProfileInput) => updateProfile(input),
    onSuccess(savedProfile) {
      queryClient.setQueryData(["profile"], savedProfile)
      dispatch(signedIn(toAuthUser(savedProfile)))
    },
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const input: ProfileInput = {
      full_name: String(formData.get("full_name") ?? "").trim(),
      phone_number: String(formData.get("phone_number") ?? "").trim(),
    }
    if (input.full_name === "") {
      setNameError("Enter your full name.")
      return
    }
    setNameError("")
    saveMutation.mutate(input)
  }

  const fieldErrors = getFieldErrors(saveMutation.error)

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-6 flex flex-col gap-5 border-t pt-6"
    >
      {saveMutation.isSuccess && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md bg-secondary px-4 py-3 text-sm text-secondary-foreground"
        >
          <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Your details are saved.
        </p>
      )}
      {saveMutation.isError && Object.keys(fieldErrors).length === 0 && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {getErrorMessage(saveMutation.error)}
        </p>
      )}
      <FieldGroup className="grid gap-5 sm:grid-cols-2">
        <ProfileField
          name="full_name"
          label="Full name"
          defaultValue={profile.full_name}
          autoComplete="name"
          error={nameError || fieldErrors.full_name}
        />
        <ProfileField
          name="phone_number"
          label="Phone"
          type="tel"
          defaultValue={profile.phone_number ?? ""}
          autoComplete="tel"
          error={fieldErrors.phone_number}
        />
      </FieldGroup>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saveMutation.isPending}
          className={cn(buttonSizeStyle, "w-full sm:w-auto")}
        >
          {saveMutation.isPending ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  )
}

function ProfileSection() {
  const profileResult = useQuery(profileQuery)

  if (profileResult.isPending) {
    return <LoadingState label="Loading your profile" />
  }

  if (profileResult.isError) {
    return (
      <ErrorState
        title="We couldn't load your profile"
        error={profileResult.error}
        onRetry={() => profileResult.refetch()}
      />
    )
  }

  const profile = profileResult.data

  return (
    <section
      aria-labelledby="profile-heading"
      className="overflow-hidden rounded-xl border bg-card text-card-foreground"
    >
      <PanelHeader id="profile-heading" title="Personal details" />
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground sm:size-20 sm:text-2xl"
          >
            {getInitials(profile.full_name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">
              {profile.full_name}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {profile.email}
            </p>
            {profile.date_joined && (
              <p className="text-sm text-muted-foreground">
                Member since {formatDate(profile.date_joined)}
              </p>
            )}
          </div>
        </div>
        <ProfileForm profile={profile} />
      </div>
    </section>
  )
}

function DeleteAddressDialog({ address }: { address: ApiAddress }) {
  const queryClient = useQueryClient()
  const deleteMutation = useMutation({
    mutationFn: () => deleteAddress(address.id),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ["addresses"] })
      toast.add({ title: "Address deleted", type: "success" })
    },
    onError(error) {
      toast.add({ title: getErrorMessage(error), type: "error" })
    },
  })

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
            {address.address_line1}, {address.city} will be removed from your
            saved addresses.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-3">
          <DialogClose
            render={<Button variant="outline" className={buttonSizeStyle} />}
          >
            Keep address
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
            className={buttonSizeStyle}
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete address"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type AddressCardProps = {
  address: ApiAddress
  onEdit: () => void
}

function AddressCard({ address, onEdit }: AddressCardProps) {
  const queryClient = useQueryClient()
  const defaultMutation = useMutation({
    mutationFn: () =>
      updateAddress(address.id, {
        label: address.label,
        recipient_name: address.recipient_name,
        phone_number: address.phone_number,
        address_line1: address.address_line1,
        address_line2: address.address_line2,
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country,
        is_default: true,
      }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ["addresses"] })
    },
    onError(error) {
      toast.add({ title: getErrorMessage(error), type: "error" })
    },
  })

  return (
    <article className="flex h-full flex-col rounded-xl border p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        {address.label || "Address"}
        {address.is_default && (
          <Badge variant="secondary" className="font-medium">
            Default
          </Badge>
        )}
      </h3>
      <div className="mt-2">
        <AddressDetails address={address} />
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-1 border-t pt-3">
        <Button
          type="button"
          variant="ghost"
          onClick={onEdit}
          className={buttonSizeStyle}
        >
          <PencilIcon aria-hidden="true" />
          Edit
        </Button>
        {!address.is_default && (
          <Button
            type="button"
            variant="ghost"
            disabled={defaultMutation.isPending}
            onClick={() => defaultMutation.mutate()}
            className={buttonSizeStyle}
          >
            {defaultMutation.isPending ? "Saving..." : "Set as default"}
          </Button>
        )}
        <DeleteAddressDialog address={address} />
      </div>
    </article>
  )
}

function EmptyAddresses() {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-4 py-12 text-center">
      <MapPinIcon aria-hidden="true" className="size-8 text-muted-foreground" />
      <p className="mt-3 font-medium">No saved addresses yet</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Add an address to check out faster next time.
      </p>
    </div>
  )
}

function AddressSection() {
  const user = useAppSelector((state) => state.auth.user)
  const addressResult = useQuery(addressListQuery)
  const [editingKey, setEditingKey] = useState("")

  function handleSaved() {
    setEditingKey("")
    toast.add({ title: "Address saved", type: "success" })
  }

  function stopEditing() {
    setEditingKey("")
  }

  if (addressResult.isPending) {
    return <LoadingState label="Loading your addresses" />
  }

  if (addressResult.isError) {
    return (
      <ErrorState
        title="We couldn't load your addresses"
        error={addressResult.error}
        onRetry={() => addressResult.refetch()}
      />
    )
  }

  const addressList = addressResult.data
  const isAdding = editingKey === newAddressKey
  const isFull = addressList.length >= maxAddressCount

  return (
    <section
      aria-labelledby="addresses-heading"
      className="overflow-hidden rounded-xl border bg-card text-card-foreground"
    >
      <PanelHeader id="addresses-heading" title="Addresses">
        {!isAdding && !isFull && (
          <Button
            type="button"
            onClick={() => setEditingKey(newAddressKey)}
            className={buttonSizeStyle}
          >
            <PlusIcon aria-hidden="true" />
            New address
          </Button>
        )}
      </PanelHeader>

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        {isFull && (
          <p className="text-sm text-muted-foreground">
            You can save up to {maxAddressCount} addresses. Delete one to add
            another.
          </p>
        )}
        {isAdding && (
          <AddressForm
            address={null}
            defaultFullName={user ? user.fullName : ""}
            onSaved={handleSaved}
            onCancel={stopEditing}
          />
        )}

        {addressList.length === 0 && !isAdding && <EmptyAddresses />}

        {addressList.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2">
            {addressList.map((address) => {
              if (editingKey === address.id) {
                return (
                  <li key={address.id} className="sm:col-span-2">
                    <AddressForm
                      address={address}
                      defaultFullName={address.recipient_name}
                      onSaved={handleSaved}
                      onCancel={stopEditing}
                    />
                  </li>
                )
              }
              return (
                <li key={address.id}>
                  <AddressCard
                    address={address}
                    onEdit={() => setEditingKey(address.id)}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default function Account() {
  const user = useAppSelector((state) => state.auth.user)
  const [searchParams] = useSearchParams()
  const isAddressTab = searchParams.get("tab") === "addresses"

  let pageTitle = "My profile"
  if (isAddressTab) {
    pageTitle = "Address book"
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6 md:py-16">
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

      <PageHeader isLarge title={pageTitle} className="mt-4" />

      <div className="mt-8 flex flex-col gap-8 md:gap-10">
        <AccountNav activePage={isAddressTab ? "addresses" : "profile"} />
        <div className="min-w-0">
          {!user && (
            <SignInPrompt
              title="Sign in to see your account"
              description="Manage your details and saved addresses once you sign in."
            />
          )}
          {user && !isAddressTab && <ProfileSection />}
          {user && isAddressTab && <AddressSection />}
        </div>
      </div>
    </div>
  )
}
