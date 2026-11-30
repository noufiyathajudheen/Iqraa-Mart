import { useMutation, useQueryClient } from "@tanstack/react-query"
import { CircleAlertIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "~/components/ui/button"
import { Checkbox } from "~/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { getErrorMessage, getFieldErrors } from "~/lib/api/client"
import { createAddress, updateAddress } from "~/lib/api/customer"
import type {
  AddressInput,
  ApiAddress,
  ApiShippingAddress,
} from "~/lib/api/types"
import { buttonSizeStyle } from "~/lib/styles"

type FieldErrors = Record<string, string>

const requiredFieldLabels: Record<string, string> = {
  recipient_name: "full name",
  phone_number: "phone number",
  address_line1: "street address",
  city: "city",
  state: "state",
  postal_code: "postal code",
  country: "country",
}

const labelOptions = ["Home", "Work", "Other"]
const minPhoneDigits = 7

function readText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

function readAddressInput(formData: FormData) {
  const input: AddressInput = {
    label: readText(formData, "label") || "Home",
    recipient_name: readText(formData, "recipient_name"),
    phone_number: readText(formData, "phone_number"),
    address_line1: readText(formData, "address_line1"),
    address_line2: readText(formData, "address_line2"),
    city: readText(formData, "city"),
    state: readText(formData, "state"),
    postal_code: readText(formData, "postal_code"),
    country: readText(formData, "country"),
    is_default: formData.get("is_default") !== null,
  }
  return input
}

function getMissingFieldErrors(input: AddressInput) {
  const fieldErrors: FieldErrors = {}
  for (const [name, label] of Object.entries(requiredFieldLabels)) {
    const value = input[name as keyof AddressInput]
    if (value === "") {
      fieldErrors[name] = `Enter the ${label}.`
    }
  }
  const phoneDigits = input.phone_number.replace(/\D/g, "")
  if (!fieldErrors.phone_number && phoneDigits.length < minPhoneDigits) {
    fieldErrors.phone_number = `Enter a phone number with at least ${minPhoneDigits} digits.`
  }
  return fieldErrors
}

type AddressFieldProps = {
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

function AddressField({
  idPrefix,
  name,
  label,
  defaultValue,
  autoComplete,
  error,
  type = "text",
  isOptional = false,
  className,
}: AddressFieldProps) {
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

type AddressFormProps = {
  address: ApiAddress | null
  defaultFullName: string
  onSaved: (address: ApiAddress) => void
  onCancel: () => void
}

export function AddressForm({
  address,
  defaultFullName,
  onSaved,
  onCancel,
}: AddressFormProps) {
  const queryClient = useQueryClient()
  const [missingFieldErrors, setMissingFieldErrors] = useState<FieldErrors>({})
  const isNew = address === null
  const idPrefix = address ? `address-${address.id}` : "address-new"

  const saveMutation = useMutation({
    mutationFn: (input: AddressInput) => {
      if (address) {
        return updateAddress(address.id, input)
      }
      return createAddress(input)
    },
    onSuccess(savedAddress) {
      queryClient.invalidateQueries({ queryKey: ["addresses"] })
      onSaved(savedAddress)
    },
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = readAddressInput(new FormData(event.currentTarget))
    const fieldErrors = getMissingFieldErrors(input)
    setMissingFieldErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) {
      return
    }
    saveMutation.mutate(input)
  }

  const fieldErrors = {
    ...getFieldErrors(saveMutation.error),
    ...missingFieldErrors,
  }

  let submitLabel = isNew ? "Add address" : "Save address"
  if (saveMutation.isPending) {
    submitLabel = "Saving..."
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-md border bg-card p-4 text-card-foreground sm:p-5"
    >
      <h3 className="text-base font-semibold">
        {isNew ? "Add a new address" : "Edit address"}
      </h3>

      {saveMutation.isError && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {getErrorMessage(saveMutation.error)}
        </p>
      )}

      <FieldGroup className="mt-5 grid gap-5 sm:grid-cols-2">
        <fieldset className="min-w-0 sm:col-span-2">
          <legend className="mb-2 text-sm font-medium">Save as</legend>
          <div className="flex flex-wrap gap-4">
            {labelOptions.map((option) => (
              <label
                key={option}
                className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="radio"
                  name="label"
                  value={option}
                  defaultChecked={(address ? address.label : "Home") === option}
                  className="size-4 accent-primary"
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <AddressField
          idPrefix={idPrefix}
          name="recipient_name"
          label="Full name"
          defaultValue={address ? address.recipient_name : defaultFullName}
          autoComplete="name"
          error={fieldErrors.recipient_name}
        />
        <AddressField
          idPrefix={idPrefix}
          name="phone_number"
          label="Phone"
          type="tel"
          defaultValue={address ? address.phone_number : ""}
          autoComplete="tel"
          error={fieldErrors.phone_number}
        />
        <AddressField
          idPrefix={idPrefix}
          name="address_line1"
          label="Street address"
          defaultValue={address ? address.address_line1 : ""}
          autoComplete="address-line1"
          error={fieldErrors.address_line1}
          className="sm:col-span-2"
        />
        <AddressField
          idPrefix={idPrefix}
          name="address_line2"
          label="Area, landmark, etc."
          defaultValue={address ? address.address_line2 : ""}
          autoComplete="address-line2"
          error={fieldErrors.address_line2}
          isOptional
          className="sm:col-span-2"
        />
        <AddressField
          idPrefix={idPrefix}
          name="city"
          label="City"
          defaultValue={address ? address.city : ""}
          autoComplete="address-level2"
          error={fieldErrors.city}
        />
        <AddressField
          idPrefix={idPrefix}
          name="state"
          label="State"
          defaultValue={address ? address.state : ""}
          autoComplete="address-level1"
          error={fieldErrors.state}
        />
        <AddressField
          idPrefix={idPrefix}
          name="postal_code"
          label="PIN code"
          defaultValue={address ? address.postal_code : ""}
          autoComplete="postal-code"
          error={fieldErrors.postal_code}
        />
        <AddressField
          idPrefix={idPrefix}
          name="country"
          label="Country"
          defaultValue={address ? address.country : "India"}
          autoComplete="country-name"
          error={fieldErrors.country}
        />
        <Field orientation="horizontal" className="items-center sm:col-span-2">
          <Checkbox
            id={`${idPrefix}-is_default`}
            name="is_default"
            defaultChecked={address ? address.is_default : false}
          />
          <FieldLabel
            htmlFor={`${idPrefix}-is_default`}
            className="text-sm font-normal"
          >
            Make this my default address
          </FieldLabel>
        </Field>
      </FieldGroup>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          className={buttonSizeStyle}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={saveMutation.isPending}
          className={buttonSizeStyle}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

type AddressDetailsProps = {
  address: ApiAddress | ApiShippingAddress
}

export function AddressDetails({ address }: AddressDetailsProps) {
  const name =
    "recipient_name" in address ? address.recipient_name : address.full_name

  return (
    <div className="text-sm text-muted-foreground">
      <p className="text-foreground">{name}</p>
      <p>
        {address.address_line1}
        {address.address_line2 && `, ${address.address_line2}`}
      </p>
      <p>
        {address.city}, {address.state} {address.postal_code}
      </p>
      <p>{address.country}</p>
      <p>{address.phone_number}</p>
    </div>
  )
}
