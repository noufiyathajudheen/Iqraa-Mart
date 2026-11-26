import { PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "~/components/ui/button"
import { Field, FieldLabel } from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import type { ProductFieldErrors } from "~/lib/product-form"
import { buttonSizeStyle } from "~/lib/styles"
import { cn } from "~/lib/utils"
import {
  maxOptionCount,
  type OptionRow,
  type VariantRow,
} from "~/lib/variant-form"

const inputStyle = "h-11 px-3 text-base md:text-sm"

type OptionEditorProps = {
  optionRows: OptionRow[]
  fieldErrors: ProductFieldErrors
  onChange: (optionRows: OptionRow[]) => void
}

export function OptionEditor({
  optionRows,
  fieldErrors,
  onChange,
}: OptionEditorProps) {
  function updateRow(index: number, changes: Partial<OptionRow>) {
    const updatedRows = optionRows.map((row, rowIndex) => {
      if (rowIndex === index) {
        return { ...row, ...changes }
      }
      return row
    })
    onChange(updatedRows)
  }

  function removeRow(index: number) {
    onChange(optionRows.filter((row, rowIndex) => rowIndex !== index))
  }

  function addRow() {
    onChange([...optionRows, { name: "", valuesText: "" }])
  }

  return (
    <div className="flex flex-col gap-4">
      {optionRows.map((row, index) => {
        const error = fieldErrors[`option-${index}`]
        const nameId = `option-name-${index}`
        const valuesId = `option-values-${index}`
        const errorId = `option-error-${index}`

        return (
          <div
            key={index}
            className="grid gap-3 rounded-md border p-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end"
          >
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor={nameId} className="text-sm">
                Option name
              </FieldLabel>
              <Input
                id={nameId}
                name="optionName"
                value={row.name}
                onChange={(event) =>
                  updateRow(index, { name: event.target.value })
                }
                placeholder="Size"
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className={inputStyle}
              />
            </Field>
            <Field data-invalid={error ? true : undefined}>
              <FieldLabel htmlFor={valuesId} className="text-sm">
                Values
              </FieldLabel>
              <Input
                id={valuesId}
                name="optionValues"
                value={row.valuesText}
                onChange={(event) =>
                  updateRow(index, { valuesText: event.target.value })
                }
                placeholder="S, M, L"
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className={inputStyle}
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              onClick={() => removeRow(index)}
              aria-label={`Remove option ${row.name || index + 1}`}
              className="size-11 justify-self-end text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2Icon aria-hidden="true" className="size-4" />
            </Button>
            {error && (
              <p
                id={errorId}
                className="text-sm text-destructive sm:col-span-3"
              >
                {error}
              </p>
            )}
          </div>
        )
      })}

      {fieldErrors.options && (
        <p role="alert" className="text-sm text-destructive">
          {fieldErrors.options}
        </p>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={addRow}
        disabled={optionRows.length >= maxOptionCount}
        className={cn(buttonSizeStyle, "self-start")}
      >
        <PlusIcon aria-hidden="true" />
        Add option
      </Button>
      {optionRows.length >= maxOptionCount && (
        <p className="text-sm text-muted-foreground">
          You can add up to {maxOptionCount} options.
        </p>
      )}
    </div>
  )
}

type VariantTableProps = {
  variantNames: string[]
  savedRows: VariantRow[]
  fieldErrors: ProductFieldErrors
}

export function VariantTable({
  variantNames,
  savedRows,
  fieldErrors,
}: VariantTableProps) {
  const variantWord = variantNames.length === 1 ? "variant" : "variants"

  return (
    <div>
      <p className="text-sm font-medium">
        {variantNames.length} {variantWord}
      </p>
      <div className="mt-3 overflow-hidden rounded-md border">
        <div className="hidden grid-cols-[minmax(0,1fr)_8rem_7rem] gap-3 border-b bg-muted px-4 py-2 text-xs font-semibold text-muted-foreground uppercase sm:grid">
          <span>Variant</span>
          <span>Price (₹)</span>
          <span>Stock</span>
        </div>
        <ul className="divide-y">
          {variantNames.map((variantName, index) => {
            const savedRow = savedRows.find((row) => row.name === variantName)
            const priceError = fieldErrors[`variantPrice-${index}`]
            const stockError = fieldErrors[`variantStock-${index}`]
            const errorId = `variant-error-${index}`
            const hasError = priceError || stockError

            return (
              <li
                key={variantName}
                className="grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_8rem_7rem] sm:items-center"
              >
                <p className="col-span-2 text-sm font-medium wrap-break-word sm:col-span-1">
                  {variantName}
                </p>
                <input type="hidden" name="variantName" value={variantName} />
                <Input
                  name="variantPrice"
                  defaultValue={savedRow ? savedRow.price : ""}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Price"
                  aria-label={`Price for ${variantName}`}
                  aria-invalid={priceError ? true : undefined}
                  aria-describedby={hasError ? errorId : undefined}
                  className={inputStyle}
                />
                <Input
                  name="variantStock"
                  defaultValue={savedRow ? savedRow.stock : ""}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Stock"
                  aria-label={`Stock for ${variantName}`}
                  aria-invalid={stockError ? true : undefined}
                  aria-describedby={hasError ? errorId : undefined}
                  className={inputStyle}
                />
                {hasError && (
                  <p
                    id={errorId}
                    className="col-span-2 text-sm text-destructive sm:col-span-3"
                  >
                    {priceError} {stockError}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
