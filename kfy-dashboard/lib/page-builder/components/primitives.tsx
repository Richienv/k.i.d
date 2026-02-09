"use client"

import type React from "react"

// --- Standalone Heading ---
export function PrimitiveHeading({ text, level, align }: any) {
  const Tag = (`h${level || 2}`) as keyof React.JSX.IntrinsicElements
  const sizes: Record<string, string> = {
    '1': 'text-4xl sm:text-5xl lg:text-6xl',
    '2': 'text-3xl sm:text-4xl',
    '3': 'text-2xl sm:text-3xl',
    '4': 'text-xl sm:text-2xl',
    '5': 'text-lg sm:text-xl',
    '6': 'text-base sm:text-lg',
  }
  const alignment = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'

  return (
    <Tag className={`font-bold tracking-tight text-gray-900 ${sizes[String(level || 2)] || sizes['2']} ${alignment}`}>
      {text}
    </Tag>
  )
}

// --- Standalone Paragraph ---
export function PrimitiveParagraph({ text, align, size }: any) {
  const alignment = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
  const textSize = size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-sm' : 'text-base'

  return (
    <p className={`text-gray-600 leading-relaxed ${textSize} ${alignment}`}>
      {text}
    </p>
  )
}

// --- Standalone Button ---
export function PrimitiveButton({ text, link, variant, size, fullWidth }: any) {
  const variants: Record<string, string> = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
    secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
    outline: 'border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50',
    ghost: 'text-indigo-600 hover:bg-indigo-50',
    dark: 'bg-gray-900 text-white hover:bg-gray-800 shadow-sm',
  }
  const sizes: Record<string, string> = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-8 py-3 text-base',
  }

  return (
    <a
      href={link || '#'}
      className={`inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${fullWidth ? 'w-full' : ''}`}
    >
      {text}
    </a>
  )
}

// --- Standalone Image ---
export function PrimitiveImage({ src, alt, rounded, aspectRatio }: any) {
  const roundedClass = rounded === 'full' ? 'rounded-full' : rounded === 'lg' ? 'rounded-2xl' : rounded === 'md' ? 'rounded-lg' : rounded === 'none' ? '' : 'rounded-lg'
  const aspect = aspectRatio === '16/9' ? 'aspect-video' : aspectRatio === '1/1' ? 'aspect-square' : aspectRatio === '4/3' ? 'aspect-[4/3]' : ''

  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 text-sm text-gray-400 ${roundedClass} ${aspect || 'aspect-video'} w-full`}>
        Drop an image here
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt || ''}
      className={`w-full object-cover ${roundedClass} ${aspect}`}
    />
  )
}

// --- Spacer ---
export function PrimitiveSpacer({ height }: any) {
  return <div style={{ height: `${height || 40}px` }} aria-hidden="true" />
}

// --- Divider ---
export function PrimitiveDivider({ variant, color }: any) {
  if (variant === 'dashed') {
    return <hr className="border-t-2 border-dashed" style={{ borderColor: color || '#e5e7eb' }} />
  }
  if (variant === 'dotted') {
    return <hr className="border-t-2 border-dotted" style={{ borderColor: color || '#e5e7eb' }} />
  }
  return <hr className="border-t" style={{ borderColor: color || '#e5e7eb' }} />
}
