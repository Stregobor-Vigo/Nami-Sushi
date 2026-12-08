import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import type { AddressRequest, AddressResponseDto } from '../../shared/api/contracts'
import { addressSchema } from '../../shared/lib/validation'
import { FormInput } from '../../shared/ui/form'
import { Button, MutationError } from '../../shared/ui/primitives'

export default function AddressForm({
  address,
  onSave,
}: {
  address?: AddressResponseDto
  onSave: (values: AddressRequest) => Promise<void>
}) {
  const [error, setError] = useState<unknown>()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof addressSchema>>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      city: address?.city ?? '',
      street: address?.street ?? '',
      building: address?.building ?? '',
      apartment: address?.apartment ?? '',
    },
  })
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setError(undefined)
        try {
          await onSave({ ...values, apartment: values.apartment || null })
        } catch (failure) {
          setError(failure)
        }
      })}
    >
      <MutationError error={error} />
      <FormInput
        id="address-city"
        label="Город"
        autoComplete="address-level2"
        error={errors.city?.message}
        {...register('city')}
      />
      <FormInput
        id="address-street"
        label="Улица"
        error={errors.street?.message}
        {...register('street')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          id="address-building"
          label="Дом"
          error={errors.building?.message}
          {...register('building')}
        />
        <FormInput
          id="address-apartment"
          label="Квартира"
          error={errors.apartment?.message}
          {...register('apartment')}
        />
      </div>
      <Button type="submit" className="justify-self-start" busy={isSubmitting}>
        Сохранить адрес
      </Button>
    </form>
  )
}
