import { useQuery } from '@tanstack/react-query'
import { getPropertyTypes } from '../api/property-types.api'

export const propertyTypeKeys = {
  all: ['property-types'] as const,
}

export function usePropertyTypes() {
  return useQuery({
    queryKey: propertyTypeKeys.all,
    queryFn: getPropertyTypes,
    staleTime: 24 * 60 * 60 * 1000,
  })
}