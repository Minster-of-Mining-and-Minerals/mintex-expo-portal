import React from 'react'
import ReactSelect from 'react-select'
import { cn } from '@/lib/utils'

export interface SelectOption {
  value: string
  label: string
  data?: {
    icon?: string
    description?: string
  }
}

interface SearchableSelectProps {
  value?: SelectOption | SelectOption[] | null
  onChange: (value: SelectOption | SelectOption[] | null) => void
  options: SelectOption[]
  isMulti?: boolean
  isSearchable?: boolean
  isClearable?: boolean
  placeholder?: string
  isDisabled?: boolean
  className?: string
  error?: boolean
  onBlur?: () => void
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  isMulti = false,
  isSearchable = true,
  isClearable = true,
  placeholder = 'Select an option...',
  isDisabled = false,
  className,
  error = false,
  onBlur,
}) => {
  const handleChange = (newValue: unknown) => {
    if (isMulti) {
      onChange(newValue as SelectOption[])
    } else {
      onChange(newValue as SelectOption | null)
    }
  }

  return (
    <div className={cn('w-full', className)}>
      <ReactSelect
        value={value}
        onChange={handleChange}
        options={options}
        isMulti={isMulti}
        isSearchable={isSearchable}
        isClearable={isClearable}
        placeholder={placeholder}
        className="react-select-container"
        classNamePrefix="react-select"
        noOptionsMessage={() => 'No options available'}
        loadingMessage={() => 'Loading...'}
        isDisabled={isDisabled}
        menuPlacement="auto"
        closeMenuOnSelect={!isMulti}
        blurInputOnSelect={true}
        menuPosition="absolute"
        onBlur={onBlur}
        styles={{
          control: (provided, state) => ({
            ...provided,
            minHeight: '36px',
            backgroundColor: 'hsl(var(--card))',
            border: state.isFocused
              ? '1px solid hsl(var(--ring))'
              : error
                ? '1px solid hsl(var(--destructive))'
                : '1px solid hsl(var(--input))',
            borderRadius: 'calc(var(--radius) - 2px)',
            boxShadow: state.isFocused
              ? '0 0 0 3px hsl(var(--ring) / 0.5)'
              : error
                ? '0 0 0 3px hsl(var(--destructive) / 0.2)'
                : 'none',
            '&:hover': {
              border: state.isFocused
                ? '1px solid hsl(var(--ring))'
                : '1px solid #94a3b8',
            },
          }),
          placeholder: (provided) => ({
            ...provided,
            color: 'hsl(var(--muted-foreground))',
          }),
          singleValue: (provided) => ({
            ...provided,
            color: 'hsl(var(--foreground))',
          }),
          input: (provided) => ({
            ...provided,
            color: 'hsl(var(--foreground))',
          }),
          option: (provided, state) => ({
            ...provided,
            backgroundColor: state.isSelected
              ? 'hsl(var(--primary))'
              : state.isFocused
                ? 'hsl(var(--accent))'
                : 'transparent',
            color: state.isSelected
              ? 'hsl(var(--primary-foreground))'
              : 'hsl(var(--foreground))',
            '&:hover': {
              backgroundColor: state.isSelected
                ? 'hsl(var(--primary))'
                : 'hsl(var(--accent))',
            },
          }),
          menu: (provided) => ({
            ...provided,
            zIndex: 99999,
            backgroundColor: 'hsl(var(--popover))',
            border: '1px solid hsl(var(--border))',
            borderRadius: 'var(--radius)',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
          }),
          multiValue: (provided) => ({
            ...provided,
            backgroundColor: 'hsl(var(--secondary))',
            borderRadius: 'calc(var(--radius) - 4px)',
          }),
          multiValueLabel: (provided) => ({
            ...provided,
            color: 'hsl(var(--secondary-foreground))',
          }),
          multiValueRemove: (provided) => ({
            ...provided,
            color: 'hsl(var(--secondary-foreground))',
            '&:hover': {
              backgroundColor: '#fee2e2',
              color: '#b91c1c',
            },
          }),
        }}
        filterOption={(option, inputValue) => {
          if (!inputValue) return true
          return (
            option.label.toLowerCase().includes(inputValue.toLowerCase()) ||
            option.value.toLowerCase().includes(inputValue.toLowerCase())
          )
        }}
        formatOptionLabel={(option, { context }) => {
          // Custom option rendering
          if (context === 'menu') {
            return (
              <div className="flex items-center space-x-2">
                {option.data?.icon && (
                  <span className="text-slate-500">{option.data.icon}</span>
                )}
                <span>{option.label}</span>
                {option.data?.description && (
                  <span className="text-xs text-slate-500 ml-auto">
                    {option.data.description}
                  </span>
                )}
              </div>
            )
          }
          return option.label
        }}
      />
    </div>
  )
}
