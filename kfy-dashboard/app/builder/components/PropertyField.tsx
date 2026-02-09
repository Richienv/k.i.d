'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import {
  ArrowLeftRight,
  ArrowUpDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  StretchHorizontal,
  Link2,
  Link2Off,
  Minus,
  Plus,
} from 'lucide-react'
import type { PropertyDef, SpacingValue } from '@/lib/page-builder/layer-types'

// --- Main dispatcher ---

interface PropertyFieldProps {
  definition: PropertyDef
  value: any
  onChange: (value: any) => void
  computedValue?: string
}

export function PropertyField({ definition, value, onChange, computedValue }: PropertyFieldProps) {
  const currentValue = value ?? definition.default

  switch (definition.type) {
    case 'toggle':
      return <ToggleField options={definition.options || []} value={currentValue} onChange={onChange} />
    case 'number':
      return (
        <NumberField
          value={currentValue}
          unit={definition.unit}
          min={definition.min}
          max={definition.max}
          onChange={onChange}
        />
      )
    case 'number-with-slider':
      return (
        <SliderField
          value={currentValue}
          min={definition.min ?? 0}
          max={definition.max ?? 100}
          unit={definition.unit}
          onChange={onChange}
        />
      )
    case 'text':
      return <TextField value={currentValue} onChange={onChange} />
    case 'textarea':
      return <TextareaField value={currentValue} onChange={onChange} />
    case 'color':
      return <ColorField value={currentValue} onChange={onChange} />
    case 'select':
      return <SelectField options={definition.options || []} value={currentValue} onChange={onChange} />
    case 'spacing':
      return <SpacingField value={currentValue} onChange={onChange} />
    case 'dimension':
      return <DimensionField value={currentValue} options={definition.options || ['px', '%', 'auto']} onChange={onChange} computedValue={computedValue} />
    case 'direction-picker':
      return <DirectionField value={currentValue} onChange={onChange} />
    case 'align-picker':
      return <AlignField options={definition.options || []} value={currentValue} onChange={onChange} />
    case 'font-picker':
      return <FontPickerField value={currentValue} onChange={onChange} />
    case 'image-upload':
      return <TextField value={currentValue} onChange={onChange} />
    default:
      return <TextField value={currentValue} onChange={onChange} />
  }
}

// --- Toggle Field (Stack / Grid) ---

