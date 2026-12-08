import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { FormField, Input, Textarea } from './primitives'
import { fieldError } from './a11y'

export function FormInput({
  id,
  label,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  error?: string
}) {
  return (
    <FormField id={id} label={label} error={error}>
      <Input id={id} {...fieldError(id, error)} {...props} />
    </FormField>
  )
}
export function FormTextarea({
  id,
  label,
  error,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string
  label: string
  error?: string
}) {
  return (
    <FormField id={id} label={label} error={error}>
      <Textarea id={id} {...fieldError(id, error)} {...props} />
    </FormField>
  )
}
