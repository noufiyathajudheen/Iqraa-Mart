import { useSearchParams } from "react-router"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"

export type FilterOption = {
  label: string
  value: string
}

type FilterSelectProps = {
  label: string
  paramName: string
  options: FilterOption[]
}

export function FilterSelect({ label, paramName, options }: FilterSelectProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get(paramName) ?? "all"

  function changeFilter(newValue: string | null) {
    if (!newValue) {
      return
    }
    const nextParams = new URLSearchParams(searchParams)
    if (newValue === "all") {
      nextParams.delete(paramName)
    } else {
      nextParams.set(paramName, newValue)
    }
    nextParams.delete("page")
    setSearchParams(nextParams, { preventScrollReset: true })
  }

  return (
    <Select value={value} onValueChange={changeFilter} items={options}>
      <SelectTrigger
        aria-label={label}
        className="h-11 w-full text-sm data-[size=default]:h-11 sm:w-48"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="min-h-11 text-sm md:min-h-9"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