function ToggleField({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (val: string) => void
}) {
  return (
    <div className="flex rounded-md bg-[#1a1a1a] p-0.5">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={cn(
            'flex-1 px-3 py-1 text-[11px] font-medium rounded transition-all duration-150',
            value === opt
              ? 'bg-[#3b82f6] text-white shadow-sm'
              : 'text-[#6e6e6e] hover:text-[#a0a0a0]'
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

// --- Number Field ---

function NumberField({
  value,
  unit,
  min,
  max,
  onChange,
}: {
  value: number
  unit?: string
  min?: number
  max?: number
  onChange: (val: number) => void
}) {
  const safeValue = value ?? 0
  const step = (e: React.MouseEvent, delta: number) => {
    e.preventDefault()
    const next = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, safeValue + delta))
    onChange(next)
  }

  return (
    <div className="flex items-center gap-1">
      <div className="flex-1 flex items-center bg-[#1a1a1a] rounded-md overflow-hidden">
        <input
          type="number"
          value={safeValue}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 w-full px-2 py-1 bg-transparent text-[11px] text-[#e6e6e6] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {unit && <span className="text-[10px] text-[#4a4a4a] pr-2">{unit}</span>}
      </div>
      <div className="flex flex-col gap-px">
        <button
          onClick={(e) => step(e, 1)}
          className="p-0.5 rounded bg-[#1a1a1a] hover:bg-[#252525] transition-colors"
        >
          <Plus size={8} className="text-[#6e6e6e]" />
        </button>
        <button
          onClick={(e) => step(e, -1)}
          className="p-0.5 rounded bg-[#1a1a1a] hover:bg-[#252525] transition-colors"
        >
          <Minus size={8} className="text-[#6e6e6e]" />
        </button>
      </div>
    </div>
  )
}

// --- Slider Field ---

function SliderField({
  value,
  min,
  max,
  unit,
  onChange,
}: {
  value: number
  min: number
  max: number
  unit?: string
  onChange: (val: number) => void
}) {
  const safeValue = value ?? min ?? 0
  return (
    <div className="flex items-center gap-2">
      <input
        type="range"
        min={min}
        max={max}
        value={safeValue}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 h-1 appearance-none bg-[#2a2a2a] rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[#3b82f6] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer"
      />
      <span className="text-[10px] text-[#6e6e6e] min-w-[32px] text-right">
        {safeValue}{unit || ''}
      </span>
    </div>
  )
}

// --- Text Field ---

function TextField({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  return (
    <input
      type="text"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2 py-1 bg-[#1a1a1a] border-0 rounded-md text-[11px] text-[#e6e6e6] placeholder:text-[#4a4a4a] focus:outline-none focus:bg-[#222] transition-colors"
    />
  )
}

// --- Textarea Field ---

function TextareaField({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  return (
    <textarea
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      rows={3}
      className="w-full px-2 py-1.5 bg-[#1a1a1a] border-0 rounded-md text-[11px] text-[#e6e6e6] placeholder:text-[#4a4a4a] focus:outline-none focus:bg-[#222] transition-colors resize-none"
    />
  )
}

// --- Color Field ---

function ColorField({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <input
          type="color"
          value={value === 'transparent' ? '#000000' : (value ?? '#000000')}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-none"
        />
      </div>
      <input
        type="text"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 px-2 py-1 bg-[#1a1a1a] border-0 rounded-md text-[11px] text-[#e6e6e6] font-mono focus:outline-none focus:bg-[#222] transition-colors"
      />
    </div>
  )
}

// --- Select Field ---

function SelectField({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (val: string) => void
}) {
  const safeValue = value ?? options[0] ?? ''
  return (
    <select
      value={safeValue}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2 py-1 bg-[#1a1a1a] border-0 rounded-md text-[11px] text-[#e6e6e6] focus:outline-none focus:bg-[#222] transition-colors cursor-pointer"
    >
      {options.map((opt) => (
        <option key={opt} value={opt} className="bg-[#0d0d0d]">
          {opt}
        </option>
      ))}
    </select>
  )
}

// --- Spacing Field (T-R-B-L) ---

function SpacingField({
  value,
  onChange,
}: {
  value: SpacingValue
  onChange: (val: SpacingValue) => void
}) {
  const [linked, setLinked] = useState(false)
  const v = value || { top: 0, right: 0, bottom: 0, left: 0 }

  const handleChange = (side: keyof SpacingValue, num: number) => {
    if (linked) {
      onChange({ top: num, right: num, bottom: num, left: num })
    } else {
      onChange({ ...v, [side]: num })
    }
  }

  const sides: { key: keyof SpacingValue; label: string }[] = [
    { key: 'top', label: 'T' },
    { key: 'right', label: 'R' },
    { key: 'bottom', label: 'B' },
    { key: 'left', label: 'L' },
  ]

  return (
    <div className="flex items-center gap-1">
      {sides.map((s) => (
        <div key={s.key} className="flex-1 flex flex-col items-center gap-0.5">
          <span className="text-[9px] text-[#4a4a4a] font-medium">{s.label}</span>
          <input
            type="number"
            value={v[s.key] ?? 0}
            onChange={(e) => handleChange(s.key, Number(e.target.value))}
            className="w-full px-1 py-0.5 bg-[#1a1a1a] border-0 rounded text-[10px] text-[#e6e6e6] text-center focus:outline-none focus:bg-[#222] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>
      ))}
      <button
        onClick={() => setLinked(!linked)}
        className={cn(
          'p-1 rounded transition-colors',
          linked ? 'text-[#3b82f6]' : 'text-[#4a4a4a] hover:text-[#6e6e6e]'
        )}
        title={linked ? 'Unlink values' : 'Link values'}
      >
        {linked ? <Link2 size={12} /> : <Link2Off size={12} />}
      </button>
    </div>
  )
}

// --- Dimension Field ---

function DimensionField({
  value,
  options,
  onChange,
  computedValue,
}: {
  value: { value: number | 'auto'; unit: string }
  options: string[]
  onChange: (val: { value: number | 'auto'; unit: string }) => void
  computedValue?: string
}) {
  const v = value || { value: 'auto', unit: 'auto' }
  const isAuto = v.unit === 'auto' || v.value === 'auto'

  return (
    <div className="flex items-center gap-1">
      <input
        type={isAuto ? 'text' : 'number'}
        value={isAuto ? 'auto' : v.value}
        placeholder={isAuto ? computedValue : undefined}
        onChange={(e) => {
          if (e.target.value === 'auto') {
            onChange({ value: 'auto', unit: 'auto' })
          } else {
            onChange({ value: Number(e.target.value), unit: v.unit === 'auto' ? 'px' : v.unit })
          }
        }}
        className="flex-1 px-2 py-1 bg-[#1a1a1a] border-0 rounded-md text-[11px] text-[#e6e6e6] focus:outline-none focus:bg-[#222] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <select
        value={v.unit}
        onChange={(e) => {
          if (e.target.value === 'auto') {
            onChange({ value: 'auto', unit: 'auto' })
          } else {
            onChange({ value: isAuto ? 0 : v.value, unit: e.target.value })
          }
        }}
        className="px-1 py-1 bg-[#1a1a1a] border-0 rounded-md text-[10px] text-[#6e6e6e] focus:outline-none focus:bg-[#222] cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-[#0d0d0d]">
            {opt}
          </option>
        ))}
      </select>
      {computedValue && (
        <span className="ml-1 text-[10px] text-[#6e6e6e] tabular-nums">{computedValue}</span>
      )}
    </div>
  )
}

// --- Direction Picker ---

function DirectionField({
  value,
  onChange,
}: {
  value: 'row' | 'column'
  onChange: (val: 'row' | 'column') => void
}) {
  return (
    <div className="flex rounded-md bg-[#1a1a1a] p-0.5">
      <button
        onClick={() => onChange('row')}
        className={cn(
          'flex-1 flex items-center justify-center p-1 rounded transition-all duration-150',
          value === 'row'
            ? 'bg-[#3b82f6] text-white'
            : 'text-[#6e6e6e] hover:text-[#a0a0a0]'
        )}
        title="Horizontal"
      >
        <ArrowLeftRight size={14} />
      </button>
      <button
        onClick={() => onChange('column')}
        className={cn(
          'flex-1 flex items-center justify-center p-1 rounded transition-all duration-150',
          value === 'column'
            ? 'bg-[#3b82f6] text-white'
            : 'text-[#6e6e6e] hover:text-[#a0a0a0]'
        )}
        title="Vertical"
      >
        <ArrowUpDown size={14} />
      </button>
    </div>
  )
}

// --- Align Picker ---

const ALIGN_ICONS: Record<string, React.ElementType> = {
  start: AlignStartVertical,
  center: AlignCenterVertical,
  end: AlignEndVertical,
  stretch: StretchHorizontal,
  'space-between': AlignJustify,
  left: AlignLeft,
  right: AlignRight,
  justify: AlignJustify,
  'space-around': AlignJustify,
  'space-evenly': AlignJustify,
}

function AlignField({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (val: string) => void
}) {
  return (
    <div className="flex rounded-md bg-[#1a1a1a] p-0.5">
      {options.map((opt) => {
        const Icon = ALIGN_ICONS[opt] || AlignCenter
        return (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={cn(
              'flex-1 flex items-center justify-center p-1 rounded transition-all duration-150',
              value === opt
                ? 'bg-[#3b82f6] text-white'
                : 'text-[#6e6e6e] hover:text-[#a0a0a0]'
            )}
            title={opt}
          >
            <Icon size={14} />
          </button>
        )
      })}
    </div>
  )
}

// --- Font Picker ---

const COMMON_FONTS = [
  'Inter', 'Arial', 'Helvetica', 'Georgia', 'Times New Roman',
  'Courier New', 'Verdana', 'Trebuchet MS', 'system-ui', 'monospace',
]

function FontPickerField({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-2 py-1 bg-[#1a1a1a] border-0 rounded-md text-[11px] text-[#e6e6e6] focus:outline-none focus:bg-[#222] transition-colors cursor-pointer"
    >
      {COMMON_FONTS.map((font) => (
        <option key={font} value={font} className="bg-[#0d0d0d]" style={{ fontFamily: font }}>
          {font}
        </option>
      ))}
    </select>
  )
}
